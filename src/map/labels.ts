// Book labels (SVG). Forced labels (selected and linked books) spread on each side of the selected
// book with leader lines, as in the prototype; the rest are placed greedily where they fit.

export interface LabelReq {
  i: number
  x: number
  y: number
  text: string
  /** Glyph radius, so the label starts clear of it. */
  r: number
  title?: boolean
}

export interface PlacedLabel extends LabelReq {
  lx: number
  ly: number
  anchor: 'start' | 'end'
  /** Leader line from the glyph when the label had to move. */
  leader: boolean
}

interface Rect {
  x0: number
  y0: number
  x1: number
  y1: number
}

const LINE = 15
const overlaps = (a: Rect, b: Rect) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1

export function placeLabels(
  forced: LabelReq[],
  optional: LabelReq[],
  centreX: number,
  width: number,
  height: number,
  measure: (text: string, title: boolean) => number,
  avoid: Rect[] = [],
): PlacedLabel[] {
  const placed: PlacedLabel[] = []
  const rects: Rect[] = [...avoid]
  const rectOf = (l: PlacedLabel): Rect => {
    const w = measure(l.text, !!l.title)
    const x0 = l.anchor === 'start' ? l.lx : l.lx - w
    return { x0: x0 - 2, y0: l.ly - 11, x1: x0 + w + 2, y1: l.ly + 4 }
  }

  // forced: side by position relative to the selected book, stacked at least LINE px apart
  const sides = forced.map((f, k) => ({ f, right: k === 0 || f.x >= centreX, y: f.y + 4 }))
  for (const right of [true, false]) {
    const g = sides.filter((s) => s.right === right).sort((a, b) => a.y - b.y)
    for (let k = 1; k < g.length; k++) if (g[k]!.y - g[k - 1]!.y < LINE) g[k]!.y = g[k - 1]!.y + LINE
  }
  for (const { f, right, y } of sides) {
    const moved = Math.abs(y - 4 - f.y) > 3
    const lx = f.x + (right ? 1 : -1) * (f.r + 4) + (moved ? (right ? 3 : -3) : 0)
    const l: PlacedLabel = { ...f, lx, ly: y, anchor: right ? 'start' : 'end', leader: moved }
    placed.push(l)
    rects.push(rectOf(l))
  }

  // optional: right, then left of the glyph, if clear of everything placed and inside the map
  for (const o of optional) {
    for (const right of [true, false]) {
      const l: PlacedLabel = { ...o, lx: o.x + (right ? 1 : -1) * (o.r + 4), ly: o.y + 4, anchor: right ? 'start' : 'end', leader: false }
      const r = rectOf(l)
      if (r.x0 < 0 || r.x1 > width || r.y0 < 0 || r.y1 > height) continue
      if (rects.some((q) => overlaps(q, r))) continue
      placed.push(l)
      rects.push(r)
      break
    }
  }
  return placed
}

export function truncate(title: string, max = 28) {
  return title.length > max ? `${title.slice(0, max - 2)}…` : title
}
