# ElCat research site

A static, offline-capable site on ElCat's monopoly over Kyrgyzstan's international internet traffic. Three languages: Russian (default), Kyrgyz and English. Switch with the RU / KY / EN buttons, or link to a language with `?lang=ky`. Every claim links to its source.

- **No build tools, no dependencies, no trackers, no external requests.** Fonts are system fonts, and charts are hand-rolled SVG.
- **Works from disk:** open `index.html` directly (file://), or put the folder on any static host.
- **Easy to mirror:** copy the whole folder. All links are relative.

## Layout
```
index.html            page shell
assets/style.css      styles (light and dark)
assets/app.js         rendering, charts, network map, form
assets/data.js        GENERATED bundle of data/ + content/ (do not edit)
data/                 evidence base (JSON) with source URLs: edit these
  asn-map.json, legal-timeline.json, precedents.json, impact.json, config.json
  region.json         comparison with Central Asia and other post-Soviet countries
  routing/            BGP snapshots, upstream history, Atlas traceroutes
  measurements/       Ookla, RIPE Atlas, IODA summaries
content/ru.json       Russian texts (all sections)
content/en.json       English titles and UI (body text falls back to data/)
content/ky.json       Kyrgyz texts (full; machine-assisted, needs native review)
docs/                 methodology notes
tools/                scripts that produced the data, plus the site builder
```

## Interactive dossier (dossier.html)
A React + Tailwind + Lucide network graph showing parties (state, state telecoms, private networks, foreign carriers) and their sourced connections. It has focus mode, a slide-over dossier panel, faction filters, search, edge-label toggle, zoom/pan/pinch, a list view, and links you can share to one party (`dossier.html?lang=en&focus=ipnet`). Node size shows betweenness centrality. Communities are found by label propagation (`graph/src/analysis.js`).

- Data: `graph/src/data.js` (texts in ru/en/ky, sources for every node and edge)
- Component: `graph/src/NetworkDossier.jsx` (props: `lang`, `backHref`, `height`, `initialFocus`). Drop it into any React + Tailwind app.
- Rebuild the offline bundle after edits: `cd graph && npm install && npm run build` → `assets/dossier/`. Fonts (Oswald, JetBrains Mono) are self-hosted. There are no CDN calls.

## Updating
1. Edit `data/*.json` (facts, sources, status) or `content/*.json` (wording and translations). Items are matched by `id` (`F1`, `L14`, `KZ-2022-01` …).
2. Run `python3 tools/build_site.py`. This regenerates `assets/data.js` and the numbered source list.
3. Reload the page. The builder also stamps `?v=<hash>` on the CSS/JS links in `index.html` and `dossier.html`, so visitors get new files right away. Run it again after rebuilding the dossier bundle.

Every item carries a verification status (`official_text`, `measured`, `media`, `inference`, `computed`, `unverified`), which is shown as a badge.

To re-pull the measurements:
- `tools/fetch_ripestat.sh` + `tools/analyze_exits.py`: BGP exit classification
- `tools/ookla_kg.py`: Ookla quarterly speeds (needs `pip install duckdb`)
- `tools/ookla_region.py`: Ookla speeds for the 15 post-Soviet countries (needs `pip install duckdb shapely`, plus country polygons from johan/world.geo.json)

## Reader speed-test form
Set `submit_url` in `data/config.json` to your own endpoint, which receives JSON via POST. Leave it empty and the form only lets readers download or copy their record. Put your channel (Telegram bot, email) in `submit_channel_text`.

To show results, write aggregates to `data/crowd-results.json`:
```json
{"groups": [{"operator": "MEGA", "region": "Бишкек", "month": "2026-12", "n": 12, "down_median": 41.5}]}
```
Publish only groups with n ≥ 5, then rebuild. The privacy rules are in `docs/crowd-form-design.md`.

## Before publishing
- **Anonymity:** `data/config.json` has empty `author` and `contact` fields. `.claude/launch.json` contains a local path with your macOS username, so **don't publish the `.claude/` folder**. Also check file metadata and git history if you use git.
- **Ookla data is CC BY-NC-SA 4.0** (non-commercial). The site carries the attribution. Commercial broadcasters reusing the speed chart should check the licence.
- **Kyrgyz translation** is complete but machine-assisted. Have a native speaker review `content/ky.json` before launch.

## Publish on GitHub Pages
1. Create a repository (from a pseudonymous account; see the safety notes).
2. Push this folder to it. `.gitignore` already excludes `.claude/`, and `.nojekyll` makes Pages serve the files as they are.
3. Go to **Settings → Pages → Deploy from a branch**, choose `main` and `/ (root)`.
4. The site appears at `https://<account>.github.io/<repo>/`. All paths are relative, so it also works as a project page or on any mirror.

## Local preview
`python3 -m http.server 8765`, then open http://127.0.0.1:8765. Or just double-click `index.html`.
