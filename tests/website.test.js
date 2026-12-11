const test = require("node:test");
const assert = require("node:assert/strict");
const { parseMediaFilename } = require("../parser.js");
const { buildQrMatrix, SIZE } = require("../qr.js");

test("handles ambiguous numeric band title with release year", () => {
  const res = parseMediaFilename("The.1975.2018.1080p.WEB-DL.mkv");
  assert.equal(res.title, "The 1975");
  assert.equal(res.year, 2018);
  assert.equal(res.container, "MKV");
  assert.equal(res.resolution, "1080p");
});

test("handles numeric-only movie title followed by release year and DV/HDR tags", () => {
  const res = parseMediaFilename("1917.2019.2160p.REMUX.DV.HDR10.HEVC.mkv");
  assert.equal(res.title, "1917");
  assert.equal(res.year, 2019);
  assert.equal(res.resolution, "2160p");
  assert.equal(res.codecHint, "HEVC");
});

test("preserves year-only filename without empty title", () => {
  const res = parseMediaFilename("2012.mkv");
  assert.equal(res.title, "2012");
  assert.equal(res.year, null);
  assert.equal(res.container, "MKV");
});

test("supports Unicode characters and parenthetical release tags", () => {
  const res = parseMediaFilename("Amélie.2001.(PROPER.1080p.BluRay).x264.mkv");
  assert.equal(res.title, "Amélie");
  assert.equal(res.year, 2001);
  assert.equal(res.resolution, "1080p");
  assert.equal(res.codecHint, "x264");
});

test("supports year beyond 2039 and underscores", () => {
  const res = parseMediaFilename("Blade_Runner_2049_2045_4K_AV1.mp4");
  assert.equal(res.title, "Blade Runner 2049");
  assert.equal(res.year, 2045);
  assert.equal(res.resolution, "4K");
  assert.equal(res.codecHint, "AV1");
  assert.equal(res.container, "MP4");
});

test("handles empty and malformed filenames safely", () => {
  assert.equal(parseMediaFilename("").title, "");
  assert.equal(parseMediaFilename("   ").title, "");
  assert.equal(parseMediaFilename(".mkv").title, ".mkv");
  assert.equal(parseMediaFilename("Old.Home.Holiday.avi").title, "Old Home Holiday");
});

test("generates a valid ISO Version 2 QR matrix for the safe demo payload", () => {
  const matrix = buildQrMatrix("drivevue://demo?pin=482910");
  assert.equal(matrix.length, SIZE);
  assert.equal(matrix[0].length, SIZE);

  // Dark module at (17, 8)
  assert.equal(matrix[17][8], 1);

  // Top-left finder center 3x3 dark block (rows 2..4, cols 2..4)
  for (let r = 2; r <= 4; r++) {
    for (let c = 2; c <= 4; c++) {
      assert.equal(matrix[r][c], 1);
    }
  }

  // Timing pattern alternation at row 6, cols 8..16
  for (let c = 8; c <= 16; c++) {
    assert.equal(matrix[6][c], c % 2 === 0 ? 1 : 0);
  }
});
