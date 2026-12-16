Updated: 2026-12-16

## Now

1. Decide D1 (public vs private data) and D6 (familiarity layers) in `docs/ARCHITECTURE.md` section 8.

## Next

1. M1 Data model and fixture: enums, `books.bin` layout, import the 153 prototype books.
2. M2 Explore from a book: port the prototype (rings, Explore by, style fit filter).
3. M3 Reader profile and settings: Goodreads CSV import, fit from ratings, settings screen for feel parts.
4. M4 Navigation: zoom and pan, semantic zoom, search, cover thumbnails, "More by author".
5. M5 Catalogue at scale (5,000 baseline books, LLM feel tags). M6 Polish and ship.

## Ideas

- Related-books shelf under the map: a horizontal strip as wide as the map with cover thumbnails of the current list (ring, Explore by results), so the sidebar keeps only the selected book and the filters. Check it against the mobile bottom sheet and the map height it costs.
- Author in one place: "More by author" row always in the sidebar, Author chip only for map lines (today both, plus RESEARCH's halo and trail).
- Regions and kinds from the data at M5: the 5 regions and factual / sci-fi / novel come from 153 books and have no room for fantasy, romance, mystery or YA. Keep M2's legend easy to change.
- D6: drop familiarity layers; closest read already anchors each book to your reads.
- Restore RESEARCH ideas dropped without a reason: 5-reader product check between M4 and M5, blurb at the top of the sidebar, grey for books between regions.
- Mobile from M2 on: no hover on touch and glyphs too small to tap at full zoom-out, so the sidebar and lists are the main path on a phone.
- Tag about 200 unfamiliar books with the LLM before M2 ends, to see whether Feel matches hold up off the hand-checked set (80% per part means all six right on only about 26% of books).
- Fact or fiction twin links (the true story behind a novel and the reverse).
- Recommended by an author you like (Shepherd-style); readers like you (needs rating data).
- Audiobook narrator as a relationship (parked: printed books first).
- Seed books and bridge trails between them; draggable attractors.
- 3D terrain with altitude = style fit (retired 2026-12-16, see `docs/ARCHITECTURE.md` section 2).
- Printable poster export of the map.

## Done

- Plan reviewed for UX: closest read, Want to read, status marks, rank-based rings, trail, empty states (2026-12-16).
- Interaction model agreed: prototype "Explore from a book" (claude.ai/artifact/3BGD78wiJjKtmVpJBJu8ME) (2026-12-16).
- Plan switched from 3D terrain to a 2D map (2026-12-16).
- M0 Project skeleton and architecture plan (2026-12-16).
