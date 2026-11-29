# Sneha Paste — Portfolio (full site)

## Preview locally
Double-click `index.html`, or for a closer-to-hosted preview run `python3 -m http.server 8000` in this folder and open http://localhost:8000.
(Opening by double-click works, but a local server is more reliable for video.)

## What's where
- `index.html` — the whole one-page site. The hero (landing page) is exactly as approved; the other sections sit below it.
- `css/style.css`, `js/hero.js`, `assets/hero/` — the landing page. Untouched.
- `css/sections.css`, `js/sections.js` — everything below the hero (nav, marquee, about, experience, work tabs, lightbox, feedback, contact).
- `js/content.js` — **edit your text here**: brand tabs, project titles/descriptions, experience rows, feedback quotes, email and links.
- `assets/work/` — web-ready videos (720p + small previews + posters) and images. `media.js` lists their sizes (auto-generated).
- `assets/docs/` — case-study PDFs linked from the Work tabs.  `assets/resume/` — the resume behind "Download resume".
- `assets/original/` — your untouched hero animation originals.

## Common edits
- **Fix a project title / add a description:** `js/content.js` → `brands` → `items`.
- **Add feedback:** `js/content.js` → `feedback` (add another `{ quote, name, initials }`; it appears as a new chat message).
- **Change the moving showcase:** `js/content.js` → `marquee` (3 rows of media ids; pattern is 2 storyboards, then 1–2 films).
- **Textures:** `css/sections.css` → `.tex` (`--go` = grain strength; set to 0 to turn the texture off).
- **Add a new project:** put the file in your originals folder, add it to the lists in `tools/build_work.py`, run
  `python3 tools/build_work.py "path/to/portfolio website referances"` (needs ffmpeg, pillow, poppler), then add it to `content.js`.
- **Colours / spacing:** `css/style.css` → `:root` (shared by every section).

## Free deployment (GitHub Pages)
1. Create a free GitHub repo and upload this folder's contents (`index.html` at the top level).
2. Repo → Settings → Pages → Source: "Deploy from a branch" → `main` / root → Save.
3. Your site appears at https://<username>.github.io/<repo>/ (all paths are relative).
Note: `assets/docs/Ugaoo_Brand_Breakdown.pdf` is 34 MB; GitHub allows files up to 100 MB, but compressing it will make the repo lighter.
