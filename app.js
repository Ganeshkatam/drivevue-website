const CATALOG = [
  {
    id: "dune",
    title: "Dune",
    year: "2021",
    runtime: "2h 35m",
    rating: "7.8",
    format: "MKV · 1080p",
    cta: "Resume 42:10",
    backdrop: "linear-gradient(105deg, rgba(9,9,11,0.96) 28%, rgba(164,74,34,0.45) 100%)",
    summary: "Paul Atreides travels with his noble family to Arrakis, the most dangerous desert planet in the universe."
  },
  {
    id: "arrival",
    title: "Arrival",
    year: "2016",
    runtime: "1h 56m",
    rating: "7.6",
    format: "MKV · x265",
    cta: "Play",
    backdrop: "linear-gradient(105deg, rgba(9,9,11,0.96) 28%, rgba(71,94,121,0.48) 100%)",
    summary: "A linguist works with the military to decipher the language of mysterious spacecraft before global tension escalates."
  },
  {
    id: "blade-runner",
    title: "Blade Runner 2049",
    year: "2017",
    runtime: "2h 44m",
    rating: "7.6",
    format: "MKV · 4K",
    cta: "Resume 1:12:04",
    backdrop: "linear-gradient(105deg, rgba(9,9,11,0.96) 28%, rgba(181,64,45,0.44) 100%)",
    summary: "Young Blade Runner K uncovers a long-buried secret that pushes him to track down former officer Rick Deckard."
  },
  {
    id: "interstellar",
    title: "Interstellar",
    year: "2014",
    runtime: "2h 49m",
    rating: "8.4",
    format: "MP4 · 4K",
    cta: "Play",
    backdrop: "linear-gradient(105deg, rgba(9,9,11,0.96) 28%, rgba(47,79,135,0.5) 100%)",
    summary: "A team of explorers travel through a wormhole near Saturn to search for a new habitable home for humanity."
  },
  {
    id: "ex-machina",
    title: "Ex Machina",
    year: "2014",
    runtime: "1h 48m",
    rating: "7.6",
    format: "MP4 · 1080p",
    cta: "Play",
    backdrop: "linear-gradient(105deg, rgba(9,9,11,0.96) 28%, rgba(169,36,49,0.42) 100%)",
    summary: "A young programmer is selected for a week-long experiment evaluating the consciousness of a synthetic humanoid."
  }
];

function drawRealisticQr(canvas) {
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  const cells = 21;
  const size = canvas.width;
  const cell = size / cells;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#09090b";

  const finder = (ox, oy) => {
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        const edge = x === 0 || x === 6 || y === 0 || y === 6;
        const inner = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        if (edge || inner) {
          ctx.fillRect((ox + x) * cell, (oy + y) * cell, Math.ceil(cell), Math.ceil(cell));
        }
      }
    }
  };

  finder(0, 0);
  finder(cells - 7, 0);
  finder(0, cells - 7);

  // Deterministic non-finder data pattern
  let seed = 482910;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const inTopLeft = x < 8 && y < 8;
      const inTopRight = x >= cells - 8 && y < 8;
      const inBottomLeft = x < 8 && y >= cells - 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;

      seed = (seed * 1664525 + 1013904223) >>> 0;
      if (x === 6 || y === 6 ? (x + y) % 2 === 0 : (seed & 3) > 1) {
        ctx.fillRect(x * cell, y * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const menuBtn = document.querySelector("[data-menu-toggle]");
  const nav = document.querySelector("[data-nav]");
  if (menuBtn && nav) {
    menuBtn.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
  }

  const stage = document.getElementById("tv-stage");
  const titleEl = document.getElementById("tv-title");
  const metaEl = document.getElementById("tv-meta");
  const summaryEl = document.getElementById("tv-summary");
  const ctaEl = document.getElementById("tv-cta");
  const posterButtons = document.querySelectorAll("[data-movie-id]");

  posterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-movie-id");
      const movie = CATALOG.find((m) => m.id === id);
      if (!movie || !stage) return;

      posterButtons.forEach((b) => b.classList.toggle("is-active", b === btn));
      stage.style.background = movie.backdrop;
      if (titleEl) titleEl.textContent = movie.title;
      if (summaryEl) summaryEl.textContent = movie.summary;
      if (ctaEl) ctaEl.textContent = movie.cta;
      if (metaEl) {
        metaEl.innerHTML = [movie.year, movie.runtime, `TMDB ${movie.rating}`, movie.format]
          .map((item) => `<span>${item}</span>`)
          .join("");
      }
    });
  });

  drawRealisticQr(document.getElementById("pairing-qr-canvas"));
});
