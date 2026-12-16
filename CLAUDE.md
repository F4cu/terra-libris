# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

Terra Libris: a full-screen 2D map of books that you explore from the books you have read (Canvas 2D +
SVG overlays, D3 modules for maths and zoom). It evolves the "Book constellations" artifact
(claude.ai/artifact/HC47ySgTPDCVXBvFkxpLhw); the interaction model to port is the "Explore from a book"
prototype (claude.ai/artifact/3BGD78wiJjKtmVpJBJu8ME). **Read `docs/ARCHITECTURE.md` before any feature
work**: it holds the product model, schema, rendering layers and milestones. `docs/RESEARCH.md` explains
why each decision was made. The 3D terrain plan was retired on 2026-12-16; do not reintroduce Three.js.

## Commands

```bash
npm install
npm run dev       # Vite dev server
npm run build     # type check (app + Node code) + build to dist/
npm run preview   # serve dist/
npm run lint      # oxlint, fails on warnings
npm test          # node:test over test/**/*.test.ts (schema round-trip, fixture checks)
npm run data:prototype  # rebuild public/data from data/user/prototype.txt (personal, local only)
```

Scripts and tests run as TypeScript directly on Node 24 (no tsx); import local files with the `.ts`
extension. CI runs only the type check and build, not lint or tests. **Pushing to `main` deploys** via `.github/workflows/deploy.yml` (GitHub Pages).

## Architecture rules

- Use D3 modules only (`d3-scale`, `d3-quadtree`, `d3-contour`, `d3-polygon`, `d3-zoom`,
  `d3-selection`), never the full `d3` bundle. D3 may own the zoom behaviour and the few SVG overlays
  (bubbles, rings, labels); books and link lines are drawn on the canvas.
- No per-book DOM elements. Glyphs and links go on one canvas, redrawn only when something changes.
- Heavy maths over the whole catalogue (fit scores, bubble contours) runs in `src/worker/` through
  comlink, passing typed arrays as transferables.
- Two channels, one job each: position = subject, style fit = filter. Do not encode fit as size or height
  (tried, hard to read).
- Book data is columnar (`public/data/books.bin` + `books.meta.json`); the column layout lives in
  `src/data/schema.ts` and section 4 of the plan. Change both together.
- Colours and fonts come from `src/styles/tokens.css` (section 5 of the plan). No raw hex elsewhere
  in CSS; canvas code reads colours from the tokens.
- Personal reading data (shelves, ratings) never goes into `public/` or git. It lives in the user
  layer (localStorage, import file under `data/user/`, which is gitignored).

## Conventions

- Conventional Commits. No CHANGELOG.md; `ROADMAP.md` (Updated / Now / Next / Ideas / Done) is the
  status file.
- Handoff briefs go in `.claude/handoff/` and stay local (gitignored).
- Copy in the UI: plain sentences, no em dashes.
