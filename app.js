const HERO_MOVIES = {
  dune: {
    title: "Dune",
    specs: ["2021", "2h 35m", "MKV · 1080p", "TMDB 7.8"],
    summary: "Paul Atreides travels with his noble family to Arrakis, the most dangerous desert planet in the universe.",
    cta: "Resume 42:10",
    bg: "linear-gradient(105deg, rgba(9,9,13,0.96) 24%, rgba(164,74,34,0.45) 100%)"
  },
  arrival: {
    title: "Arrival",
    specs: ["2016", "1h 56m", "MKV · x265", "TMDB 7.6"],
    summary: "A linguist works with the military to decipher the language of mysterious spacecraft before global tension escalates.",
    cta: "Play",
    bg: "linear-gradient(105deg, rgba(9,9,13,0.96) 24%, rgba(69,92,122,0.48) 100%)"
  },
  "blade-runner": {
    title: "Blade Runner 2049",
    specs: ["2017", "2h 44m", "MKV · 4K", "TMDB 7.6"],
    summary: "Young Blade Runner K uncovers a long-buried secret that leads him to track down former officer Rick Deckard.",
    cta: "Resume 1:12:04",
    bg: "linear-gradient(105deg, rgba(9,9,13,0.96) 24%, rgba(178,61,44,0.45) 100%)"
  },
  interstellar: {
    title: "Interstellar",
    specs: ["2014", "2h 49m", "MP4 · 4K", "TMDB 8.4"],
    summary: "Explorers travel through a wormhole near Saturn to search for a new habitable home for humanity.",
    cta: "Play",
    bg: "linear-gradient(105deg, rgba(9,9,13,0.96) 24%, rgba(45,76,132,0.5) 100%)"
  }
};

const PAIRING_STEPS = {
  "1": {
    badge: "Step 1 · Companion Phone",
    title: "Approve Google Drive",
    body: "Sign in with Google OAuth on your Android phone and grant read-only library access.",
    showQr: false,
    statusLeft: "accounts.google.com",
    statusRight: "drive.readonly"
  },
  "2": {
    badge: "Step 2 · Local Wi-Fi",
    title: "Scan the TV QR code",
    body: "Point the Companion camera at your TV screen or type the 6-digit PIN to pair over LAN.",
    showQr: true,
    statusLeft: "PIN: 482 910",
    statusRight: "Expires 4:58"
  },
  "3": {
    badge: "Step 3 · Android TV",
    title: "Encrypted & Ready",
    body: "Tokens arrive AES-256-GCM encrypted and stay inside Android Keystore hardware storage.",
    showQr: false,
    statusLeft: "Keystore Vault",
    statusRight: "Library Ready"
  }
};

const DEMO_PAIRING_PAYLOAD = "drivevue://demo?pin=482910";

function renderDemoQrCanvas(canvas, payload) {
  if (!canvas || !canvas.getContext || !window.DriveVueQr) return;
  const matrix = window.DriveVueQr.buildQrMatrix(payload);
  const ctx = canvas.getContext("2d");
  const modules = matrix.length;
  const quietZone = 2;
  const totalUnits = modules + quietZone * 2;
  const size = canvas.width;
  const unit = size / totalUnits;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#09090d";

  for (let r = 0; r < modules; r++) {
    for (let c = 0; c < modules; c++) {
      if (matrix[r][c] === 1) {
        const x = Math.floor((c + quietZone) * unit);
        const y = Math.floor((r + quietZone) * unit);
        const w = Math.ceil((c + quietZone + 1) * unit) - x;
        const h = Math.ceil((r + quietZone + 1) * unit) - y;
        ctx.fillRect(x, y, w, h);
      }
    }
  }
}

function formatParsedForUi(raw) {
  const parser = window.DriveVueParser;
  if (!parser || typeof parser.parseMediaFilename !== "function") {
    return { title: "—", year: "—", format: "—", codec: "—" };
  }
  const parsed = parser.parseMediaFilename(raw);
  if (!parsed.title) {
    return { title: "—", year: "—", format: "—", codec: "—" };
  }
  const container = parsed.container || "Video";
  const res = parsed.resolution || "Auto";
  return {
    title: parsed.title,
    year: parsed.year !== null ? String(parsed.year) : "Search without year",
    format: `${container} · ${res}`,
    codec: parsed.codecHint || "Standard"
  };
}

function formatSecs(sec) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(rem)}` : `${m}:${pad(rem)}`;
}

document.addEventListener("DOMContentLoaded", () => {
  // Mobile nav with accessible keyboard/focus management
  const menuBtn = document.querySelector("[data-menu-toggle]");
  const nav = document.querySelector("[data-nav]");
  if (menuBtn && nav) {
    const closeMenu = (restoreFocus) => {
      if (!nav.classList.contains("open")) return;
      nav.classList.remove("open");
      menuBtn.setAttribute("aria-expanded", "false");
      if (restoreFocus) menuBtn.focus();
    };

    menuBtn.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
      if (open) {
        const firstLink = nav.querySelector("a");
        if (firstLink) firstLink.focus();
      }
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => closeMenu(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && nav.classList.contains("open")) {
        closeMenu(true);
      }
    });
  }

  // Hero TV switcher
  const stage = document.getElementById("tv-stage");
  const titleEl = document.getElementById("tv-title");
  const specsEl = document.getElementById("tv-specs");
  const summaryEl = document.getElementById("tv-summary");
  const ctaEl = document.getElementById("tv-cta");
  const posterBtns = document.querySelectorAll("[data-movie-id]");

  posterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const movie = HERO_MOVIES[btn.getAttribute("data-movie-id")];
      if (!movie || !stage) return;
      posterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      stage.style.background = movie.bg;
      if (titleEl) titleEl.textContent = movie.title;
      if (summaryEl) summaryEl.textContent = movie.summary;
      if (ctaEl) ctaEl.textContent = movie.cta;
      if (specsEl) {
        specsEl.textContent = movie.specs.join(" · ");
      }
    });
  });

  // Paper section: live filename workbench
  const filenameInput = document.getElementById("filename-input");
  const outTitle = document.getElementById("parsed-title");
  const outYear = document.getElementById("parsed-year");
  const outFormat = document.getElementById("parsed-format");
  const outCodec = document.getElementById("parsed-codec");
  const presetBtns = document.querySelectorAll("[data-preset]");

  const renderParsed = (val) => {
    const parsed = formatParsedForUi(val);
    if (outTitle) outTitle.textContent = parsed.title;
    if (outYear) outYear.textContent = parsed.year;
    if (outFormat) outFormat.textContent = parsed.format;
    if (outCodec) outCodec.textContent = parsed.codec;
  };

  if (filenameInput) {
    renderParsed(filenameInput.value);
    filenameInput.addEventListener("input", () => {
      presetBtns.forEach((b) => {
        const match = b.getAttribute("data-preset") === filenameInput.value;
        b.classList.toggle("selected", match);
        b.setAttribute("aria-pressed", String(match));
      });
      renderParsed(filenameInput.value);
    });
  }

  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = btn.getAttribute("data-preset");
      if (!filenameInput || !val) return;
      filenameInput.value = val;
      presetBtns.forEach((b) => {
        const match = b === btn;
        b.classList.toggle("selected", match);
        b.setAttribute("aria-pressed", String(match));
      });
      renderParsed(val);
    });
  });

  // Pairing stage step switcher + genuine demo QR canvas
  const qrCanvas = document.getElementById("phone-qr-canvas");
  renderDemoQrCanvas(qrCanvas, DEMO_PAIRING_PAYLOAD);

  const stepTabs = document.querySelectorAll("[data-pair-step]");
  const phoneBadge = document.getElementById("phone-badge");
  const phoneTitle = document.getElementById("phone-title");
  const phoneBody = document.getElementById("phone-body");
  const phoneQrWrap = document.getElementById("phone-qr-wrap");
  const phoneStatusL = document.getElementById("phone-status-left");
  const phoneStatusR = document.getElementById("phone-status-right");

  stepTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const data = PAIRING_STEPS[tab.getAttribute("data-pair-step")];
      if (!data) return;
      stepTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("active", active);
        t.setAttribute("aria-pressed", String(active));
      });
      if (phoneBadge) phoneBadge.textContent = data.badge;
      if (phoneTitle) phoneTitle.textContent = data.title;
      if (phoneBody) phoneBody.textContent = data.body;
      if (phoneQrWrap) phoneQrWrap.style.display = data.showQr ? "flex" : "none";
      if (phoneStatusL) phoneStatusL.textContent = data.statusLeft;
      if (phoneStatusR) phoneStatusR.textContent = data.statusRight;
    });
  });

  // Crimson section: interactive Media3 HUD preview controls
  let posSec = 2530;
  const totalSec = 9300;
  const timeEl = document.getElementById("player-time");
  const fillEl = document.getElementById("player-fill");
  const subPreview = document.getElementById("subtitle-preview");
  const trackSummary = document.getElementById("player-track-summary");

  let audioLabel = "English AC-3 5.1";
  let speedLabel = "1.0x";

  const updateHud = () => {
    if (timeEl) timeEl.textContent = formatSecs(posSec);
    if (fillEl) fillEl.style.width = `${Math.min(100, (posSec / totalSec) * 100).toFixed(1)}%`;
    if (trackSummary) trackSummary.textContent = `${audioLabel} · ${speedLabel}`;
  };

  document.getElementById("seek-back")?.addEventListener("click", () => {
    posSec = Math.max(0, posSec - 60);
    updateHud();
  });
  document.getElementById("seek-fwd")?.addEventListener("click", () => {
    posSec = Math.min(totalSec, posSec + 60);
    updateHud();
  });

  document.querySelectorAll("[data-sub-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-sub-mode]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      const mode = btn.getAttribute("data-sub-mode");
      if (!subPreview) return;
      if (mode === "off") {
        subPreview.classList.add("hidden");
      } else if (mode === "en") {
        subPreview.classList.remove("hidden");
        subPreview.textContent = "\"My planet Arrakis is so beautiful when the sun is low.\"";
      } else {
        subPreview.classList.remove("hidden");
        subPreview.textContent = "\"Mi planeta Arrakis es tan hermoso cuando cae el sol.\"";
      }
    });
  });

  document.querySelectorAll("[data-speed]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-speed]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      speedLabel = btn.getAttribute("data-speed") || "1.0x";
      updateHud();
    });
  });

  document.querySelectorAll("[data-audio]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-audio]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      audioLabel = btn.getAttribute("data-audio") || "English AC-3 5.1";
      updateHud();
    });
  });

  updateHud();
});
