(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.DriveVueQr = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  // Minimal ISO/IEC 18004 QR Code Version 2 (25x25), Error Correction Level L, Byte Mode (<= 32 bytes)
  const SIZE = 25;
  const DATA_CODEWORDS = 34;
  const ECC_CODEWORDS = 10;

  // GF(256) with primitive polynomial 0x11D
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function computeRsEcc(dataBytes, eccCount) {
    const gen = rsGeneratorPoly(eccCount);
    const buffer = new Array(dataBytes.length + eccCount).fill(0);
    for (let i = 0; i < dataBytes.length; i++) buffer[i] = dataBytes[i];

    for (let i = 0; i < dataBytes.length; i++) {
      const coef = buffer[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          buffer[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return buffer.slice(dataBytes.length);
  }

  function encodeByteData(text) {
    const bytes = new TextEncoder().encode(text);
    if (bytes.length > 32) {
      throw new Error("Version 2-L byte capacity is 32 bytes.");
    }

    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) {
        bits.push((val >> i) & 1);
      }
    };

    // Byte mode indicator (0100) + 8-bit character count
    pushBits(0b0100, 4);
    pushBits(bytes.length, 8);
    for (const b of bytes) pushBits(b, 8);

    // Terminator (up to 4 zeros)
    const maxDataBits = DATA_CODEWORDS * 8;
    const termLen = Math.min(4, maxDataBits - bits.length);
    for (let i = 0; i < termLen; i++) bits.push(0);

    // Pad to byte boundary
    while (bits.length % 8 !== 0) bits.push(0);

    // Convert to codewords and pad alternating 0xEC / 0x11
    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let b = 0; b < 8; b++) byte = (byte << 1) | bits[i + b];
      data.push(byte);
    }

    let padToggle = true;
    while (data.length < DATA_CODEWORDS) {
      data.push(padToggle ? 0xec : 0x11);
      padToggle = !padToggle;
    }

    const ecc = computeRsEcc(data, ECC_CODEWORDS);
    const allBytes = data.concat(ecc);

    const stream = [];
    for (const b of allBytes) {
      for (let i = 7; i >= 0; i--) stream.push((b >> i) & 1);
    }
    // Version 2 has 7 remainder bits
    for (let i = 0; i < 7; i++) stream.push(0);
    return stream;
  }

  function computeFormatBits(maskPattern) {
    // Error correction L = 01 (2 bits) + mask (3 bits)
    const data = (0b01 << 3) | (maskPattern & 0b111);
    let rem = data << 10;
    const poly = 0b10100110111;
    for (let bit = 14; bit >= 10; bit--) {
      if ((rem >> bit) & 1) {
        rem ^= poly << (bit - 10);
      }
    }
    return ((data << 10) | rem) ^ 0b101010000010010;
  }

  function buildQrMatrix(text) {
    const matrix = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
    const reserved = Array.from({ length: SIZE }, () => Array(SIZE).fill(false));

    const setModule = (r, c, dark, isReserved = true) => {
      matrix[r][c] = dark ? 1 : 0;
      if (isReserved) reserved[r][c] = true;
    };

    const placeFinder = (row, col) => {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const rr = row + r;
          const cc = col + c;
          if (rr < 0 || rr >= SIZE || cc < 0 || cc >= SIZE) continue;
          const inBox = r >= 0 && r <= 6 && c >= 0 && c <= 6;
          const dark = inBox && (
            r === 0 || r === 6 || c === 0 || c === 6 ||
            (r >= 2 && r <= 4 && c >= 2 && c <= 4)
          );
          setModule(rr, cc, dark, true);
        }
      }
    };

    // Finders
    placeFinder(0, 0);
    placeFinder(0, SIZE - 7);
    placeFinder(SIZE - 7, 0);

    // Alignment pattern for Version 2 at (18, 18)
    for (let r = -2; r <= 2; r++) {
      for (let c = -2; c <= 2; c++) {
        const dark = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
        setModule(18 + r, 18 + c, dark, true);
      }
    }

    // Timing patterns
    for (let i = 8; i < SIZE - 8; i++) {
      const dark = i % 2 === 0;
      if (!reserved[6][i]) setModule(6, i, dark, true);
      if (!reserved[i][6]) setModule(i, 6, dark, true);
    }

    // Dark module (4*2 + 9, 8) = (17, 8)
    setModule(17, 8, true, true);

    // Reserve format info cells
    for (let i = 0; i < 9; i++) {
      if (i !== 6) {
        reserved[8][i] = true;
        reserved[i][8] = true;
      }
    }
    for (let i = SIZE - 8; i < SIZE; i++) {
      reserved[8][i] = true;
    }
    for (let i = SIZE - 7; i < SIZE; i++) {
      reserved[i][8] = true;
    }

    // Zig-zag bit placement
    const bitStream = encodeByteData(text);
    let bitIdx = 0;
    let upward = true;
    for (let col = SIZE - 1; col > 0; col -= 2) {
      if (col === 6) col--; // Skip vertical timing column
      for (let i = 0; i < SIZE; i++) {
        const row = upward ? SIZE - 1 - i : i;
        for (let offset = 0; offset < 2; offset++) {
          const c = col - offset;
          if (!reserved[row][c]) {
            const bit = bitIdx < bitStream.length ? bitStream[bitIdx++] : 0;
            // Apply Mask 0: (row + col) % 2 === 0
            const masked = ((row + c) % 2 === 0) ? (bit ^ 1) : bit;
            matrix[row][c] = masked;
          }
        }
      }
      upward = !upward;
    }

    // Place 15-bit format information (Mask 0, Level L)
    const fmt = computeFormatBits(0);
    const fmtBit = (idx) => ((fmt >> idx) & 1) === 1;

    const copy1Coords = [
      [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
      [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
    ];
    for (let i = 0; i < 15; i++) {
      const bit = fmtBit(14 - i);
      matrix[copy1Coords[i][0]][copy1Coords[i][1]] = bit ? 1 : 0;
    }

    // Copy 2 around bottom-left & top-right
    for (let i = 0; i < 7; i++) {
      matrix[SIZE - 1 - i][8] = fmtBit(i) ? 1 : 0;
    }
    for (let i = 0; i < 8; i++) {
      matrix[8][SIZE - 8 + i] = fmtBit(7 + i) ? 1 : 0;
    }

    return matrix;
  }

  return { buildQrMatrix, SIZE };
});
