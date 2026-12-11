# DriveVue Website

Standalone static website for **DriveVue** — the serverless Android TV + Companion cloud cinema application (`https://github.com/Ganeshkatam/driveVue`).

## Contents
- `index.html` — Landing page & interactive Android TV UI showcase
- `privacy.html` — Privacy Policy for Google OAuth (`drive.readonly`) verification & Play Console
- `terms.html` — Terms of Use & TMDB attribution notice
- `styles.css`, `app.js`, `assets/favicon.svg` — Styles, tabs, and branding assets
- `.github/workflows/pages.yml` — Automated GitHub Pages deployment workflow

## Local Preview
Open `index.html` directly in your browser, or run:
```powershell
python -m http.server 8787
```
Then visit `http://localhost:8787/`.

## Deployment
Push this repository to a new GitHub repository (or deploy directly to Netlify, Vercel, or Cloudflare Pages). For GitHub Pages, enable **Settings → Pages → Source: GitHub Actions**.
