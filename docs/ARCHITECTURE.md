# Terra Libris: architecture plan

Updated: 2026-12-16 (rewritten for 2D; the earlier 3D Three.js terrain plan is retired, see "What changed"; UX review applied: closest read, Want to read, status marks, ink lines, rank-based rings, trail, empty states)
Baseline: the "Book constellations" artifact (claude.ai/artifact/HC47ySgTPDCVXBvFkxpLhw), 142 books, SVG + D3.
Reference prototype: "Explore from a book" (claude.ai/artifact/3BGD78wiJjKtmVpJBJu8ME). It is the agreed interaction model; the app ports it and then scales it.
Target: a full-screen 2D map of 3,000 to 10,000+ books on paper-and-ink styling, anchored to the books you have read.
Background, prior art and the reasoning behind each decision: [`RESEARCH.md`](RESEARCH.md).

Contents

1. Product model
2. What changed from the 3D plan
3. System architecture and tech stack
4. Data model and pipeline
5. UI layout and visual system
6. Interaction mechanics
7. Phased build plan
8. Open decisions

---

## 1. Product model

**Thesis.** Existing book maps have no point of reference. The books you have read are your personal experience, so every view is anchored to them: you explore *from* a book you know.

What the thesis requires of every screen:
- **Closest read.** Every unread book names the read book nearest to it on the map ("Closest read: *The Wager*") in the tooltip and the sidebar, so it is always described from something you know.
- **A start from your shelf.** With nothing selected, the sidebar lists your read books as covers (best rated first). Picking one is the first move; search (M4) is the second.
- **A way to act.** The sidebar has a "Want to read" toggle that writes to the user layer. A find ends on your shelf, not only on the screen.
- **Cold start.** A reader with no history picks 3 to 5 books they know before seeing the map (M3).

**Two channels, one job each.**

| Channel | Answers | Shown as |
|---|---|---|
| Position on the map | What is it about? (subject) | Region bubbles; distance from the selected book; two rings |
| Style fit | Is it told the way I like? | High / Medium / Low filter under the map |

**Overview (nothing selected).** Faint region bubbles with serif labels that count your reads ("Adventure & survival · 12 read"). Books as glyphs. Glyph shape = kind (circle factual, diamond sci-fi, square novel). Fill shows status: **read = filled with its region colour**, **want to read = empty, ink outline**, **other = light grey** (`--glyph-other`). Your reads are the only coloured books, so they stand out as the anchors of the map. Style fit chips (High, Medium, Low) sit in the legend bar under the map and show or hide unread books. Read books always show. The sidebar lists your read books (see Thesis).

**A selected book.**
- **Two subject rings** drawn on the fixed map around it: **Similar** (inner: its nearest books) and **Related** (between the rings: the next nearest). Membership is by rank, not a fixed radius: Similar = the nearest *k₁* books, Related = the next *k₂* (start at 12 and 36, tune at 10k). Each ring is drawn at the distance of its last book, so it contains exactly its members and counts stay steady in dense and sparse areas. Read books, ring books and linked books keep their status look at full strength; other unread books fade (the ring circles show which ring a book is in). Click a ring to list its books. The Similar list is the default list on select.
- **Explore by** (one at a time): **Author**, **Feel**, **Setting**, **Story shape**, **Stretch**. Each draws curved lines from the selected book to matching books anywhere on the map, and the sidebar lists just those books. Lines go to the top 20 matches by fit; the list holds all of them ("Lines to the top 20. 214 in the list.").
- **Sidebar order**: Back and breadcrumbs ("From *The Wager* › *Unbroken* › …"), selected book (title, author, Want to read toggle, closest read, feel, setting, story shape, style fit), a divider, Explore by chips, then one list.
- **Every list item says why it is there**: shared themes for rings, the differing part for Feel ("same, except pace: steady"), the matching place and era for Setting, the loved book it is told like for Stretch.

**Relationship definitions** (v1):

| Chip | Matches | Rule |
|---|---|---|
| Rings | Similar / related subject | Rank by map distance from the selected book: nearest *k₁*, then next *k₂* (map uses one scale on both axes) |
| Author | Same author or series | Exact author; series order when known |
| Feel | Told the same way | Same value on all but one of the six feel parts (all when two or fewer parts are enabled), other regions first, best fit first. "Nothing matches" is shown, not hidden |
| Setting | Same place and era | Same or neighbouring place (Europe contains Germany, Britain, Soviet Union) and same or neighbouring era |
| Story shape | Same premise whatever the topic | Same story-shape tag |
| Stretch | Same subject, told like another book you loved | Inside the rings, sharing at most two of six feel parts with the selected book, best fit first. Each item names the loved book that gives it its fit ("Told like *Blindsight*"). See note below |

**Stretch and the fit filter.** Stretch books are told unlike the selected book, so when that book is a loved one they tend to score lower on fit, and with only High on the list is often empty. Two things handle it. Fit is the best match against *any* loved book, so a Stretch book can still fit well by being told like a different favourite; naming that book turns the list into "same subject as *The Wager*, told like *Blindsight*", which is the useful kind of stretch. When the filter hides every Stretch book, the list says so with a one-tap override for this list only: "All 7 are Medium or Low fit. Show them".

**Feel parts** (NoveList appeal factors, StoryGraph, Nancy Pearl's four doors):

| Part | Values |
|---|---|
| Pace | page-turner, steady, slow burn |
| Drive | plot, character, idea, place, language |
| Voice | first-person, one close narrator, several viewpoints, reporter's reconstruction, explainer |
| Shape | one through-line, braided threads, episodes, built on an argument |
| Tone | tense, dark, funny, warm, reflective, full of wonder |
| Prose | direct, rich, dense |

Which parts "Feel" matches on becomes a setting (settings screen, M3), not a chip row on the map.

**Story shapes**: survival, escape, journey or expedition, investigation, first contact, witness to a regime or atrocity, rise and fall, coming of age, transformation, fraud or con, race to invent or discover, war campaign, disaster countdown, guided tour of ideas, spy story. Extend as the catalogue grows.

**Style fit.** For each book, the best weighted match of its six feel parts against any book the reader rated 4 or 5 stars. Default weights follow Facundo's style rules: prose 1.5, shape 1.3, pace / drive / voice 1, tone 0.6. High / Medium / Low are thirds of the reader's unread books, so the split adapts to any reader. On Facundo's data the score tracks his hand-given letters (mean A .88, B .74, C .71, D .65). Known weak spot: a single hard love (Blindsight) lifts books told like it; M3 adds a dislike penalty and per-reader weights.

---

## 2. What changed from the 3D plan

| Was | Now | Why |
|---|---|---|
| 3D terrain, altitude = style fit | 2D map; style fit is a High / Medium / Low filter | The 2D prototype carries everything; height added a lot of build cost for one channel and was hard to read |
| Three.js, camera-controls, troika text, shaders | Canvas 2D for books and lines, SVG for the few overlays, d3-zoom for pan and zoom | 10k glyphs redraw on Canvas 2D in a few ms; no GPU pipeline to maintain |
| Eight 0..1 style metrics | Six categorical feel parts + setting + story shape | Matches how readers describe books and makes "same feel" explainable |
| Draggable attractors, XY pad, seed ridges, height recipes | Parked in Ideas | Not part of the agreed interaction model |
| Familiarity as contour layers | Rings around a selected book (familiarity layers dropped, D6) | The rings answer "how close to this book" directly |
| Typed links all at once | One Explore by chip at a time | Keeps the map readable |

Kept from the old plan: columnar `books.bin`, offline pipeline, Open Library covers, user layer outside git, paper-and-ink tokens, fonts, semantic zoom idea, quadtree picking, worker for heavy maths.

---

## 3. System architecture and tech stack

### Stack (versions current on npm, 2026-12-16)

| Layer | Choice | Why |
|---|---|---|
| Build | Vite 8, TypeScript 7, ES modules | Same as Facundo's other repos |
| Map rendering | Canvas 2D (one canvas for glyphs and lines), SVG overlay for rings, bubbles and labels | Fast enough for 10k glyphs; SVG keeps the few vector overlays crisp and styleable |
| Pan and zoom | d3-zoom 3 + d3-selection 3 | Wheel, drag, pinch, double-tap, constrained extent; transform drives both layers |
| Maths | d3-scale 4, d3-quadtree 3, d3-contour 4 (region bubbles), d3-polygon 3 | Modules only, never the full `d3` bundle |
| Workers | comlink 4.4 | Fit scores, bubble contours and Explore-by queries over typed arrays at 10k |
| State | nanostores 1.5 | Selection, chip, fit filter, zoom shared by map and sidebar |
| Search | minisearch 7.2 | Titles, authors, themes |
| UI | Vanilla TS + CSS, a few custom elements | Sidebar, chips, lists, tooltip |
| Fonts | @fontsource Newsreader, IBM Plex Sans, IBM Plex Mono | Self-hosted |
| Offline build | Node 24 scripts (built-in TypeScript stripping, no tsx), umap-js, an embedding model, an LLM for feel tags | Runs on the Mac, writes `public/data/` |
| Deploy | GitHub Pages on push to `main` | Same as other repos |

Removed: three, @types/three, camera-controls, troika-three-text. Dropped from the plan: d3-force at runtime (offline overlap removal only), d3-delaunay (no constellation mesh).

### Rendering layers (back to front)

1. **Bubbles (SVG)**: one path per region from `d3-contour` density of its books, precomputed per build (`borders.json`), recomputed in the worker only for user-added books. Fill 9%, outline in the region hue, serif label.
2. **Rings (SVG)**: two circles around the selected book in map units, so they scale with zoom; each radius is the distance to the last member of that ring (rank-based, section 1). Clickable.
3. **Links (Canvas)**: quadratic curves from the selected book to the active chip's top 20 matches, in ink (one chip at a time, so lines need no colour of their own).
4. **Glyphs (Canvas)**: circle / diamond / square per kind; fill by status (region colour = read, empty with ink outline = want to read, light grey = other); the selected book gets a heavy ink outline; faded or hidden by selection and fit filter. Drawn in one pass per state bucket.
5. **Labels (SVG)**: selected book, linked books, then as many others as fit, collision-checked (same leader-line spreading as the prototype).

Redraw only on change (selection, chip, filter, zoom frame). Picking: `d3-quadtree.find(x, y, r)` in map space under the zoom transform.

### Source layout

```
src/
  main.ts                boot: load data, mount map and sidebar
  data/
    schema.ts            Book types, enums (feel parts, places, eras, shapes), books.bin layout
    load.ts              fetch + decode books.bin / meta, lazy details
    userLayer.ts         shelf, ratings, settings (localStorage + import)
  model/
    fit.ts               style fit, H/M/L thirds
    explore.ts           ring membership, Author / Feel / Setting / Story shape / Stretch
  worker/
    map.worker.ts        comlink API: fit for all books (score + index of the loved book that gives it,
                         reused by Stretch and Closest read), bubbles for user books
  map/
    view.ts              canvas + SVG layers, d3-zoom transform, redraw scheduler
    glyphs.ts, links.ts, rings.ts, bubbles.ts, labels.ts, picking.ts
  ui/
    sidebar.ts, chips.ts, bookList.ts, legend.ts, search.ts, tooltip.ts, settings.ts
  state/store.ts         selection, chip, filter, zoom; selection trail mirrored to the URL hash
  styles/tokens.css, base.css
scripts/                 offline pipeline (section 4)
public/data/             build output
```

### Performance budget

| Metric | Target (M1 Mac) | Target (recent iPhone) |
|---|---|---|
| Redraw 10k glyphs + links | < 8 ms | < 16 ms |
| Pan / zoom | 60 fps | 60 fps |
| Select a book (rings, lists) | < 50 ms | < 100 ms |
| First paint | < 1.5 s | < 2.5 s |
| Data over the wire | < 1 MB for 10k books | same |

---

## 4. Data model and pipeline

### Offline pipeline (`npm run data`, on the Mac)

```
1 sources    baseline list + Goodreads export CSV + manual additions
2 enrich     Open Library: work id, cover id, year, pages, subjects, subject_places, subject_times, blurb
3 embed      text embedding of title + blurb + subjects
4 themes     theme weights (subjects mapped to the vocabulary + LLM fill-in); regions = theme groups
5 tags       feel parts, setting (place, era), story shape, kind: LLM-tagged against a rubric, cached in
             data/cache/, hand-checked for the seed set
6 project    UMAP(embedding + weighted theme vector) → 2D, normalised to [0,1]², Procrustes-aligned to
             the previous build so the geography does not jump
7 relax      offline collide pass to remove overlaps at full zoom
8 priority   label and zoom priority: popularity x rating x centrality in its theme
9 bubbles    region outlines from density contours
10 pack      books.bin, books.meta.json, details/*.json, borders.json
```

Baseline ("most liked books"): about 5,000 widely read, well-rated books from Open Library dumps (CC0) and Wikidata. Personal Goodreads data only via Goodreads' own CSV export.

### `books.bin` (columnar, little-endian)

| Column | Type | Bytes/book | Meaning |
|---|---|---|---|
| `x`, `y` | Float32 x2 | 8 | map position in [0,1] |
| `kind` | Uint8 | 1 | 0 factual, 1 sci-fi, 2 novel |
| `feel` | Uint8 x6 | 6 | pace, drive, voice, shape, tone, prose (enum indices) |
| `place`, `era` | Uint8 x2 | 2 | setting enums |
| `storyShape` | Uint8 | 1 | enum |
| `region` | Uint8 | 1 | main region |
| `themeIds`, `themeW` | Uint8 x4 x2 | 8 | top 4 themes and weights |
| `author` | Uint32 | 4 | index into authorNames |
| `series`, `seriesNo` | Uint32 + Uint8 | 5 | series id (0 = none), position |
| `rating` | Uint16 | 2 | average rating x 100 |
| `ratingsLog` | Uint8 | 1 | log-scaled ratings count |
| `year`, `pages` | Int16, Uint16 | 4 | |
| `priority` | Uint16 | 2 | zoom / label rank |
| `coverId` | Uint32 | 4 | Open Library cover id (0 = none, use typographic fallback) |
| **total** | | **49** | **10k books ≈ 0.5 MB raw** |

File header (16 bytes): magic `TLB1`, format version (u16), column count (u16), book count (u32), reserved. Each column follows in the order above, padded to 4 bytes; enum index 0 means unknown. `src/data/schema.ts` holds the column list, the fixed enums (kinds, feel parts, places, eras, story shapes) and the encoder/decoder.

`books.meta.json`: book keys, titles, author names, theme and region names (they change with each catalogue build; fixed enums live in `schema.ts`), later Open Library work ids. `details/{index >> 8}.json`: blurb, subjects, ISBN, fetched on click.

### User layer (localStorage, exportable JSON, never in git or `public/`)

```ts
interface UserLayer {
  shelf: Record<BookKey, { status: 'read' | 'reading' | 'to-read'; rating?: 1|2|3|4|5 }>;
                                          // the sidebar's Want to read toggle writes 'to-read' here
  extraBooks: BookRecord[];               // books not in the baseline, placed by theme mix
  settings: {
    feelParts: boolean[6];                // which parts "Feel" matches on
    fitWeights: number[6];                // per-reader weights (default from style rules)
    fitLevels: ('H'|'M'|'L')[];           // filter state
  };
}
```

---

## 5. UI layout and visual system

### Layout

```
┌───────────────────────────────────────────────────────────────┬──────────────────┐
│  ⌕ search (top, floating)                                     │ ‹ Back · trail   │
│                                                               │ Selected book    │
│                 full-viewport map (canvas + SVG)              │ title, author    │
│                                                               │ [Want to read]   │
│                                                               │ closest read     │
│                                                               │ feel · setting   │
│                                                               │ story shape, fit │
│                                                               │ ──────────────── │
│                                                               │ Explore by       │
│                                                               │ [Author][Feel]   │
│                                                               │ [Setting]        │
│                                                               │ [Story shape]    │
│                                                               │ [Stretch]        │
│                                                               │ list (covers)    │
│ ○ Read ◉ Want to read ● Other     Style fit [High][Med][Low]  │                  │
└───────────────────────────────────────────────────────────────┴──────────────────┘
```

- Sidebar: 340 px, right; collapses to a bottom sheet under 700 px. With nothing selected it shows "Start from a book you have read" and your read books as covers, best rated first; with no read books it shows the cold-start picker (M3).
- Legend bar under the map (or floating bottom-left in full screen): status key + Style fit chips.
- Book lists use **cover thumbnails** like a bookstore shelf (Open Library Covers API by cover id; generated typographic cover when missing), title and author under each, badges for read / want to read.
- Zoom controls bottom-right (+, −, reset).

### Colour and type

Tokens stay in `src/styles/tokens.css`. Region hues: slate `#3B6978` (Mind & cosmos), sage `#6B8E78` (Science & machines), plum `#7E5A73` (Inner life & culture), ochre `#D4A359` (History & crime), terracotta `#C85A32` (Adventure & survival). Status by fill (changed 2026-12-16 after the M2 preview): read = filled with its region hue; want to read = empty glyph with an ink outline; other = light grey (`--glyph-other`). Rings do not recolour glyphs: unread books outside the rings and lines fade instead; read books never fade. Explore by lines are ink, whatever the chip: only one chip is active at a time, and region hues on lines would compete with the bubbles. Rings in ink, never in a hue. Newsreader for titles and region labels, IBM Plex Sans for UI, Plex Mono for numbers. The `--style-a..d` tokens are retired.

---

## 6. Interaction mechanics

- **Hover**: tooltip with title, author, closest read (unread books), themes, fit level.
- **Click a book**: select it; rings and sidebar update; the last Explore by chip stays active, otherwise the Similar ring is listed. Clicking a linked book moves the selection there and adds it to the trail.
- **Trail**: each selection is pushed to the URL hash, so browser Back and the sidebar's Back step to the previous book, and breadcrumbs show the path from the first book ("From *The Wager* › *Unbroken* › *Seabiscuit*"); clicking a crumb jumps back there. The URL also makes a view shareable.
- **Want to read**: toggle in the sidebar; updates the glyph mark at once and saves to the user layer.
- **Click a ring**: turns the chip off and lists that ring's books.
- **Chip**: one at a time; clicking the active chip turns it off (ring list returns).
- **Fit chips**: any combination; hide unread books outside the chosen levels from the map, rings, links and lists. Hidden books are counted, never silently dropped: every list that loses books says so ("4 hidden by fit filter").
- **Empty states**: each list has a sentence, not a blank. Feel: "Nothing matches on 5 of 6 parts." Setting: "Setting not known for this book" (chip disabled). Stretch: see section 1.
- **Empty map / Escape**: clear selection.
- **Zoom (M4)**: d3-zoom with semantic levels: zoomed out shows region bubbles and labels only for read books; mid shows theme sub-bubbles; close shows all labels that fit. Ring radius is in map units, so zooming in spreads a crowded ring.
- **Reduced motion**: no transitions. Keyboard: `/` search, `Esc` clear, arrow keys step through the current list.

---

## 7. Phased build plan

### M0 Project skeleton (done 2026-12-16)

### M1 Data model and fixture (done 2026-12-16)
- `schema.ts` with the enums and `books.bin` layout; encoder/decoder with a round-trip test.
- `scripts/import-prototype.ts`: the 153 prototype books split in two. Book facts (themes, feel parts, setting, story shape) go to `public/data/`; Facundo's status and ratings go to `data/user/facundo.json` (gitignored), loaded through the user-layer import (D1).
- Done when: the fixture loads and logs 153 records with all tags intact, and `public/data/` holds no status or rating.

### M2 Explore from a book (medium) — port of the prototype
- Map view (canvas + SVG), bubbles, glyph shapes, status colours, tooltip.
- Selection, two rank-based rings, Explore by chips (ink lines, top 20), sidebar with one list, Style fit chips in the legend.
- From the thesis: read books in the empty sidebar, closest read in tooltip and sidebar, reasons on list items, Want to read toggle (localStorage), trail with Back and breadcrumbs in the URL hash, hidden-by-filter counts and empty states.
- Done when: the app covers the prototype for the 153 books (with the changes above) and the prototype can be retired.

### M3 Reader profile and settings (medium)
- User layer, Goodreads CSV import, shelf and ratings in localStorage, JSON export.
- Cold start: a reader with no history picks 3 to 5 books they know before seeing the map.
- Fit computed from the imported ratings; dislike penalty; settings screen for feel parts and fit weights.
- "My profile" page: a dashboard of the reader's style next to the map (the map shows subjects relative to read books, the profile shows how the reader likes a book told). Shelf stats, the six feel parts with Look for / Fine / Avoid traits, a radar of the fit weights, the big-idea exception, average rating by the map's themes, topics to explore. Reads only user-layer data. Open: whether it is also the settings screen. Reference: claude.ai/artifact/JHcAzJwnegriBs7SNScAmm; details in `docs/RESEARCH.md` section 3.
- Done when: a new reader can import a CSV and get sensible High / Medium / Low splits, Facundo's letters are still reproduced, and the profile page shows the reader's fitted weights and traits, not the defaults.

### M4 Navigation (medium)
- Zoom and pan (d3-zoom), semantic zoom levels, label manager, search, cover thumbnail lists, "More by author" row.
- Done when: you can find any book by search or by zooming, and lists show covers.

### M5 Catalogue at scale (large)
- Offline pipeline, 5,000 baseline books + your shelf, LLM feel tags with a hand-checked sample, 10k stress test.
- Done when: 10k books load in < 1.5 s and pan at 60 fps; feel tags agree with a hand-checked sample of 100 books on ≥ 80% of parts.

### M6 Polish and ship (medium)
- Mobile bottom sheet, touch, accessibility pass, contrast check, Night preset, iPhone test, GitHub Pages deploy (unlisted, D1).

---

## 8. Open decisions

- **D1 Public or private. Decided 2026-12-16: unlisted.** The site is on GitHub Pages and anyone with the link can open it, but it is not linked anywhere and asks search engines not to index it (`noindex` meta tag and `robots.txt`). That keeps it out of search results, but it is not access control. Personal reading data (status, ratings, letters) never goes into `public/` or git: it lives in the user layer and loads from an import file, once per device.
- **D2 Baseline source.** Recommendation: Open Library dumps + Wikidata; Goodreads only from your own CSV export.
- **D3 Tagging cost.** LLM tags for 5,000 books cost money once (cached). Recommendation: tag the 153 prototype books first and hand-check them, then batch.
- **D4 Embedding model.** Recommendation: a small local model; switch only if clusters look poor.
- **D5 Framework.** Vanilla TS unless the settings screen grows into many forms.
- **D6 Familiarity layers. Decided 2026-12-16: none, and no setting for it.** The map stays anchored to your reads through defaults that need no configuration: read books are always drawn (filled with their region colour) and labelled at every zoom; every unread book names its closest read; each region label counts your reads ("Adventure & survival · 12 read"), so a region with 0 read is visibly new ground. The rings already answer "how close to this book". Revisit only if testers can't tell where their unexplored areas are.
- **D7 Explore-by label.** "Explore by" is a working label (alternatives: Connect by, Find more by).
