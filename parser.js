(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.DriveVueParser = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  const MIN_YEAR = 1900;
  const MAX_YEAR = 2099;
  const YEAR_ONLY_REGEX = /^(19\d{2}|20\d{2})$/;

  const KNOWN_EXTENSIONS = new Set([
    "mkv", "mp4", "avi", "mov", "wmv", "flv", "webm", "m4v", "ts", "m2ts", "mpg", "mpeg"
  ]);

  const NOISE_TOKENS = new Set([
    // Resolution & Dynamic Range
    "4k", "uhd", "2160p", "1080p", "720p", "480p", "1080i", "720i",
    "hdr", "hdr10", "hdr10+", "hdr10plus", "dv", "dovi", "dolby", "vision", "sdr", "3d",
    // Sources
    "bluray", "blu-ray", "bdrip", "brrip", "remux", "web", "web-dl", "webdl", "webrip",
    "hdtv", "dvdrip", "hdrip", "cam", "ts", "telecine",
    // Video Codecs
    "x264", "x265", "h264", "h265", "hevc", "avc", "av1", "vp9", "xvid", "divx",
    // Audio Codecs & Channels
    "aac", "aac20", "ac3", "eac3", "dts", "dts-hd", "truehd", "atmos", "dd51", "ddp51",
    "51ch", "71ch", "flac", "mp3", "opus",
    // Release / Edition tags
    "proper", "repack", "remastered", "extended", "unrated", "theatrical", "imax",
    "directors", "cut", "dubbed", "subbed", "multi", "dual", "yts", "yify", "rarbg", "sparks"
  ]);

  function isYear(token) {
    if (!YEAR_ONLY_REGEX.test(token)) return false;
    const num = Number(token);
    return num >= MIN_YEAR && num <= MAX_YEAR;
  }

  function isNoiseToken(token) {
    const lower = token.toLowerCase();
    if (NOISE_TOKENS.has(lower)) return true;
    if (/^(2160|1080|720|480)[pi]$/i.test(lower)) return true;
    if (/^(8|10)bit$/i.test(lower)) return true;
    if (/^ddp?\d+(\.\d+)?$/i.test(lower)) return true;
    return false;
  }

  function detectResolution(text) {
    if (/\b2160p\b/i.test(text)) return "2160p";
    if (/\b(4k|uhd)\b/i.test(text)) return "4K";
    if (/\b1080p\b/i.test(text)) return "1080p";
    if (/\b720p\b/i.test(text)) return "720p";
    if (/\b480p\b/i.test(text)) return "480p";
    return null;
  }

  function detectCodecHint(text) {
    if (/\bx265\b/i.test(text)) return "x265";
    if (/\bhevc\b/i.test(text)) return "HEVC";
    if (/\bh\.?265\b/i.test(text)) return "H.265";
    if (/\bx264\b/i.test(text)) return "x264";
    if (/\bh\.?264\b/i.test(text)) return "H.264";
    if (/\bav1\b/i.test(text)) return "AV1";
    if (/\bvp9\b/i.test(text)) return "VP9";
    if (/\bxvid\b/i.test(text)) return "XviD";
    return null;
  }

  function parseMediaFilename(rawFilename) {
    const raw = typeof rawFilename === "string" ? rawFilename : "";
    const trimmed = raw.trim();
    if (!trimmed) {
      return { rawFilename: raw, title: "", year: null, container: null, resolution: null, codecHint: null };
    }

    const lastDot = trimmed.lastIndexOf(".");
    if (lastDot === 0 && KNOWN_EXTENSIONS.has(trimmed.slice(1).toLowerCase())) {
      return { rawFilename: raw, title: trimmed, year: null, container: null, resolution: null, codecHint: null };
    }
    const extCandidate = lastDot > 0 && lastDot < trimmed.length - 1
      ? trimmed.slice(lastDot + 1).toLowerCase()
      : "";
    const hasKnownExtension = KNOWN_EXTENSIONS.has(extCandidate);

    const container = hasKnownExtension ? extCandidate.toUpperCase() : null;
    const baseName = hasKnownExtension ? trimmed.slice(0, lastDot) : trimmed;

    const hintText = baseName
      .replace(/[._]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const resolution = detectResolution(hintText);
    const codecHint = detectCodecHint(hintText);

    // Normalize multi-part tokens before dot splitting & strip parenthetical noise cleanly before indexing
    let working = baseName
      .replace(/(?<![A-Za-z0-9])H\.(26[45])(?![A-Za-z0-9])/gi, "H$1")
      .replace(/(?<![A-Za-z0-9])(WEB|Blu)-?(DL|Ray)(?![A-Za-z0-9])/gi, "$1-$2")
      .replace(/(?<![A-Za-z0-9])DTS-?HD(?![A-Za-z0-9])/gi, "DTS-HD")
      .replace(/(?<![A-Za-z0-9])DDP?\s*[57]\.1(?![A-Za-z0-9])/gi, "DD51")
      .replace(/(?<![A-Za-z0-9])[57]\.1(?![A-Za-z0-9])/g, "51CH")
      .replace(/(?<![A-Za-z0-9])AAC\.?2\.0(?![A-Za-z0-9])/gi, "AAC20");

    // Preserve bracketed/parenthesized standalone years like (2021), strip noise groups like (PROPER.1080p)
    working = working.replace(/\[([^\]]*)\]/g, (_, inner) => {
      const cleaned = inner.trim();
      return isYear(cleaned) ? ` ${cleaned} ` : " ";
    });
    working = working.replace(/\(([^)]*)\)/g, (_, inner) => {
      const cleaned = inner.trim();
      return isYear(cleaned) ? ` ${cleaned} ` : " ";
    });

    // Strip trailing release group suffix e.g. -SPARKS, -RARBG (while preserving hyphenated release tokens)
    working = working.replace(/-(?:(?!(?:DL|Ray|HD)$)[A-Za-z0-9]{2,15})$/i, "");

    working = working
      .replace(/[._]/g, " ")
      .replace(/\s+-\s+/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    const tokens = working.split(" ").filter(Boolean);
    if (tokens.length === 0) {
      const fallback = baseName.replace(/[._]/g, " ").trim();
      return {
        rawFilename: raw,
        title: fallback,
        year: null,
        container,
        resolution,
        codecHint
      };
    }

    const firstNoiseIdxRaw = tokens.findIndex(isNoiseToken);
    const firstNoiseIndex = firstNoiseIdxRaw === -1 ? tokens.length : firstNoiseIdxRaw;

    // Candidate years must sit after index 0 (preserving numeric titles like "1917" or "2012")
    // and at/before the first release/noise token boundary.
    const candidateYears = [];
    for (let i = 1; i < tokens.length; i++) {
      if (isYear(tokens[i]) && i <= firstNoiseIndex) {
        candidateYears.push(i);
      }
    }

    // Special case: if title is ONLY a year like "2012.mkv" or "1917.1080p.mkv" -> treat as title, year = null
    let releaseYearIndex = candidateYears.length > 0 ? candidateYears[candidateYears.length - 1] : null;
    if (releaseYearIndex === null && tokens.length >= 1 && firstNoiseIndex === 1 && isYear(tokens[0])) {
      releaseYearIndex = null;
    }

    const year = releaseYearIndex !== null ? Number(tokens[releaseYearIndex]) : null;
    const titleEnd = Math.max(1, releaseYearIndex !== null ? releaseYearIndex : firstNoiseIndex);
    const cleanTitle = tokens.slice(0, titleEnd).join(" ").trim() || tokens[0];

    return {
      rawFilename: raw,
      title: cleanTitle,
      year,
      container,
      resolution,
      codecHint
    };
  }

  return { parseMediaFilename };
});
