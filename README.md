# DriveVue Website

Static marketing homepage, privacy policy, and terms of use for **DriveVue** (`https://github.com/Ganeshkatam/driveVue`).

## Deployment (Vercel)
Vercel is the sole production deployment authority (pushes to `main` deploy automatically):
- **Framework Preset:** `Other`
- **Build Command:** *(empty)*
- **Output Directory:** `.`
- **Headers / Routing:** Configured via `vercel.json`.

## Tests
Run the filename parser and QR generator unit tests with Node 22+:
```powershell
node --test tests/website.test.js
```

## Local Preview
Open `index.html` in a browser or run:
```powershell
python -m http.server 8787
```
