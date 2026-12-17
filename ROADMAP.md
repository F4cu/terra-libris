Updated: 2026-12-17

## Now

1. Update `docs/ARCHITECTURE.md` for the extended thesis: explore outside the bubble from an anchor, with the tension between the two as the USP. Adopt prototype "Vary one thing" (claude.ai/artifact/3suu9tSsk8rkHAbAQ6aQ9b) as M2's explore model, and split Feel into Mood and Style. See `docs/RESEARCH.md`, "Stepping out of the bubble from an anchor", and section 4 change 12.
2. M2 Explore from a book: port the prototype with the new explore model (Explore by one dimension, distance slider, trails with a bridge book, close ring and related bubble, Same / Different tooltip), the style fit filter and the UX review changes.

## Next

1. Decide: what to prototype and research before M3 (book input is one open question, see Ideas).
2. Decide: closest read rule. Nearest read book on the map agrees with Facundo's hand picks for only 21 of 108 books (48 in the 3 nearest, 83 in the 10 nearest); 88 of 108 hand picks share a theme with the book. Options: keep map distance, rank by shared themes then distance, or blend in feel. `test/model.test.ts` logs the agreement.
3. M3 Reader profile and settings: fit from ratings, settings screen for feel parts, and a "My profile" page: a dashboard of my style (feel-part weights, look for / fine / avoid per part, average rating by theme, topics to explore, shelf stats). The map shows subjects relative to my read books; the profile shows how I like a book told. Reference: claude.ai/artifact/JHcAzJwnegriBs7SNScAmm; see `docs/RESEARCH.md` section 3. How readers add their books is open (see Ideas).
4. M4 Navigation: zoom and pan, semantic zoom, search, cover thumbnails, "More by author".
5. M5 Catalogue at scale (5,000 baseline books, LLM feel tags). M6 Polish and ship.

## Ideas

- Touch preview for explore: first tap shows the Same / Different tooltip, second tap makes the book the anchor (phones have no hover, and the trail boxes are gone).
- Style fit after the Mood / Style split: use the five Style parts only, and leave mood to the explore control.

- How readers add their books: Goodreads CSV import in the app, a questionnaire, or both. For prototyping, `npm run data:goodreads` turns a Goodreads export into a reading file and the dev server loads it by default.
- Related-books shelf under the map: a horizontal strip as wide as the map with cover thumbnails of the current list (ring, Explore by results), so the sidebar keeps only the selected book and the filters. Check it against the mobile bottom sheet and the map height it costs.
- Author in one place: "More by author" row always in the sidebar, Author chip only for map lines (today both, plus RESEARCH's halo and trail).
- Regions and kinds from the data at M5: the 5 regions and factual / sci-fi / novel come from 153 books and have no room for fantasy, romance, mystery or YA. Keep M2's legend easy to change.
- Restore RESEARCH ideas dropped without a reason: 5-reader product check between M4 and M5, blurb at the top of the sidebar, grey for books between regions.
- Mobile from M2 on: no hover on touch and glyphs too small to tap at full zoom-out, so the sidebar and lists are the main path on a phone.
- Tag about 200 unfamiliar books with the LLM before M2 ends, to see whether Feel matches hold up off the hand-checked set (80% per part means all six right on only about 26% of books).
- Sturdier CI, in rough order of value:
  - Run `npm run lint` and `npm test` in `deploy.yml` before the build, so a failing check blocks the deploy (today only type check and build gate it).
  - A separate check workflow on pull requests and branches, with deploy only from `main`.
  - Personal-data guard: fail if `public/` or `dist/` holds shelf, rating or letter fields (the fixture test covers `public/data` only).
  - Size budget: fail if `books.bin` + meta exceed the section 3 budget (< 1 MB for 10k books) or the JS bundle grows past a set size.
  - Browser smoke test (Playwright): the app loads, logs or draws 153 books, no console errors; later a select-a-book flow.
  - Contrast check of `tokens.css` pairs (WCAG AA) and a stricter lint (oxlint type-aware rules or a formatter) once the code grows.
  - Dependabot for npm and GitHub Actions.
- Fact or fiction twin links (the true story behind a novel and the reverse).
- Recommended by an author you like (Shepherd-style); readers like you (needs rating data).
- Audiobook narrator as a relationship (parked: printed books first).
- Seed books and bridge trails between them; draggable attractors.
- 3D terrain with altitude = style fit (retired 2026-12-16, see `docs/ARCHITECTURE.md` section 2).
- Printable poster export of the map.

## Done

- Thesis extended: explore outside the bubble from an anchor; the USP is the tension between the two. Prototypes A (tabs), B (master slider, rejected) and C ("Vary one thing", current direction) (2026-12-17).
- M1 Data model and fixture: `books.bin` format with round-trip tests, 153 prototype books imported, personal shelf split into `data/user/` (2026-12-16).
- D6 decided: no familiarity layers or setting; read books, closest read and read counts on region labels anchor the map (2026-12-16).
- D1 decided: unlisted site (link only, noindex), personal reading data only in the user layer (2026-12-16).
- Plan reviewed for UX: closest read, Want to read, status marks, rank-based rings, trail, empty states (2026-12-16).
- Interaction model agreed: prototype "Explore from a book" (claude.ai/artifact/3BGD78wiJjKtmVpJBJu8ME) (2026-12-16).
- Plan switched from 3D terrain to a 2D map (2026-12-16).
- M0 Project skeleton and architecture plan (2026-12-16).
