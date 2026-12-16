// Fetch and decode the public book data. Details (blurbs) are fetched on click from M2 on.
import {
  decodeBooks,
  ERAS,
  FEEL_PARTS,
  KINDS,
  NO_THEME,
  PLACES,
  STORY_SHAPES,
  THEME_SLOTS,
  type BookColumns,
  type BooksMeta,
} from './schema.ts'

export interface BookData {
  count: number
  cols: BookColumns
  meta: BooksMeta
}

export async function loadBooks(base = import.meta.env.BASE_URL): Promise<BookData> {
  const [bin, meta] = await Promise.all([
    fetch(`${base}data/books.bin`).then((r) => {
      if (!r.ok) throw new Error(`books.bin: HTTP ${r.status}`)
      return r.arrayBuffer()
    }),
    fetch(`${base}data/books.meta.json`).then((r) => {
      if (!r.ok) throw new Error(`books.meta.json: HTTP ${r.status}`)
      return r.json() as Promise<BooksMeta>
    }),
  ])
  const { count, cols } = decodeBooks(bin)
  if (meta.count !== count) throw new Error(`books.bin has ${count} books, meta has ${meta.count}`)
  return { count, cols, meta }
}

/** One book as a readable object, for logging and the sidebar. Not for hot loops: use the columns. */
export function describeBook(data: BookData, i: number) {
  const { cols, meta } = data
  const themes: { theme: string; weight: number }[] = []
  for (let s = 0; s < THEME_SLOTS; s++) {
    const id = cols.themeIds[i * THEME_SLOTS + s]!
    if (id !== NO_THEME) themes.push({ theme: meta.themes[id]!.label, weight: cols.themeW[i * THEME_SLOTS + s]! / 255 })
  }
  return {
    key: meta.keys[i],
    title: meta.titles[i],
    author: meta.authors[cols.author[i]!],
    kind: KINDS[cols.kind[i]!]?.label,
    region: meta.regions[cols.region[i]!]?.label,
    themes,
    feel: Object.fromEntries(FEEL_PARTS.map((p, j) => [p.key, p.values[cols.feel[i * FEEL_PARTS.length + j]!]?.label])),
    place: PLACES[cols.place[i]!]?.label,
    era: ERAS[cols.era[i]!]?.label,
    storyShape: STORY_SHAPES[cols.storyShape[i]!]?.label,
    x: cols.x[i],
    y: cols.y[i],
  }
}
