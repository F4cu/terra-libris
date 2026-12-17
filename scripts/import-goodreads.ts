// Turn a Goodreads library export into a Terra Libris reading file the app can import.
// Reads data/user/goodreads_library_export.csv (personal, gitignored), matches each row to a
// catalogue book in public/data/books.meta.json, and writes data/user/goodreads.json.
// Books that are not on the map are listed in the report and left out of the file.
// Run: npm run data:goodreads [-- path/to/export.csv]
import { readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { decodeBooks, type BooksMeta } from '../src/data/schema.ts'
import type { Rating, ShelfEntry, ShelfStatus, UserImport } from '../src/data/userLayer.ts'

const ROOT = join(import.meta.dirname, '..')
const SOURCE = process.argv[2] ?? join(ROOT, 'data/user/goodreads_library_export.csv')
const META = join(ROOT, 'public/data/books.meta.json')
const BIN = join(ROOT, 'public/data/books.bin')
const OUT = join(ROOT, 'data/user/goodreads.json')

/* ---------- CSV (quoted fields may hold commas, quotes and newlines) ---------- */

function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"'
        i++
      } else if (c === '"') quoted = false
      else field += c
    } else if (c === '"') quoted = true
    else if (c === ',') {
      row.push(field)
      field = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else field += c
  }
  if (field || row.length) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter((r) => r.some((f) => f.trim()))
}

/* ---------- matching ---------- */

const norm = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ') // series and edition notes: "(The African Trilogy, #1)"
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/^(the|a|an) /, '')

/** Title before any subtitle ("How to Be Perfect: The Correct Answer..." → "how to be perfect"). */
const mainTitle = (s: string) => norm(s.split(/[:;]/)[0]!)

const surname = (name: string) =>
  norm(name)
    .split(' ')
    .filter((w) => w && !/^(jr|sr|ii|iii)$/.test(w))
    .at(-1) ?? ''

function titleMatches(catTitle: string, grTitle: string): boolean {
  const c = norm(catTitle)
  const g = norm(grTitle)
  if (!c) return false
  // exact, same main title, or Goodreads adds trailing noise ("Goodbye To Berlin by ... (1998-12-23)")
  return c === g || mainTitle(catTitle) === mainTitle(grTitle) || g.startsWith(`${c} `)
}

const STATUS: Record<string, ShelfStatus> = { read: 'read', 'currently-reading': 'reading', 'to-read': 'to-read' }
const RANK: Record<ShelfStatus, number> = { read: 3, reading: 2, 'to-read': 1 }

/* ---------- run ---------- */

const meta = JSON.parse(readFileSync(META, 'utf8')) as BooksMeta
const bin = readFileSync(BIN)
const { cols } = decodeBooks(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength))
// meta.authors is a deduplicated list; each book points into it through the author column
const authorOf = (i: number) => meta.authors[cols.author[i]!]!
const [header, ...body] = parseCsv(readFileSync(SOURCE, 'utf8'))
const col = (name: string) => {
  const i = header!.indexOf(name)
  if (i < 0) throw new Error(`${basename(SOURCE)} has no "${name}" column. Is it a Goodreads library export?`)
  return i
}
const C = {
  title: col('Title'),
  author: col('Author'),
  extra: col('Additional Authors'),
  rating: col('My Rating'),
  shelf: col('Exclusive Shelf'),
}

const shelf: Record<string, ShelfEntry> = {}
const matched: string[] = []
const notOnMap: string[] = []
const authorDiffers: string[] = []
const skippedShelf: string[] = []

for (const row of body) {
  const title = row[C.title] ?? ''
  const author = (row[C.author] ?? '').replace(/\s+/g, ' ').trim()
  const shelfName = row[C.shelf] ?? ''
  const label = `${title} (${author})`
  const status = STATUS[shelfName]
  if (!status) {
    skippedShelf.push(`${label} [${shelfName}]`)
    continue
  }
  const names = [author, ...(row[C.extra] ?? '').split(',')].map(surname).filter(Boolean)
  const byTitle = meta.keys.flatMap((_, i) => (titleMatches(meta.titles[i]!, title) ? [i] : []))
  const byAuthor = byTitle.filter((i) => names.some((n) => norm(authorOf(i)).split(' ').includes(n)))
  if (byAuthor.length !== 1) {
    if (byTitle.length) authorDiffers.push(`${label} ~ ${byTitle.map((i) => `${meta.titles[i]} (${authorOf(i)})`).join(', ')}`)
    else notOnMap.push(label)
    continue
  }
  const key = meta.keys[byAuthor[0]!]!
  const stars = Math.round(Number.parseFloat(row[C.rating] ?? '0'))
  const entry: ShelfEntry = stars >= 1 && stars <= 5 ? { status, rating: stars as Rating } : { status }
  const prev = shelf[key]
  // two editions of one book: keep the furthest-along status
  if (!prev || RANK[entry.status] > RANK[prev.status]) shelf[key] = entry
  matched.push(`${label} → ${key} [${status}${entry.rating ? `, ${entry.rating}★` : ''}]`)
}

const out: UserImport = { version: 1, source: basename(SOURCE), shelf }
writeFileSync(OUT, `${JSON.stringify(out, null, 2)}\n`)

const counts = Object.values(shelf).reduce<Record<string, number>>((a, e) => ((a[e.status] = (a[e.status] ?? 0) + 1), a), {})
const section = (heading: string, lines: string[]) => {
  if (!lines.length) return
  console.log(`\n${heading} (${lines.length})`)
  for (const l of lines.sort()) console.log(`  ${l}`)
}
console.log(`${body.length} Goodreads rows. ${Object.keys(shelf).length} books on the map: ${JSON.stringify(counts)}.`)
section('On the map', matched)
section('Title found but the author differs (not imported, check by hand)', authorDiffers)
section('Other shelves (not imported)', skippedShelf)
section('Not on the map yet', notOnMap)
console.log(`\nWrote ${OUT}`)
