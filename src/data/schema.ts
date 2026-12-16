// Book data schema: fixed enums and the columnar layout of public/data/books.bin.
// Source of truth together with docs/ARCHITECTURE.md section 4: change both together.
// Runs in the browser, in workers and in Node scripts, so it imports nothing.

/* ---------- Enums (index 0 = unknown wherever a book may lack the tag) ---------- */

export interface EnumValue {
  key: string
  label: string
}

export const KINDS = [
  { key: 'factual', label: 'Factual' },
  { key: 'sci-fi', label: 'Sci-fi' },
  { key: 'novel', label: 'Novel' },
] as const satisfies readonly EnumValue[]

const unknown = { key: 'unknown', label: 'Unknown' } as const

/** The six feel parts, in books.bin order. */
export const FEEL_PARTS = [
  {
    key: 'pace',
    label: 'Pace',
    values: [unknown, { key: 'page-turner', label: 'page-turner' }, { key: 'steady', label: 'steady' }, { key: 'slow-burn', label: 'slow burn' }],
  },
  {
    key: 'drive',
    label: 'Drive',
    values: [
      unknown,
      { key: 'plot', label: 'plot-driven' },
      { key: 'character', label: 'character-driven' },
      { key: 'idea', label: 'idea-driven' },
      { key: 'place', label: 'place-driven' },
      { key: 'language', label: 'language-driven' },
    ],
  },
  {
    key: 'voice',
    label: 'Voice',
    values: [
      unknown,
      { key: 'first-person', label: 'first-person' },
      { key: 'close-narrator', label: 'one close narrator' },
      { key: 'several', label: 'several viewpoints' },
      { key: 'reporter', label: "reporter's reconstruction" },
      { key: 'explainer', label: 'explainer' },
    ],
  },
  {
    key: 'shape',
    label: 'Shape',
    values: [
      unknown,
      { key: 'through-line', label: 'one through-line' },
      { key: 'braided', label: 'braided threads' },
      { key: 'episodes', label: 'episodes' },
      { key: 'argument', label: 'built on an argument' },
    ],
  },
  {
    key: 'tone',
    label: 'Tone',
    values: [
      unknown,
      { key: 'tense', label: 'tense' },
      { key: 'dark', label: 'dark' },
      { key: 'funny', label: 'funny' },
      { key: 'warm', label: 'warm' },
      { key: 'reflective', label: 'reflective' },
      { key: 'wonder', label: 'full of wonder' },
    ],
  },
  {
    key: 'prose',
    label: 'Prose',
    values: [unknown, { key: 'direct', label: 'direct prose' }, { key: 'rich', label: 'rich prose' }, { key: 'dense', label: 'dense prose' }],
  },
] as const satisfies readonly { key: string; label: string; values: readonly EnumValue[] }[]

export const FEEL_COUNT = FEEL_PARTS.length // 6

/** Places. `group` makes neighbours: places in the same group match at half strength. */
export const PLACES = [
  unknown,
  { key: 'polar', label: 'Polar', group: 'wild' },
  { key: 'sea', label: 'At sea' },
  { key: 'mountain', label: 'Mountains', group: 'wild' },
  { key: 'jungle', label: 'Jungle', group: 'wild' },
  { key: 'wild', label: 'The wild', group: 'wild' },
  { key: 'space', label: 'Space' },
  { key: 'usa', label: 'USA' },
  { key: 'uk', label: 'Britain & Ireland', group: 'europe' },
  { key: 'europe', label: 'Europe', group: 'europe' },
  { key: 'germany', label: 'Germany', group: 'europe' },
  { key: 'ussr', label: 'Soviet Union', group: 'europe' },
  { key: 'asia', label: 'Asia', group: 'asia' },
  { key: 'korea', label: 'Korea', group: 'asia' },
  { key: 'china', label: 'China', group: 'asia' },
  { key: 'africa', label: 'Africa' },
  { key: 'middle-east', label: 'Middle East' },
  { key: 'latin-america', label: 'Latin America' },
  { key: 'invented', label: 'Invented world' },
  { key: 'nowhere', label: 'No setting' },
  { key: 'worldwide', label: 'Worldwide' },
] as const satisfies readonly (EnumValue & { group?: string })[]

/** Eras. `step` orders the real eras so neighbours are one step apart; `all` and `timeless` have none. */
export const ERAS = [
  unknown,
  { key: 'ancient', label: 'ancient', step: 0 },
  { key: '1700s', label: '1700s', step: 1 },
  { key: '1800s', label: '1800s', step: 2 },
  { key: '1900-1945', label: '1900 to 1945', step: 3 },
  { key: '1945-1990', label: '1945 to 1990', step: 4 },
  { key: '1990-now', label: '1990 to now', step: 5 },
  { key: 'future', label: 'future', step: 6 },
  { key: 'all', label: 'all eras' },
  { key: 'timeless', label: 'timeless' },
] as const satisfies readonly (EnumValue & { step?: number })[]

export const STORY_SHAPES = [
  unknown,
  { key: 'survival', label: 'survival against the odds' },
  { key: 'escape', label: 'escape' },
  { key: 'journey', label: 'journey or expedition' },
  { key: 'investigation', label: 'investigation' },
  { key: 'first-contact', label: 'first contact' },
  { key: 'witness', label: 'witness to a regime or atrocity' },
  { key: 'rise-and-fall', label: 'rise and fall' },
  { key: 'coming-of-age', label: 'coming of age' },
  { key: 'transformation', label: 'transformation' },
  { key: 'con', label: 'fraud or con' },
  { key: 'invention', label: 'race to invent or discover' },
  { key: 'ideas', label: 'guided tour of ideas' },
  { key: 'disaster', label: 'disaster countdown' },
  { key: 'war-campaign', label: 'war campaign' },
  { key: 'spy', label: 'spy story' },
] as const satisfies readonly EnumValue[]

/** themeIds slot with no theme. */
export const NO_THEME = 255
export const THEME_SLOTS = 4

/* ---------- books.bin layout ---------- */

type ColType = 'f32' | 'u8' | 'u16' | 'i16' | 'u32'

interface ArrayFor {
  f32: Float32Array
  u8: Uint8Array
  u16: Uint16Array
  i16: Int16Array
  u32: Uint32Array
}

const CTOR = { f32: Float32Array, u8: Uint8Array, u16: Uint16Array, i16: Int16Array, u32: Uint32Array } as const

/**
 * Column order in the file. `width` > 1 means `width` values per book, stored book by book
 * (feel[i * 6 + part]). Never reorder or remove a column without bumping FORMAT_VERSION.
 */
export const COLUMNS = [
  { name: 'x', type: 'f32', width: 1 }, // map position, map units (same scale on both axes)
  { name: 'y', type: 'f32', width: 1 },
  { name: 'kind', type: 'u8', width: 1 }, // KINDS
  { name: 'feel', type: 'u8', width: FEEL_COUNT }, // FEEL_PARTS[part].values
  { name: 'place', type: 'u8', width: 1 }, // PLACES
  { name: 'era', type: 'u8', width: 1 }, // ERAS
  { name: 'storyShape', type: 'u8', width: 1 }, // STORY_SHAPES
  { name: 'region', type: 'u8', width: 1 }, // meta.regions
  { name: 'themeIds', type: 'u8', width: THEME_SLOTS }, // meta.themes, NO_THEME for empty slots
  { name: 'themeW', type: 'u8', width: THEME_SLOTS }, // weight x 255
  { name: 'author', type: 'u32', width: 1 }, // meta.authors
  { name: 'series', type: 'u32', width: 1 }, // 0 = none
  { name: 'seriesNo', type: 'u8', width: 1 }, // 0 = unknown
  { name: 'rating', type: 'u16', width: 1 }, // average rating x 100, 0 = unknown
  { name: 'ratingsLog', type: 'u8', width: 1 }, // log-scaled ratings count
  { name: 'year', type: 'i16', width: 1 }, // 0 = unknown, negative = BCE
  { name: 'pages', type: 'u16', width: 1 }, // 0 = unknown
  { name: 'priority', type: 'u16', width: 1 }, // zoom and label rank, higher first
  { name: 'coverId', type: 'u32', width: 1 }, // Open Library cover id, 0 = none
] as const satisfies readonly { name: string; type: ColType; width: number }[]

type Column = (typeof COLUMNS)[number]
export type ColumnName = Column['name']

/** Decoded columns: one typed array per column, viewing the file buffer (no copy). */
export type BookColumns = { [C in Column as C['name']]: ArrayFor[C['type']] }

export const FORMAT_MAGIC = 'TLB1'
export const FORMAT_VERSION = 1
const HEADER_BYTES = 16 // magic(4) version(u16) columns(u16) count(u32) reserved(u32)

const align4 = (n: number) => (n + 3) & ~3

function columnBytes(col: Column, count: number): number {
  return count * col.width * CTOR[col.type].BYTES_PER_ELEMENT
}

/** Empty, zero-filled columns for `count` books. */
export function createColumns(count: number): BookColumns {
  const out: Record<string, ArrayLike<number>> = {}
  for (const col of COLUMNS) out[col.name] = new CTOR[col.type](count * col.width)
  return out as BookColumns
}

function assertLittleEndian() {
  if (new Uint8Array(new Uint16Array([1]).buffer)[0] !== 1) {
    throw new Error('books.bin is little-endian; this platform is not')
  }
}

export function encodeBooks(cols: BookColumns, count: number): ArrayBuffer {
  assertLittleEndian()
  let size = HEADER_BYTES
  for (const col of COLUMNS) size = align4(size) + columnBytes(col, count)
  const buf = new ArrayBuffer(align4(size))
  const view = new DataView(buf)
  for (let i = 0; i < 4; i++) view.setUint8(i, FORMAT_MAGIC.charCodeAt(i))
  view.setUint16(4, FORMAT_VERSION, true)
  view.setUint16(6, COLUMNS.length, true)
  view.setUint32(8, count, true)

  let offset = HEADER_BYTES
  for (const col of COLUMNS) {
    offset = align4(offset)
    const src = cols[col.name]
    if (src.length !== count * col.width) {
      throw new Error(`column ${col.name}: expected ${count * col.width} values, got ${src.length}`)
    }
    new CTOR[col.type](buf, offset, count * col.width).set(src)
    offset += columnBytes(col, count)
  }
  return buf
}

export function decodeBooks(buf: ArrayBuffer): { count: number; cols: BookColumns } {
  assertLittleEndian()
  const view = new DataView(buf)
  const magic = String.fromCharCode(...new Uint8Array(buf, 0, 4))
  if (magic !== FORMAT_MAGIC) throw new Error(`not a books.bin file (magic ${JSON.stringify(magic)})`)
  const version = view.getUint16(4, true)
  if (version !== FORMAT_VERSION) throw new Error(`books.bin version ${version}, app expects ${FORMAT_VERSION}`)
  const ncols = view.getUint16(6, true)
  if (ncols !== COLUMNS.length) throw new Error(`books.bin has ${ncols} columns, app expects ${COLUMNS.length}`)
  const count = view.getUint32(8, true)

  const out: Record<string, ArrayLike<number>> = {}
  let offset = HEADER_BYTES
  for (const col of COLUMNS) {
    offset = align4(offset)
    const end = offset + columnBytes(col, count)
    if (end > buf.byteLength) throw new Error(`books.bin is truncated at column ${col.name}`)
    out[col.name] = new CTOR[col.type](buf, offset, count * col.width)
    offset = end
  }
  return { count, cols: out as BookColumns }
}

/* ---------- books.meta.json ---------- */

export interface ThemeMeta extends EnumValue {
  region: number // index into regions
}

export interface RegionMeta extends EnumValue {
  /** Token name in tokens.css (`--<hue>`), so canvas code reads the colour from the tokens. */
  hue: string
}

export interface BooksMeta {
  version: typeof FORMAT_VERSION
  count: number
  /** Stable book key (prototype slug for now; Open Library work id from M5). Also the user-layer key. */
  keys: string[]
  titles: string[]
  authors: string[]
  themes: ThemeMeta[]
  regions: RegionMeta[]
}
