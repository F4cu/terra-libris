# Terra Libris: product research and proposed plan changes

Updated: 2026-12-17 (thesis extended: anchor plus stepping out of the bubble; explore prototypes A to C)
Purpose: check the plan in `ARCHITECTURE.md` from a product design angle before the first commit. Three questions:

1. Has something like this been done, and what can we take from it?
2. How do style and familiarity become settings any reader can tune, not Facundo's rules?
3. In what other ways do readers discover books, and which belong in the map?

Section 4 lists the concrete changes to the plan. Nothing in `ARCHITECTURE.md` has been changed yet.

## Product thesis (Facundo, 2026-12-16, extended 2026-12-17)

Existing book maps show the catalogue, with no point of reference. People judge new things from personal experience, and the books you've read are your experience. Terra Libris anchors every view to them: what you've read is the ground you stand on, and everything else is described from there.

What follows from it:
- Every unread book is described relative to a read one: "Like *The Wager*, but…" (the artifact's "closest to" and "what's different" fields become the default tooltip line).
- Familiarity layers are always on; exploring starts from a selected book (see section 3).
- Cold start: a reader with no history picks 3 to 5 books, films or stories they know before seeing the map, so there is always a reference.

**Extended 2026-12-17: step out of the bubble, from an anchor.** Research with readers showed they want help leaving their information bubble, and the literature warns that recommendation algorithms build echo chambers (section 2). But a jump to something unrelated feels random and gets ignored. Terra Libris wants both: encourage readers to explore outside the bubble, and keep a book they know as the point of reference for every step out.

**The USP is the tension between the two.** Familiarity (converging on what you know) and divergence (getting out of the bubble) are usually separate features: "more like this" in one place, "surprise me" in another. Here they are one control. You pick a book you have read, pick one thing to change, and choose how far it moves. Everything else stays as close to the anchor as possible, so the further you go, the more you can still say why a book is there.

What follows from the extension:
- **One thing changes at a time.** The reader picks a single dimension to vary (Subject, Mood, Style, Story type, Setting); the others are held as close as possible.
- **Distance is explicit and the reader sets it.** A slider from Same to Far for that dimension, shown warm (close) to cold (far) on the slider and on the map.
- **Every far book has a way back.** Results come as short trails: anchor, a bridge book one stop closer, then the book at this distance. From an unread start, the trail ends on a book the reader has read.
- **Same and different are always spelled out** against the anchor, never as a single score.

---

## 1. Prior art

None of the projects found combines all three of the ideas here: a terrain whose height is personal fit, live reshaping by dragging, and style plus novelty as separate axes. Each piece exists on its own somewhere. The search was a few hours of web research, not an exhaustive survey.

| Project | What it is | Takeaway for Terra Libris |
|---|---|---|
| [Open Syllabus Galaxy](https://blog.opensyllabus.org/galaxy-v2) | UMAP map of 1.1 M books and articles, built from which works are assigned together in courses. WebGL points, 500k loaded first, more fetched by bounding box on zoom | Proof that the technical approach scales far past 10k. Two design rules to copy: a work only gets its field's colour if more than 50% of it belongs to that field, otherwise it is grey "multiple fields", which is a natural way to show **bridge books**. And searching course descriptions found books better than searching titles, so **search by meaning, not only by title** |
| [Literature-Map (gnod)](https://www.dunedinlibraries.govt.nz/services/find-a-good-book/literature-map) | Type an author, nearby authors float around them, distance = "readers who like one like the other" | The oldest version of "distance = similarity" for books, and still used by libraries. Shows that **author** is a strong unit of navigation, not only the single book |
| [Map of the Literature II](https://reactormag.com/this-wonderful-map-charts-out-the-wide-world-of-literature/) (Martin Vargic) | Hand-drawn fantasy-style map: movements and genres are continents, authors are countries, works are cities, 7,000+ points | The closest in spirit to the visual idea. Readers enjoy it as an object to explore and search for favourites. Its **named places** (continents, countries) are what make it legible; an embedding map needs that naming too |
| [BookGraph](https://dev.to/noelierx/i-built-bookgraph-to-map-the-hidden-connections-between-my-books-4bhf) | Upload your books, see them as a "constellation" of semantic links | Same name and idea as the original artifact. The one piece of user feedback: a commenter **could not tell why two books were connected**. Every link and every neighbour needs a visible reason |
| [The Pudding: book covers by visual similarity](https://pudding.cool/2019/07/book-covers/) | 11 years of bestseller covers laid out by visual similarity | Covers as glyphs at close zoom are recognisable at a glance, which titles are not |
| [LibraryLens](https://arxiv.org/html/2510.09502v1) (Harvard, 2025) | Goodreads CSV import drawn as 2D virtual shelves, recoloured by genre, age or rating | Recolouring the same layout by a different facet made users **notice blind spots** in their own reading (e.g. few 5-star reads). Testers accepted automatic layouts but **wanted manual overrides** |
| [The Bohemian Bookshelf](https://innovis.cpsc.ucalgary.ca/Research/BohemianBookshelf) (Calgary) | Five linked visualisations of one library collection, built for serendipity | Its five principles fit this project almost exactly: multiple visual access points, highlight adjacencies, flexible pathways, curiosity through distinct visuals, and a playful approach |
| [Whichbook](https://whichbook.net/about) (Opening the Book) | Find books with mood sliders (e.g. optimistic, unpredictable, unusual), by character, plot shape, or a world map of where books are set | The closest thing to "draggable parameters" that has been running for years. Also shows **other ways in**: the setting on a globe, plot shape, the main character. Each book has a short note on what it feels like to read, plus a sample paragraph |
| [The StoryGraph](https://bookriot.com/storygraph-review/) | Goodreads alternative: mood, pace, page count, content warnings, community tags, onboarding questionnaire | Style vocabulary that readers already use. Mood and pace come from **community tagging**, which is only as good as its coverage, so a 10k catalogue needs a fallback such as an LLM-scored baseline |
| [MovieLens diversity slider](https://arxiv.org/html/2309.13296v1) (field experiment, 1,859 users) | A slider to choose how broad recommendations are, against a carousel with fixed broad picks | Narrow-taste users **explored more with the slider, and kept exploring after it was removed**. But overall satisfaction was **higher for ready-made broad picks than for adjusting the slider**. So presets should come first, with fine-tuning one step away |
| [RecField](https://arxiv.org/pdf/2611.34330) (2026) | Users arrange films into zones on a canvas; each zone shows labelled recommendations ("Director: Miyazaki") | Only 14% of favourites came straight from the recommendation lists, yet favourites in that group rated higher, because the lists prompted searching. Recommendations work best **inside the user's own task** (arranging their shelf), with **transparent labels** |

## 2. How readers actually find and choose books

**Where they find them:**
- Word of mouth is the top channel: 44% in [BookNet Canada's survey](https://booknetcanada.ca/?p=2161), and 64% get recommendations from family, friends or co-workers per [Pew](https://www.pewresearch.org/internet/2013/03/18/what-should-i-read-next/).
- Browsing comes next: online retailers 32%, physical stores 31%, libraries 26%. Then social media 24%, bestseller lists 22%, awards 11%.
- Fiction readers [trust personal recommendations more than algorithms](https://www.ualberta.ca/en/folio/2023/05/recommended-reading-personal-book-suggestions-carry-more-weight.html) (3,000+ readers, 56 countries). The researchers warn that algorithms create echo chambers.

**What makes them pick one** ([BookNet](https://booknetcanada.ca/blog/2018/7/4/judging-a-book-by-its-cover-what-influences-book-buyers-to-make-a-purchase/), share naming it the single top factor):
- familiarity with the author 35.5%
- a synopsis or sample 25.8%
- familiarity with the series 17.2%
- cover 6.9%
- awards or bestseller badges 6.5%

In a [smaller, Instagram-heavy survey](https://clits.squarespace.com/study/how-readers-find), 93% said they consider the description.

**How librarians describe a book's style:** NoveList's "appeal factors" ([list](https://oklahoma.gov/content/dam/ok/en/libraries/documents/lib-dev/course-materials/Appeal-Factors.pdf)) are an established vocabulary:
- Pace: fast, intensifying, leisurely
- Storyline: plot-driven, character-driven, nonlinear, world-building
- Tone: atmospheric, bittersweet, feel-good, suspenseful, thought-provoking, whimsical …
- Character: large cast, unreliable narrator, quirky …
- Writing style: candid, descriptive, gritty, stream of consciousness …
- Audio narration: deadpan, full cast, warm …

### Ways in that the plan does not cover yet

| Way in | Evidence | Where it fits |
|---|---|---|
| Author | Top choice factor (35.5%); Literature-Map | Author trails: an author's books joined as a path; search by author jumps to their "territory" |
| Series | 17.2% top factor | Series as a chained path; book 1 marked |
| Description / sample | 25.8% top factor; 93% consider it | Book panel leads with blurb and a short "what it feels like" note, before scores |
| Friends | Top channel (44% / 64%); trusted over algorithms | Overlay a friend's shelf (their CSV or a shared link): "where are Ana's peaks?"; shared trails |
| Mood | StoryGraph, Whichbook | A mood lens: pick 1 to 3 tones, matching ground rises |
| Setting (place) | Whichbook's globe | A second view: books on a world map by where they are set |
| Setting (time) | Whichbook, the artifact's WWII / Cold War themes | Era-of-story slider or timeline strip |
| Plot shape / main character | Whichbook | Facets in the filter panel, not on the map |
| Awards and lists | 11% to 22% channels | Baseline "landmarks": prize winners as labelled monuments |
| Search by meaning | Open Syllabus | "a heist in space", "survival at sea but funny": embedding query becomes a glowing area on the map |
| Surprise | Bohemian Bookshelf, MovieLens | A "Surprise me" walk: a high-fit book at moderate distance, with the path that leads there |
| Cross-media | Whichbook "Parallels" | Ideas list: "if you liked this film / album" as seeds |

## 3. Making style and familiarity configurable for every reader

Today the artifact bakes in Facundo's rules: Style A to D follows `style-rules.md`, and Subject L/M/H is distance from his reads. The aim is to keep that power while making it a **reader profile** anyone can build in under two minutes.

**Separate facts about the book from the reader's taste.**
- Book facts: appeal metrics per book (pace, storyline, tone tags, character, writing style, length, era, audio narration where known, content warnings). These are the same for everyone, scored once in the pipeline.
- Reader taste: a `ReaderProfile` with, per factor, a **preferred range** and an **importance** (0 = don't care … 3 = deal-breaker). Style fit = weighted distance between the book's facts and the profile. Letters A to D become output only, shown to others as plain words: Great fit, Good fit, Stretch, Hard going.

```ts
interface ReaderProfile {
  name: string;                                   // "Facundo", "Quick escapes", ...
  factors: Record<Factor, { range: [number, number]; importance: 0 | 1 | 2 | 3 }>;
  tones: { love: Tone[]; avoid: Tone[] };
  dealBreakers: { maxPages?: number; contentWarnings?: string[] };
  trade: { idea: number };                        // how much a mind-bending idea offsets a harder style (Facundo: about 1 grade)
  familiarSplit: [number, number];                // quantile cut-offs for the default three layers (default .35, .65)
}
```

**Three ways to build a profile, all editable afterwards:**
1. **Import** a Goodreads or StoryGraph CSV. Fit the importances from the ratings (which factors separate 5-star reads from 2-star ones). Facundo's 142 books are the test: the fitted profile should reproduce his hand-given letters.
2. **Pick 5 loved and 2 disliked books** from the baseline. Their metrics set the ranges.
3. **This or that**: 8 quick pairs ("fast and plotty" vs "slow and beautiful"). This covers readers without a history.

Presets ship as example profiles: Page-turner, Literary, Comfort reads, Big ideas, and "Facundo" as a worked example.

**Familiarity becomes relative and tunable.**
- Novelty = embedding distance from the reader's own read books, cut into Familiar / Nearby / New ground by **that reader's quantiles**, not fixed thresholds. A reader with 20 books and one with 900 both get a meaningful split.
- **Default view is the overview (decided 2026-12-16):** themes as faint region bubbles, books you've read in white (ink outline), books you want to read (bookmarked / to-read shelf) in red, every other book in grey. The familiarity shading sits underneath.
- **Default view, no slider (decided 2026-12-16):** three familiarity layers are always on the map, as the lower contour bands: familiar, nearby, new ground. The cut-offs are the reader's own quantiles (about the closest 35%, the next 30%, the rest).
- **Selected book, three zones (decided 2026-12-16):** selecting a book draws a circle around it split into three concentric zones, each a third of the books inside the circle, distance measured from that book:
  - **Similar**: shares most of its themes and feel. The safest next read.
  - **Related**: shares a theme or two. A step sideways.
  - **New ground**: loosely connected. Somewhere different that still starts from this book.
  The slider ("How far from this book?") has exactly these three steps: Similar, Related, New ground. Each step opens the next ring and lists that ring's books with its definition, grouped under each book's main theme (largest group first, a colour mark for the theme's region, nearest books first within a group); Clicking a ring on the map moves the slider to it. Colour: dots in the chosen ring are filled with their region's colour (with an ink outline, so ochre and slate stay visible); dots in the other two rings are hollow grey circles; dots outside the circle fade. Rings are drawn in ink, the chosen one lightly shaded, so ring colour never competes with region colour. The map must use the same scale on both axes or the drawn rings won't match the distances. The circle has a fixed default size (about 30% of the map in the demo, to tune at 10k books); no separate size control and no zone buttons. Demo: https://claude.ai/artifact/9eD6keAsRusLUafCz8wiPP
- **Theme bubbles stay on (decided 2026-12-16):** faint region bubbles (9% fill, thin outline in the region's hue, label in a darker shade of it) sit under the familiarity layers in every view, including when a book is selected, so the main themes stay readable. Theme-level bubbles appear on zoom as planned.
- **Cross-theme links (decided 2026-12-16):** when two books in different regions are connected (a book's secondary theme is another book's main theme; later also embedding neighbours across regions), a curved line joins them. Shown only when a book is selected (none in the overview): that book's links, labelled with the shared theme, and listed as "Linked across regions" in the Book tab.
- The artifact's "sweet spot" (Style A/B with Subject H) becomes a lens anyone can switch on: "easy to read, new to me".

- **Book lists as cover thumbnails (decided 2026-12-16):** every list in the sidebar (ring lists, trails, search results, bridge books) shows covers like a bookstore shelf, not plain titles: a wrapping grid of cover thumbnails with the title and author under each, grouped by theme as before, read and want-to-read marked with a small badge. Hover or tap a cover for the tooltip; click to select the book. At close zoom the map glyphs can also become tiny covers (The Pudding's cover map shows covers are recognisable at a glance).
  - Source: [Open Library Covers API](https://openlibrary.org/dev/docs/api/covers), `covers.openlibrary.org/b/olid/<OLID>-M.jpg`. Look up by cover ID or OLID: lookups by ISBN are limited to 100 per IP per 5 minutes, and the API must not be crawled. The pipeline stores each book's cover ID; for bulk, Open Library points to its archive.org cover dumps.
  - Fallback when a book has no cover: a generated typographic cover (title and author in Newsreader on the book's region colour), so the shelf never shows gaps.
  - Pipeline change: add `coverId` (Uint32) to `books.bin`; precompute small thumbnails into a sprite atlas if covers are used on the map itself.

- **Same author on select (decided 2026-12-16):** selecting a book also shows the author's other books, whatever ring or region they fall in. Book tab: a "More by <author>" cover row at the top, above the ring lists, read and want-to-read badged. Map: those books get an ink halo and a dotted trail joining them in publication order, drawn on top of the rings. Series work the same way ("Next in series"). Authors often cross regions (Grann: *The Wager* in Adventure, *Killers of the Flower Moon* in History & crime), which is exactly what makes this useful. Examples already in Facundo's data: Grann, Hillenbrand (*Unbroken*, *Seabiscuit*), Higginbotham (*Midnight in Chernobyl*, *Challenger*), Ted Chiang, Kafka, Hesse.

### Relationship types (decided 2026-12-16)

Selecting a book shows typed relationships, each a toggle chip with its own line colour. Printed books only for now (no audiobook narrator). Prototype comparing views A/B/C with these chips: https://claude.ai/artifact/8a6jWb6t9dsXxESxG2Dfc9

**v1 types**
- **Similar subject**: weighted theme overlap.
- **Same author or series.**
- **Same feel**, split into six parts the reader switches on or off. A book matches on every chosen part, or on all but one when three or more are on; other regions are listed first. If nothing matches, say so and suggest switching a part off.
  - Pace: page-turner / steady / slow burn
  - Drive: plot / character / idea / place / language (Nancy Pearl's four doors, plus "idea" for SF and science)
  - Voice: first-person / one close narrator / several viewpoints / reporter's reconstruction / explainer
  - Shape: one through-line / braided threads / episodes / built on an argument
  - Tone: tense / dark / funny / warm / reflective / full of wonder
  - Prose: direct / rich / dense
- **Same setting**: place and era, matching or neighbouring (Europe contains Germany, Britain, Soviet Union; eras step 1700s, 1800s, 1900-45, 1945-90, 1990-now, future). Open Library has `subject_places` and `subject_times` for many works.
- **Same story shape**: the premise whatever the topic (survival, escape, journey, investigation, first contact, witness, rise and fall, coming of age, transformation, con, race to invent, war campaign, disaster countdown, guided tour of ideas, spy story).
- **Closest read**: the reader's own anchors.

**Later**: true story / novel twin, "in conversation with" (influences, replies, prize lists; Wikidata), recommended by an author you like (Shepherd model), readers like you (needs rating data), opposite feel on the same subject as a stretch pick.

**Why the feel parts matter for altitude**: they map onto the style rules (hook, direct prose, one through-line, one protagonist), so the style-fit height can be computed from them and the reader's profile weights, instead of a single A-D letter. Data: an LLM tags each book from its description and reviews, reviewed by hand for the seed set. Sources: NoveList appeal factors (pace, mood, style, characterization), StoryGraph (mood, pace, plot vs character), Nancy Pearl's four doors.

### 2D, not 3D (decided 2026-12-16)

Facundo dropped the 3D elevation: the app stays a 2D map, zoom comes later. Style fit no longer needs height:
- **Style fit** = best weighted match of the six feel parts against any book the reader rated 4-5 stars (prose 1.5, shape 1.3, pace/drive/voice 1, tone 0.6). On Facundo's data it tracks his hand letters (mean A .88, B .74, C .71, D .65). Weak spot: one hard love (Blindsight) can lift similar hard books.
- Shown as three chips, **High / Medium / Low fit** (thirds of the reader's unread books, so reader-relative), that show or hide books on the map and in lists. Read books always show. Dot size was tried and was hard to read.
- **Selected book** (view "D · Map + rings", explore chips superseded on 2026-12-17 by "Stepping out of the bubble from an anchor"): fixed map, two rings around the book (Similar inside, Related between rings; ring books in region colour), an "Explore by" row of short chips, one at a time: Author, Feel, Setting, Story shape, Stretch. Stretch = books inside the subject rings that match the selected book on at most 2 of the 6 feel parts (same subject, told differently), best fit first. Each draws lines to matching books anywhere on the map. Feel, setting, story shape and fit are shown as text in the sidebar.
- Fact vs fiction is not a link: it is shown by glyph shape (diamond, square, dot) as in the original prototype.
- The six feel-part chips move to a settings screen later; similar-subject and closest-read chips are replaced by the rings.
- Prototype: https://claude.ai/artifact/8a6jWb6t9dsXxESxG2Dfc9
- ARCHITECTURE.md rewritten for 2D on 2026-12-16.

### My profile page (proposed 2026-12-17, M3)

The map and a profile page do two different jobs and complement each other:
- **The map** is the reference for subjects: what books are about and how they relate to the books you have read (position = subject).
- **My profile** is the reference for you: a dashboard of how you like a book told (style), plus a summary of your shelf. It is the readable face of the `ReaderProfile`, so style fit on the map stops being a black box.

Reference dashboard, built by hand from Facundo's Goodreads snapshot and style answers: https://claude.ai/artifact/JHcAzJwnegriBs7SNScAmm. What it shows:
- **Headline**: one sentence that sums up the style ("Direct, going somewhere, with real stakes").
- **Shelf stats**: books read and rated, five-star count, did not finish, reading now, leisure vs work books, books a year.
- **Style, how it's told**: the six feel parts (pace, drive, voice, shape, tone, prose), each with traits sorted into Look for / Fine / Avoid as chips the reader can move, and a one-line reason from their own reads ("Enemy at the Gates was dropped for its switching").
- **Weight of each part**: a radar of the fit weights (prose 1.5, shape 1.3, pace / drive / voice 1, tone 0.6), with each part's share of the style score.
- **The big-idea exception**: a mind-bending concept buys about one grade of harder style (`trade.idea` in `ReaderProfile`).
- **Subject, what it's about**: average rating by theme, kept apart from style on purpose; work and self-help below the line as not leisure.
- **Exploring next**: stretch topics sorted into Keen / Maybe / Not for me.
- Table view of everything, and "copy as text".

Open questions before building:
- **What is computed and what is entered.** In the artifact the chips, reasons and theme groups are hand-written. In the app, shelf stats and rating by theme come from the import; weights and Look for / Avoid need either fitting from ratings (section 3, path 1) or the reader's answers. A radar of default weights is the same for every reader, so it only means something once weights are fitted or edited.
- **Profile page vs settings screen.** Moving a chip or a weight changes style fit on the map, so the profile page may be the settings screen rather than a second place to edit the same thing.
- **Themes.** The artifact's theme groups are hand-made; the app should use the map's regions and themes so the two views share names.
- **Personal data.** Everything on the page is user-layer data (ratings, shelves), so it stays in localStorage and `data/user/`, never in `public/`.

### Stepping out of the bubble from an anchor (prototyped 2026-12-17)

Prototypes of the extended thesis, built on the "Explore from a book" model. All three use Facundo's shelf and the 153 prototype books (plus five added for the Author case); feel, setting, story type and subjects are Claude's estimates per book.

| | Prototype | Model | What we learned |
|---|---|---|---|
| A | Stay close or step out, https://claude.ai/artifact/HVjWPj8J2LhVhitWa2fvhb | Two tabs. Familiar: additive chips (Author, Feel, Setting, Story shape). Diverge: one stretch at a time, trails of up to 3 books | The chosen chip must be the thread through every book on a trail, and books 2 and 3 are compared with the first. Two modes split the idea in two. |
| B | How far from this book, https://claude.ai/artifact/Qrfju7jLx2MhXByJKsRkfK | One master slider replaces the tabs; chips switch off and grey out as you slide | Rejected: the chips changed behaviour along the slider (multi-select near, single-select far), which was inconsistent. |
| C | Vary one thing, https://claude.ai/artifact/3suu9tSsk8rkHAbAQ6aQ9b | Pick one dimension; the slider moves only that dimension; everything else is held close | Current direction. Details below. |

**Model of prototype C (Facundo's calls, 2026-12-17)**
- **Explore by** (label he chose over "Vary"): single-select chips Subject, Mood, Style, Story type, Setting. Author is no longer a dimension; "More by author" stays as its own row (section 3).
- **Slider** titled "<Dimension> variation", with stops per dimension and a count of books at each:
  - Subject: Same / Close / Related / Different / Far (same main subject, shared subject, same region, nearby on the map, elsewhere)
  - Mood: Same / Related / Different / Opposite (same tone, same mood family, contemplative step, gripping vs light)
  - Style: Same / Close / Mixed / Different / Opposite (how many of the five style parts match)
  - Story type: Same / Similar / Different
  - Setting: Same / Other era / Other place / Far
- **Feel split into Mood and Style.** Feel compared as a count of six parts let tone be outvoted: a light, funny book matched a dark one because pace and voice agreed (Hitler's Horses vs Dungeon Crawler Carl). Mood is now the main tone, in three families: gripping (tense, dark), light (funny, warm) and contemplative (reflective, full of wonder). Style is pace, drive, voice, structure and prose. Matches StoryGraph and Whichbook (mood as its own axis) and NoveList (tone separate from pace and style). The feel part "shape" is renamed **Structure**, and "Story shape" is renamed **Story type**.
- **Trails at every stop**: anchor, a bridge book one stop closer, then a book at this stop.
- **Map**: warm-to-cold colour (terracotta, ochre, pale blue, slate) on dots and slider; read books carry a small ink centre dot, the anchor is a ring with a dot. Region bubbles are neutral grey and fade when they hold no anchor or trail book. A solid **close** ring around the anchor is a fixed reference; a dashed **related** bubble grows with the slider up to the Related-level stop, then stays put, so further books sit visibly outside it. No trail lines: they made the map hard to read.
- **Tooltip carries the explanation** (the side panel no longer lists trail boxes): the stop for the varied dimension, then two columns, Same and Different, comma-separated, with the new value after a colon ("Setting: Mountains, 1945–1990"); the varied dimension in bold. Same is a muted ochre, Different is slate; orange read as an error.

**Open questions**
- **Touch has no hover.** With the trail boxes gone, phones lose the Same / Different explanation. Option: first tap shows the tooltip, second tap makes the book the anchor.
- **Style fit and the Mood / Style split.** Fit still weighs all six feel parts (tone at 0.6). Decide whether fit should use the five Style parts only, with Mood left to the explore control.
- **How it meets the rings.** Prototype C replaces "Explore by" chips plus Stretch from the 2D model below. The two rings (Similar, Related) map onto the close ring and the related bubble, but on the Subject dimension only.
- **Reader test.** Can a reader say why a far book is on the trail, and do they pick one from beyond the related bubble? This is the measure of the USP.

### (Superseded by "2D, not 3D") How the 2D decisions translate to the 3D terrain

Two channels, one job each: **position on the ground = what the book is about** (themes, distance, rings, links), **altitude = style fit** (how well it is told for you).

| 2D demo | 3D map |
|---|---|
| Region bubbles | Tinted areas and outlines draped on the terrain surface |
| White / red / grey dots | Glyphs on short pins standing on the ground at the book's own fit height, so the exact height reads even where the surface between neighbours is smoothed |
| Familiarity shading | Optional draped tint; can be dropped since rings cover exploration |
| Rings around a selected book | Circles draped on the terrain like contour lines, centred on the book; they follow the hills |
| Ring list grouped by theme | Same, sorted by altitude inside each group: "related and easy for you" first |
| Cross-region links | Arcs above the terrain, like flight paths |
| Slider | Unchanged, in the Book tab |

On select, the camera tilts to about 45° and orbits the book so rings and heights are both visible; a top-down toggle removes perspective ambiguity (a high, far book can look near).

## 4. Proposed changes to ARCHITECTURE.md

Ordered by impact. Say which to apply, or all of them.

1. **Presets and lenses first, dragging second.** The MovieLens result is the strongest warning for this plan: people liked ready-made broad picks more than adjusting a slider. Lead with one-tap lenses (My taste, Easy and new, Surprise me, Quick reads, Like this book, a mood). Keep draggable attractors and the XY pad as an "advanced" tray. They are still the signature interaction, just not the front door. *(Sections 4 and 5)*
2. **Reader profile instead of Facundo's rules.** Add `ReaderProfile` and the three onboarding paths; derive Style fit and novelty per reader; plain-word fit labels for everyone, letters as an option. Move `style-rules.md` to a preset. *(Sections 1, 3, 5; M5 grows)*
3. **Explain every adjacency.** Tooltip and panel say why a book is here and why it is near another: shared themes, similar pace, same author, readers of X. Links carry a label at close zoom. *(Section 5)*
4. **Lead with the description.** The Book panel opens with blurb, a "what it feels like" line and a sample link, then author and series navigation, then scores. *(Section 4)*
5. **Author and series as paths.** Precompute author and series chains; draw them as dotted trails on demand; author search flies to the author's territory. *(Sections 3, 5)*
6. **Semantic search.** Search covers titles and authors, plus free-text queries matched against a small embedding index, shown as a heat patch on the terrain. Needs an in-browser query embedder or a tiny API, which is a new open decision. *(Sections 2, 3)*
7. **Bridge books in grey.** Copy the Galaxy rule: a book's region colour shows only when more than 50% of it is in that region, otherwise it gets a neutral "between regions" style. *(Section 4)*
8. **Default camera mostly top-down.** All the successful book maps found are 2D. Start at a gentle 30° tilt with labels upright, with full 3D one gesture away, and offer a flat 2D mode on small phones and for reduced motion. This protects legibility, where 3D terrain hides books behind peaks. *(Sections 4, 5)*
9. **Friend overlay.** Load a second shelf (CSV or shared link) as an outline layer of their peaks, plus "books you both rated 4+". This is the one way to bring word of mouth, the top discovery channel, into the map. *(New, M7 or Ideas)*
10. **Second view: where books are set.** A world-map view by setting, with the same filters. Cheap once the pipeline extracts the setting. *(Ideas)*
11. **Add a product check before the big build.** New milestone between M4 and M5: 5 readers of different types (Facundo plus 4 others) each use the MVP for 20 minutes. Measure whether they can say why a book sits where it does, and whether they find one book they want to read. *(Section 6)*

12. **Explore = vary one thing from an anchor (added 2026-12-17).** Extend the Thesis with the bubble tension, and replace M2's "Explore by" chips and Stretch with prototype C: Explore by Subject, Mood, Style, Story type or Setting; a per-dimension distance slider; trails with a bridge book; Same / Different tooltip. Split Feel into Mood and Style in the data model. *(Thesis, Product model, M2, `books.bin` feel fields)*

Changes 1 to 4 and 8 cost little and change the feel most. 6 and 9 add scope; 9 also raises the privacy decision D1 again, because it means shared shelves.
