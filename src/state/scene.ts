// What the map and the sidebar draw, derived from the data, the reader's shelf and the UI state.
// Rebuilt on every change: at 153 books (and well past 1,000) this is far under the 50 ms budget.
import type { BookData } from '../data/load.ts'
import { FEEL_COUNT } from '../data/schema.ts'
import type { UserLayer } from '../data/userLayer.ts'
import { CHIPS, closestRead, explore, LINE_LIMIT, rings, sharedThemes, type Catalog, type ChipId, type Match, type Rings } from '../model/explore.ts'
import { FIT_LEVEL_LABELS } from '../model/fit.ts'
import type { FitData } from '../worker/client.ts'

/** Per-reader data: changes only when the shelf changes. */
export interface Reader {
  isRead: Uint8Array
  isWant: Uint8Array
  rating: Uint8Array
  /** Null until the reader has rated a book 4 or 5 stars. */
  fit: FitData | null
  closest: Int32Array
  readByRegion: number[]
  readCount: number
}

export function buildReader(data: BookData, cat: Catalog, layer: UserLayer, fit: FitData | null): Reader {
  const n = data.count
  const isRead = new Uint8Array(n)
  const isWant = new Uint8Array(n)
  const rating = new Uint8Array(n)
  const readByRegion = data.meta.regions.map(() => 0)
  let readCount = 0
  data.meta.keys.forEach((key, i) => {
    const e = layer.shelf[key]
    if (!e) return
    if (e.status === 'read') {
      isRead[i] = 1
      readCount++
      readByRegion[data.cols.region[i]!]!++
    }
    if (e.status === 'to-read') isWant[i] = 1
    rating[i] = e.rating ?? 0
  })
  return { isRead, isWant, rating, fit, closest: closestRead(cat, isRead), readByRegion, readCount }
}

export function lovedBooks(data: BookData, layer: UserLayer): number[] {
  const out: number[] = []
  data.meta.keys.forEach((key, i) => {
    const e = layer.shelf[key]
    if (e?.status === 'read' && (e.rating ?? 0) >= 4) out.push(i)
  })
  return out
}

export interface ListItem extends Match {
  /** Drawn with a line on the map (top 20 of the visible items when a chip is on). */
  linked: boolean
}

export interface SceneList {
  kind: 'ring' | 'chip'
  heading: string
  /** One-line description under the heading. */
  note: string
  items: ListItem[]
  total: number
  /** Books on the list hidden by the Style fit filter. */
  hidden: number
  /** Sentence for an empty list, or for a chip that cannot apply. */
  empty?: string
  /** Show the "Show them" override (Stretch, everything hidden by fit). */
  canShowHidden: boolean
  /** Fit levels of the hidden books, best first ("Medium", "Low"). */
  hiddenLevels: string[]
}

export interface Scene {
  sel: number
  rings: Rings | null
  chip: ChipId | null
  /** Per chip: disabled sentence, if the chip cannot apply to the selected book. */
  disabled: Partial<Record<ChipId, string>>
  list: SceneList | null
  linked: number[]
  /** 1 when the book is drawn (fit filter applied). */
  visible: Uint8Array
}

export interface SceneInput {
  data: BookData
  cat: Catalog
  reader: Reader
  trail: number[]
  chip: ChipId | null
  ringList: 1 | 2
  fitOn: readonly [boolean, boolean, boolean]
  showHidden: boolean
}

const ALL_PARTS: readonly boolean[] = Array(FEEL_COUNT).fill(true)

export function buildScene(s: SceneInput): Scene {
  const { cat, reader } = s
  const n = cat.count
  const sel = s.trail.at(-1) ?? -1
  const levels = reader.fit?.levels
  const visible = new Uint8Array(n)
  for (let i = 0; i < n; i++) visible[i] = reader.isRead[i] || i === sel || !levels || s.fitOn[levels[i]! - 1] ? 1 : 0

  if (sel < 0) return { sel, rings: null, chip: null, disabled: {}, list: null, linked: [], visible }

  const r = rings(cat, sel)
  const ctx = { c: cat, isRead: reader.isRead, fit: reader.fit, rings: r, feelParts: ALL_PARTS }
  const disabled: Partial<Record<ChipId, string>> = {}
  for (const c of CHIPS) {
    const res = explore(c.id, ctx, sel)
    if (res.disabled) disabled[c.id] = res.disabled
  }
  const chip = s.chip && !disabled[s.chip] ? s.chip : null

  let list: SceneList
  if (chip) {
    const res = explore(chip, ctx, sel)
    const meta = CHIPS.find((c) => c.id === chip)!
    list = finish(s, visible, {
      kind: 'chip',
      heading: meta.heading,
      note: '',
      matches: res.matches,
      canShowHidden: chip === 'stretch',
      empty: emptySentence(chip),
    })
  } else {
    const members = s.ringList === 1 ? r.similar : r.related
    list = finish(s, visible, {
      kind: 'ring',
      heading: s.ringList === 1 ? 'Similar subject' : 'Related subject',
      note: s.ringList === 1 ? 'Inside the inner ring: the nearest books on the map.' : 'Between the rings: the next nearest books.',
      matches: members.map((i) => {
        const shared = sharedThemes(cat, sel, i)
        return { i, why: shared.length ? `shares ${shared.join(', ')}` : 'nearby on the map' }
      }),
      canShowHidden: false,
      empty: 'No books in this ring.',
    })
  }
  if (s.showHidden && list.canShowHidden) for (const it of list.items) visible[it.i] = 1
  const linked = chip ? list.items.filter((it) => it.linked).map((it) => it.i) : []
  return { sel, rings: r, chip, disabled, list, linked, visible }
}

function emptySentence(chip: ChipId): string {
  switch (chip) {
    case 'author':
      return 'No other books by this author on the map yet.'
    case 'feel':
      return 'Nothing matches on 5 of 6 parts.'
    case 'setting':
      return 'No other books share this place and era.'
    case 'shape':
      return 'No other books with this story shape.'
    case 'stretch':
      return 'Every book in the rings is told much like this one.'
  }
}

function finish(
  s: SceneInput,
  visible: Uint8Array,
  l: { kind: 'ring' | 'chip'; heading: string; note: string; matches: Match[]; canShowHidden: boolean; empty: string },
): SceneList {
  const showAll = s.showHidden && l.canShowHidden
  const shown = l.matches.filter((m) => showAll || visible[m.i])
  const hidden = l.matches.length - shown.length
  const levels = s.reader.fit?.levels
  const hiddenLevels = [1, 2, 3]
    .filter((lv) => levels && l.matches.some((m) => !visible[m.i] && levels[m.i] === lv))
    .map((lv) => FIT_LEVEL_LABELS[lv]!)
  const items = shown.map((m, k) => ({ ...m, linked: k < LINE_LIMIT }))
  let note = l.note
  if (l.kind === 'chip' && items.length > LINE_LIMIT) note = `Lines to the top ${LINE_LIMIT}. ${items.length} in the list.`
  return {
    kind: l.kind,
    heading: l.heading,
    note,
    items,
    total: l.matches.length,
    hidden,
    empty: items.length ? undefined : l.matches.length ? undefined : l.empty,
    canShowHidden: l.canShowHidden && hidden > 0 && !shown.length,
    hiddenLevels,
  }
}
