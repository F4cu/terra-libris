// Relationships from a selected book: rank-based rings, closest read and the Explore by chips.
// Rules: docs/ARCHITECTURE.md section 1 ("Relationship definitions"). Pure, no DOM.
import { ERAS, FEEL_COUNT, FEEL_PARTS, NO_THEME, PLACES, STORY_SHAPES, THEME_SLOTS } from '../data/schema.ts'
import { feelShared, type FitResult } from './fit.ts'

/** The columns the model reads (a subset of BookColumns, so tests can build small catalogues). */
export interface Catalog {
  count: number
  x: ArrayLike<number>
  y: ArrayLike<number>
  feel: ArrayLike<number>
  place: ArrayLike<number>
  era: ArrayLike<number>
  storyShape: ArrayLike<number>
  region: ArrayLike<number>
  themeIds: ArrayLike<number>
  author: ArrayLike<number>
  seriesNo: ArrayLike<number>
  year: ArrayLike<number>
  titles: readonly string[]
  themeLabels: readonly string[]
  regionLabels: readonly string[]
}

export const RING_SIZES = { similar: 12, related: 36 } as const
export const LINE_LIMIT = 20

const dist2 = (c: Catalog, a: number, b: number) => (c.x[a]! - c.x[b]!) ** 2 + (c.y[a]! - c.y[b]!) ** 2

/* ---------- Rings ---------- */

export interface Rings {
  /** Nearest books first. */
  similar: number[]
  related: number[]
  /** Ring radii in map units: the distance to the last member of each ring. */
  r1: number
  r2: number
  /** 1 = Similar, 2 = Related, 0 = neither, per book. */
  ringOf: Uint8Array
}

/** Membership by rank, not radius: the nearest k1 books, then the next k2 (all books, whatever the filter). */
export function rings(c: Catalog, sel: number, k1: number = RING_SIZES.similar, k2: number = RING_SIZES.related): Rings {
  const others: number[] = []
  for (let i = 0; i < c.count; i++) if (i !== sel) others.push(i)
  const d = new Float64Array(c.count)
  for (const i of others) d[i] = dist2(c, sel, i)
  others.sort((a, b) => d[a]! - d[b]! || a - b)
  const similar = others.slice(0, k1)
  const related = others.slice(k1, k1 + k2)
  const ringOf = new Uint8Array(c.count)
  for (const i of similar) ringOf[i] = 1
  for (const i of related) ringOf[i] = 2
  const r = (list: number[]) => (list.length ? Math.sqrt(d[list[list.length - 1]!]!) : 0)
  return { similar, related, r1: r(similar), r2: Math.max(r(related), r(similar)), ringOf }
}

/** Themes two books share, as labels ("Lost at sea, Survival"). */
export function sharedThemes(c: Catalog, a: number, b: number): string[] {
  const out: string[] = []
  for (let s = 0; s < THEME_SLOTS; s++) {
    const t = c.themeIds[a * THEME_SLOTS + s]!
    if (t === NO_THEME) continue
    for (let u = 0; u < THEME_SLOTS; u++) {
      if (c.themeIds[b * THEME_SLOTS + u] === t) {
        out.push(c.themeLabels[t] ?? '')
        break
      }
    }
  }
  return out
}

/* ---------- Closest read ---------- */

/** For every book, the nearest read book on the map other than itself; -1 when nothing is read. */
export function closestRead(c: Catalog, isRead: ArrayLike<number>): Int32Array {
  const read: number[] = []
  for (let i = 0; i < c.count; i++) if (isRead[i]) read.push(i)
  const out = new Int32Array(c.count).fill(-1)
  for (let i = 0; i < c.count; i++) {
    let best = Infinity
    for (const r of read) {
      if (r === i) continue
      const d = dist2(c, i, r)
      if (d < best) {
        best = d
        out[i] = r
      }
    }
  }
  return out
}

/* ---------- Explore by ---------- */

export const CHIPS = [
  { id: 'author', label: 'Author', heading: 'Same author' },
  { id: 'feel', label: 'Feel', heading: 'Same feel' },
  { id: 'setting', label: 'Setting', heading: 'Same setting' },
  { id: 'shape', label: 'Story shape', heading: 'Same story shape' },
  { id: 'stretch', label: 'Stretch', heading: 'Same subject, told differently' },
] as const
export type ChipId = (typeof CHIPS)[number]['id']

export interface Match {
  i: number
  /** Why the book is on the list, in plain words. */
  why: string
}

export interface ExploreResult {
  matches: Match[]
  /** Set when the chip cannot apply to this book; the chip is disabled with this sentence. */
  disabled?: string
}

export interface ExploreContext {
  c: Catalog
  isRead: ArrayLike<number>
  fit: FitResult | null
  rings: Rings
  /** Which feel parts "Feel" matches on (settings screen in M3; all six for now). */
  feelParts: readonly boolean[]
}

const ALL_PARTS: readonly boolean[] = Array(FEEL_COUNT).fill(true)
const fitOf = (ctx: ExploreContext, i: number) => (ctx.fit ? ctx.fit.score[i]! : 0)
const otherRegion = (c: Catalog, a: number, b: number) => (c.region[a] !== c.region[b] ? 1 : 0)
const feelValue = (c: Catalog, i: number, p: number) => FEEL_PARTS[p]!.values[c.feel[i * FEEL_COUNT + p]!]?.label ?? 'unknown'

/** Places with no meaningful "same place". */
const NO_PLACE = new Set(['unknown', 'nowhere', 'worldwide'])

function placeScore(a: number, b: number): number {
  if (a === 0 || b === 0) return 0
  if (a === b) return 1
  const ga = (PLACES[a] as { group?: string }).group
  return ga && ga === (PLACES[b] as { group?: string }).group ? 0.5 : 0
}

function eraScore(a: number, b: number): number {
  const sa = (ERAS[a] as { step?: number } | undefined)?.step
  const sb = (ERAS[b] as { step?: number } | undefined)?.step
  if (sa === undefined || sb === undefined) return a === b && a !== 0 ? 1 : 0.5
  return sa === sb ? 1 : Math.abs(sa - sb) === 1 ? 0.5 : 0
}

export function explore(chip: ChipId, ctx: ExploreContext, sel: number): ExploreResult {
  const { c } = ctx
  const others = (keep: (i: number) => boolean) => {
    const out: number[] = []
    for (let i = 0; i < c.count; i++) if (i !== sel && keep(i)) out.push(i)
    return out
  }
  const sameAuthor = (i: number) => c.author[i] === c.author[sel]

  switch (chip) {
    case 'author': {
      const list = others(sameAuthor)
      list.sort((a, b) => (c.seriesNo[a]! || 999) - (c.seriesNo[b]! || 999) || (c.year[a]! || 9999) - (c.year[b]! || 9999) || a - b)
      return {
        matches: list.map((i) => ({
          i,
          why: c.seriesNo[i] ? `book ${c.seriesNo[i]} in the series` : c.year[i] ? `published ${c.year[i]}` : 'same author',
        })),
      }
    }

    case 'feel': {
      const parts = ctx.feelParts
      const on = parts.map((v, p) => (v ? p : -1)).filter((p) => p >= 0)
      if (!on.length) return { matches: [], disabled: 'No feel parts are switched on.' }
      const need = on.length <= 2 ? on.length : on.length - 1
      const rows = others((i) => !sameAuthor(i) && !ctx.isRead[i])
        .map((i) => ({ i, m: feelShared(c.feel, sel, i, parts) }))
        .filter((r) => r.m >= need)
      rows.sort((a, b) => otherRegion(c, sel, b.i) - otherRegion(c, sel, a.i) || b.m - a.m || fitOf(ctx, b.i) - fitOf(ctx, a.i) || a.i - b.i)
      return {
        matches: rows.map(({ i }) => {
          const miss = on.filter((p) => c.feel[i * FEEL_COUNT + p] !== c.feel[sel * FEEL_COUNT + p] || c.feel[i * FEEL_COUNT + p] === 0)
          const why = miss.length
            ? `same, except ${miss.map((p) => `${FEEL_PARTS[p]!.label.toLowerCase()}: ${feelValue(c, i, p)}`).join(', ')}`
            : on.length === FEEL_COUNT
              ? 'same on all six parts'
              : `same ${on.map((p) => FEEL_PARTS[p]!.label.toLowerCase()).join(', ')}`
          return { i, why }
        }),
      }
    }

    case 'setting': {
      const place = c.place[sel]!
      if (NO_PLACE.has(PLACES[place]?.key ?? 'unknown')) return { matches: [], disabled: 'Setting not known for this book.' }
      const rows = others((i) => !sameAuthor(i))
        .map((i) => ({ i, p: placeScore(place, c.place[i]!), e: eraScore(c.era[sel]!, c.era[i]!) }))
        .filter((r) => r.p > 0 && r.e > 0)
      rows.sort((a, b) => b.p + b.e - (a.p + a.e) || otherRegion(c, sel, b.i) - otherRegion(c, sel, a.i) || fitOf(ctx, b.i) - fitOf(ctx, a.i) || a.i - b.i)
      return { matches: rows.map(({ i }) => ({ i, why: `${PLACES[c.place[i]!]!.label}, ${ERAS[c.era[i]!]!.label}` })) }
    }

    case 'shape': {
      const shape = c.storyShape[sel]!
      if (!shape) return { matches: [], disabled: 'Story shape not known for this book.' }
      const rows = others((i) => !sameAuthor(i) && c.storyShape[i] === shape).map((i) => ({ i, m: feelShared(c.feel, sel, i) }))
      rows.sort((a, b) => otherRegion(c, sel, b.i) - otherRegion(c, sel, a.i) || b.m - a.m || a.i - b.i)
      const label = STORY_SHAPES[shape]!.label
      return {
        matches: rows.map(({ i }) => ({ i, why: otherRegion(c, sel, i) ? `${label}, in ${c.regionLabels[c.region[i]!] ?? 'another region'}` : label })),
      }
    }

    case 'stretch': {
      const rows = [...ctx.rings.similar, ...ctx.rings.related]
        .filter((i) => !sameAuthor(i))
        .map((i) => ({ i, m: feelShared(c.feel, sel, i, ALL_PARTS) }))
        .filter((r) => r.m <= 2)
      rows.sort((a, b) => fitOf(ctx, b.i) - fitOf(ctx, a.i) || a.m - b.m || a.i - b.i)
      return {
        matches: rows.map(({ i }) => {
          const from = ctx.fit ? ctx.fit.from[i]! : -1
          // fit only means something for unread books; read ones say how they differ instead
          if (from >= 0 && from !== sel && !ctx.isRead[i]) return { i, why: `Told like ${c.titles[from]}` }
          const diff = []
          for (let p = 0; p < FEEL_COUNT && diff.length < 3; p++) if (c.feel[i * FEEL_COUNT + p] !== c.feel[sel * FEEL_COUNT + p]) diff.push(feelValue(c, i, p))
          return { i, why: `told differently: ${diff.join(', ')}` }
        }),
      }
    }
  }
}
