// Build the model's Catalog view from decoded books.bin columns and the meta file.
import type { BookColumns, BooksMeta } from '../data/schema.ts'
import type { Catalog } from './explore.ts'

export function toCatalog(count: number, cols: BookColumns, meta: BooksMeta): Catalog {
  return {
    count,
    x: cols.x,
    y: cols.y,
    feel: cols.feel,
    place: cols.place,
    era: cols.era,
    storyShape: cols.storyShape,
    region: cols.region,
    themeIds: cols.themeIds,
    author: cols.author,
    seriesNo: cols.seriesNo,
    year: cols.year,
    titles: meta.titles,
    themeLabels: meta.themes.map((t) => t.label),
    regionLabels: meta.regions.map((r) => r.label),
  }
}
