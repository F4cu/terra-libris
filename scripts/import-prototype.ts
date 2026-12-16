// M1: import the 153 "Explore from a book" prototype books into the app's data format.
// Reads data/user/prototype.txt (personal, gitignored) and writes two outputs:
//   public/data/books.bin + books.meta.json   book facts only (public, committed)
//   data/user/facundo.json                    status, ratings, letters (personal, gitignored)
// Run: npm run data:prototype
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  createColumns,
  encodeBooks,
  ERAS,
  FEEL_COUNT,
  FORMAT_VERSION,
  KINDS,
  NO_THEME,
  PLACES,
  STORY_SHAPES,
  THEME_SLOTS,
  type BooksMeta,
  type EnumValue,
} from '../src/data/schema.ts'
import type { Rating, StyleLetter, UserImport } from '../src/data/userLayer.ts'

const ROOT = join(import.meta.dirname, '..')
const SOURCE = join(ROOT, 'data/user/prototype.txt')

/* ---------- prototype vocabulary → schema ---------- */

// Regions and their themes, in prototype order (the layout depends on this order).
const REGIONS = [
  { key: 'mind-cosmos', label: 'Mind & cosmos', hue: 'slate', themes: 'time minds brain space strange' },
  { key: 'science-machines', label: 'Science & machines', hue: 'sage', themes: 'tech med detect' },
  { key: 'inner-life', label: 'Inner life & culture', hue: 'plum', themes: 'meaning family music fun' },
  { key: 'history-crime', label: 'History & crime', hue: 'ochre', themes: 'hidden crime berlin war' },
  { key: 'adventure', label: 'Adventure & survival', hue: 'terracotta', themes: 'capt wild sea dis sport' },
]

const THEME_LABELS: Record<string, string> = {
  time: 'Time & perception', minds: 'Other minds', brain: 'The brain', space: 'Space', strange: 'Strange realities',
  tech: 'Machines & tech', med: 'Medicine', detect: 'Science detective',
  meaning: 'Meaning', family: 'Family', music: 'Music', fun: 'Funny',
  hidden: 'Hidden histories', crime: 'Crime', berlin: 'Berlin', war: 'WWII & Cold War',
  capt: 'Captivity', wild: 'Survival', sea: 'Lost at sea', dis: 'Disasters', sport: 'Sport',
}

const KIND_CODES: Record<string, string> = { f: 'factual', s: 'sci-fi', n: 'novel' }

// One letter per feel part, in FEEL_PARTS order; value index = position + 1 (0 is unknown).
const FEEL_CODES = ['FSL', 'PCIWL', '13MRE', 'LBCA', 'TDFHRW', 'DRX']

const PLACE_CODES: Record<string, string> = {
  middleeast: 'middle-east', latam: 'latin-america', otherworld: 'invented', world: 'worldwide',
}
const ERA_CODES: Record<string, string> = {
  anc: 'ancient', '18c': '1700s', '19c': '1800s', ww: '1900-1945', cw: '1945-1990', now: '1990-now', fut: 'future', all: 'all', '-': 'timeless',
}
const SHAPE_CODES: Record<string, string> = {
  contact: 'first-contact', risefall: 'rise-and-fall', coming: 'coming-of-age', conflict: 'war-campaign',
}

function indexOfKey(list: readonly EnumValue[], key: string, what: string): number {
  const i = list.findIndex((v) => v.key === key)
  if (i < 0) throw new Error(`unknown ${what}: ${key}`)
  return i
}

/* ---------- parse ---------- */

interface ProtoBook {
  id: string
  title: string
  author: string
  themes: string[]
  kind: string
  status: string
  letter?: string
  closest: string[]
  feel?: string
  place?: string
  era?: string
  shape?: string
}

function parse(text: string): ProtoBook[] {
  let section = ''
  const books: ProtoBook[] = []
  const byId = new Map<string, ProtoBook>()
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    if (line === '[books]' || line === '[feel]') {
      section = line
      continue
    }
    if (section === '[books]') {
      const [id, title, author, themes, kind, status, letter, closest] = line.split('|')
      if (!id || !title || !author || !themes || !kind || status === undefined) throw new Error(`bad book line: ${line}`)
      const b: ProtoBook = { id, title, author, themes: themes.split(' '), kind, status, letter: letter || undefined, closest: closest ? closest.split(' ') : [] }
      if (byId.has(id)) throw new Error(`duplicate id ${id}`)
      books.push(b)
      byId.set(id, b)
    } else if (section === '[feel]') {
      const [id, feel, place, era, shape] = line.split(' ')
      const b = byId.get(id ?? '')
      if (!b) throw new Error(`feel row for unknown book: ${line}`)
      Object.assign(b, { feel, place, era, shape })
    }
  }
  const missing = books.filter((b) => !b.feel)
  if (missing.length) throw new Error(`no feel row for: ${missing.map((b) => b.id).join(', ')}`)
  return books
}

/* ---------- layout (identical to the prototype) ---------- */

const THEME_WEIGHTS = [[1], [0.65, 0.35], [0.5, 0.3, 0.2]]

function layout(books: ProtoBook[]): { x: number; y: number }[] {
  const anchor: Record<string, { x: number; y: number }> = {}
  REGIONS.forEach((r, i) => {
    const a = (i / REGIONS.length) * 2 * Math.PI - Math.PI / 2
    const cx = 0.5 + Math.cos(a) * 0.3
    const cy = 0.5 + Math.sin(a) * 0.3
    const ts = r.themes.split(' ')
    ts.forEach((t, j) => {
      const b = (j / ts.length) * 2 * Math.PI + a
      anchor[t] = { x: cx + Math.cos(b) * 0.1, y: cy + Math.sin(b) * 0.1 }
    })
  })
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const pos = books.map((b) => {
    const w = THEME_WEIGHTS[b.themes.length - 1]!
    const x = b.themes.reduce((s, t, k) => s + anchor[t]!.x * w[k]!, 0) + (rnd() - 0.5) * 0.07
    const y = b.themes.reduce((s, t, k) => s + anchor[t]!.y * w[k]!, 0) + (rnd() - 0.5) * 0.07
    return { x, y }
  })
  for (let k = 0; k < 60; k++) {
    for (const a of pos) {
      for (const b of pos) {
        if (a === b) continue
        const dx = a.x - b.x
        const dy = a.y - b.y
        const d = Math.hypot(dx, dy) || 1e-3
        if (d < 0.026) {
          const m = (0.026 - d) / 2 / d
          a.x += dx * m
          a.y += dy * m
        }
      }
    }
  }
  return pos
}

/* ---------- build ---------- */

const books = parse(readFileSync(SOURCE, 'utf8'))
const n = books.length

const themeKeys = REGIONS.flatMap((r) => r.themes.split(' '))
const themeIndex = new Map(themeKeys.map((t, i) => [t, i]))
const regionOfTheme = new Map(REGIONS.flatMap((r, ri) => r.themes.split(' ').map((t) => [t, ri] as const)))
const authors: string[] = []
const authorIndex = new Map<string, number>()

const cols = createColumns(n)
const pos = layout(books)

books.forEach((b, i) => {
  cols.x[i] = pos[i]!.x
  cols.y[i] = pos[i]!.y
  cols.kind[i] = indexOfKey(KINDS, KIND_CODES[b.kind] ?? b.kind, 'kind')

  if (b.feel!.length !== FEEL_COUNT) throw new Error(`${b.id}: feel code ${b.feel} is not ${FEEL_COUNT} letters`)
  for (let p = 0; p < FEEL_COUNT; p++) {
    const v = FEEL_CODES[p]!.indexOf(b.feel![p]!)
    if (v < 0) throw new Error(`${b.id}: unknown feel letter ${b.feel![p]} for part ${p}`)
    cols.feel[i * FEEL_COUNT + p] = v + 1
  }
  cols.place[i] = indexOfKey(PLACES, PLACE_CODES[b.place!] ?? b.place!, 'place')
  cols.era[i] = indexOfKey(ERAS, ERA_CODES[b.era!] ?? b.era!, 'era')
  cols.storyShape[i] = indexOfKey(STORY_SHAPES, SHAPE_CODES[b.shape!] ?? b.shape!, 'story shape')

  if (b.themes.length > THEME_SLOTS) throw new Error(`${b.id}: more than ${THEME_SLOTS} themes`)
  const w = THEME_WEIGHTS[b.themes.length - 1]!
  for (let s = 0; s < THEME_SLOTS; s++) {
    const t = b.themes[s]
    const ti = t === undefined ? undefined : themeIndex.get(t)
    if (t !== undefined && ti === undefined) throw new Error(`${b.id}: unknown theme ${t}`)
    cols.themeIds[i * THEME_SLOTS + s] = ti ?? NO_THEME
    cols.themeW[i * THEME_SLOTS + s] = t === undefined ? 0 : Math.round(w[s]! * 255)
  }
  cols.region[i] = regionOfTheme.get(b.themes[0]!)!

  if (!authorIndex.has(b.author)) {
    authorIndex.set(b.author, authors.length)
    authors.push(b.author)
  }
  cols.author[i] = authorIndex.get(b.author)!
  // series, rating, ratingsLog, year, pages, priority, coverId: not in the prototype, left at 0 (unknown).
})

const meta: BooksMeta = {
  version: FORMAT_VERSION,
  count: n,
  keys: books.map((b) => b.id),
  titles: books.map((b) => b.title),
  authors,
  themes: themeKeys.map((t) => ({ key: t, label: THEME_LABELS[t]!, region: regionOfTheme.get(t)! })),
  regions: REGIONS.map(({ key, label, hue }) => ({ key, label, hue })),
}

/* ---------- personal layer ---------- */

const user: UserImport = { version: 1, source: 'Explore from a book prototype', shelf: {}, letters: {}, handClosest: {} }
for (const b of books) {
  if (/^\d$/.test(b.status)) {
    const r = Number(b.status)
    user.shelf[b.id] = r > 0 ? { status: 'read', rating: r as Rating } : { status: 'read' }
  } else if (b.status === 'W') {
    user.shelf[b.id] = { status: 'to-read' }
  } else if (b.status !== 'S') {
    throw new Error(`${b.id}: unknown status ${b.status}`)
  }
  if (b.letter) {
    if (!/^[ABCD]$/.test(b.letter)) throw new Error(`${b.id}: unknown letter ${b.letter}`)
    user.letters![b.id] = b.letter as StyleLetter
  }
  if (b.closest.length) {
    const bad = b.closest.filter((c) => !meta.keys.includes(c))
    if (bad.length) throw new Error(`${b.id}: closest read not in catalogue: ${bad.join(', ')}`)
    user.handClosest![b.id] = b.closest
  }
}

/* ---------- write ---------- */

mkdirSync(join(ROOT, 'public/data'), { recursive: true })
const bin = encodeBooks(cols, n)
writeFileSync(join(ROOT, 'public/data/books.bin'), new Uint8Array(bin))
writeFileSync(join(ROOT, 'public/data/books.meta.json'), JSON.stringify(meta) + '\n')
writeFileSync(join(ROOT, 'data/user/facundo.json'), JSON.stringify(user, null, 2) + '\n')

const count = (s: string) => Object.values(user.shelf).filter((e) => e.status === s).length
console.log(
  `${n} books, ${authors.length} authors, ${themeKeys.length} themes, ${REGIONS.length} regions\n` +
    `public/data/books.bin ${bin.byteLength} bytes, books.meta.json ${JSON.stringify(meta).length} bytes\n` +
    `data/user/facundo.json: ${count('read')} read, ${count('to-read')} want to read, ` +
    `${Object.keys(user.letters!).length} letters, ${Object.keys(user.handClosest!).length} hand closest`,
)
