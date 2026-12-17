// The map: SVG behind (region bubbles, rings), one canvas (links, glyphs), SVG in front (labels).
// Redraws only when asked (scene change or resize). Pan and zoom (d3-zoom) arrive in M4; until then
// the map fits the viewport and `t` is a fixed transform from map units to CSS pixels.
import { quadtree, type Quadtree } from 'd3-quadtree'
import type { BookData } from '../data/load.ts'
import type { RegionBubble } from '../model/bubbles.ts'
import type { Reader, Scene } from '../state/scene.ts'
import { drawGlyph, type GlyphStyle } from './glyphs.ts'
import { placeLabels, truncate, type LabelReq } from './labels.ts'
import type { Palette } from './palette.ts'

export interface MapHandlers {
  select(i: number): void
  ring(which: 1 | 2): void
  clear(): void
  hover(i: number, clientX: number, clientY: number): void
}

interface Transform {
  k: number
  tx: number
  ty: number
}

const PAD = { top: 56, right: 40, bottom: 28, left: 40 }
const esc = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

export function createMap(root: HTMLElement, data: BookData, palette: Palette, on: MapHandlers) {
  const { cols, meta, count } = data
  root.innerHTML = `<svg class="map-back" aria-hidden="true"><g class="bubbles"></g><g class="rings"></g></svg><canvas class="map-canvas"></canvas><svg class="map-front" aria-hidden="true"></svg>`
  const back = root.querySelector<SVGSVGElement>('.map-back')!
  const bubblesG = back.querySelector<SVGGElement>('.bubbles')!
  const ringsG = back.querySelector<SVGGElement>('.rings')!
  const canvas = root.querySelector<HTMLCanvasElement>('canvas')!
  const front = root.querySelector<SVGSVGElement>('.map-front')!
  const ctx = canvas.getContext('2d')!

  // map extent, so the books fill the available area with one scale on both axes
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (let i = 0; i < count; i++) {
    minX = Math.min(minX, cols.x[i]!)
    maxX = Math.max(maxX, cols.x[i]!)
    minY = Math.min(minY, cols.y[i]!)
    maxY = Math.max(maxY, cols.y[i]!)
  }
  const extent: [number, number, number, number] = [minX, minY, maxX, maxY]

  const tree: Quadtree<number> = quadtree<number>()
    .x((i) => cols.x[i]!)
    .y((i) => cols.y[i]!)
    .addAll(Array.from({ length: count }, (_, i) => i))

  let W = 0
  let H = 0
  let t: Transform = { k: 1, tx: 0, ty: 0 }
  let r = 4
  let scene: Scene | null = null
  let reader: Reader | null = null
  let bubbles: RegionBubble[] = []
  let frame = 0

  const px = (i: number) => t.tx + cols.x[i]! * t.k
  const py = (i: number) => t.ty + cols.y[i]! * t.k

  const measureCtx = document.createElement('canvas').getContext('2d')!
  const widths = new Map<string, number>()
  const measure = (text: string, title: boolean) => {
    const key = `${title ? 1 : 0}${text}`
    let w = widths.get(key)
    if (w === undefined) {
      measureCtx.font = title ? '600 14px Newsreader' : '12px "IBM Plex Sans"'
      w = measureCtx.measureText(text).width
      widths.set(key, w)
    }
    return w
  }

  function resize() {
    const rect = root.getBoundingClientRect()
    W = rect.width
    H = rect.height
    const dpr = Math.min(window.devicePixelRatio, 2)
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    for (const s of [back, front]) s.setAttribute('viewBox', `0 0 ${W} ${H}`)
    const aw = W - PAD.left - PAD.right
    const ah = H - PAD.top - PAD.bottom
    const k = Math.max(1, Math.min(aw / (maxX - minX || 1), ah / (maxY - minY || 1)))
    t = { k, tx: PAD.left + (aw - (maxX - minX) * k) / 2 - minX * k, ty: PAD.top + (ah - (maxY - minY) * k) / 2 - minY * k }
    r = Math.max(3.5, Math.min(7, Math.min(W, H) / 170))
    widths.clear()
    request()
  }

  function request() {
    if (!frame) frame = requestAnimationFrame(draw)
  }

  function draw() {
    frame = 0
    if (!scene || !reader || !W) return
    drawBubbles()
    drawRings()
    drawCanvas()
    drawLabels()
  }

  function drawBubbles() {
    const readBy = reader!.readByRegion
    let html = ''
    for (const b of bubbles) {
      const hue = palette.regions[b.region] ?? palette.ink3
      let d = ''
      let top = { x: 0, y: Infinity, area: 0 }
      for (const poly of b.polygons) {
        for (const ring of poly) {
          d += 'M'
          for (let j = 0; j < ring.length; j += 2) d += `${(t.tx + ring[j]! * t.k).toFixed(1)},${(t.ty + ring[j + 1]! * t.k).toFixed(1)}${j + 2 < ring.length ? 'L' : ''}`
          d += 'Z'
        }
        // label above the biggest piece of the region
        const outer = poly[0]!
        let area = 0
        let ymin = Infinity
        let xs = 0
        for (let j = 0; j < outer.length; j += 2) {
          const k2 = (j + 2) % outer.length
          area += outer[j]! * outer[k2 + 1]! - outer[k2]! * outer[j + 1]!
          ymin = Math.min(ymin, outer[j + 1]!)
          xs += outer[j]!
        }
        area = Math.abs(area)
        if (area > top.area) top = { x: xs / (outer.length / 2), y: ymin, area }
      }
      const label = `${meta.regions[b.region]!.label} · ${readBy[b.region]} read`
      const lx = Math.max(90, Math.min(W - 90, t.tx + top.x * t.k))
      const ly = Math.max(18, t.ty + top.y * t.k - 8)
      html += `<path d="${d}" fill="${hue}" fill-opacity="0.09" stroke="${hue}" stroke-opacity="0.7" stroke-width="1.2" fill-rule="evenodd"/>`
      html += `<text class="region-label" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" style="fill:${hue}">${esc(label)}</text>`
    }
    bubblesG.innerHTML = html
    bubblesG.setAttribute('opacity', scene!.sel >= 0 ? '0.55' : '1')
  }

  function drawRings() {
    const s = scene!
    if (s.sel < 0 || !s.rings) {
      ringsG.innerHTML = ''
      return
    }
    const cx = px(s.sel)
    const cy = py(s.sel)
    const r1 = s.rings.r1 * t.k + r
    const r2 = s.rings.r2 * t.k + r
    const active = s.chip ? 0 : s.list?.kind === 'ring' ? (s.list.heading.startsWith('Similar') ? 1 : 2) : 0
    ringsG.innerHTML =
      `<circle cx="${cx}" cy="${cy}" r="${r2}" class="ring ring-related${active === 2 ? ' is-active' : ''}"/>` +
      `<circle cx="${cx}" cy="${cy}" r="${r1}" class="ring ring-similar${active === 1 ? ' is-active' : ''}"/>` +
      `<text class="ring-label" x="${cx}" y="${cy - r1 - 5}" text-anchor="middle">Similar</text>` +
      `<text class="ring-label" x="${cx}" y="${cy - r2 - 5}" text-anchor="middle">Related</text>`
  }

  function drawCanvas() {
    const s = scene!
    const rd = reader!
    ctx.clearRect(0, 0, W, H)
    const sel = s.sel
    const linked = new Set(s.linked)

    // links under the glyphs: ink curves to the active chip's top 20
    if (sel >= 0 && s.linked.length) {
      const sx = px(sel)
      const sy = py(sel)
      ctx.strokeStyle = palette.link
      ctx.lineWidth = 1.4
      ctx.globalAlpha = 0.6
      for (const i of s.linked) {
        const ex = px(i)
        const ey = py(i)
        const mx = (sx + ex) / 2 - (ey - sy) * 0.12
        const my = (sy + ey) / 2 + (ex - sx) * 0.12
        ctx.beginPath()
        ctx.moveTo(sx, sy)
        ctx.quadraticCurveTo(mx, my, ex, ey)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }

    // glyphs, back to front: faded, outer ring, inner ring, linked, selected
    const layers: number[][] = [[], [], [], [], []]
    for (let i = 0; i < count; i++) {
      if (!s.visible[i]) continue
      if (i === sel) layers[4]!.push(i)
      else if (sel < 0) layers[0]!.push(i)
      else if (linked.has(i)) layers[3]!.push(i)
      else if (s.rings!.ringOf[i] === 1) layers[2]!.push(i)
      else if (s.rings!.ringOf[i] === 2) layers[1]!.push(i)
      else layers[0]!.push(i)
    }
    for (const layer of layers) {
      for (const i of layer) drawGlyph(ctx, palette, cols.kind[i]!, px(i), py(i), styleOf(i, s, rd, linked))
    }
  }

  function styleOf(i: number, s: Scene, rd: Reader, linked: Set<number>): GlyphStyle {
    const hue = palette.regions[cols.region[i]!] ?? palette.ink3
    const base: GlyphStyle = rd.isRead[i]
      ? { r, fill: hue, edge: palette.paper, edgeWidth: 1, alpha: 1 }
      : rd.isWant[i]
        ? { r, fill: null, edge: palette.wantOutline, edgeWidth: 1.6, alpha: 1 }
        : { r, fill: palette.other, edge: palette.paper, edgeWidth: 1, alpha: 1 }
    if (s.sel < 0) return base
    if (i === s.sel) return { ...base, r: r * 1.9, selected: true }
    // read books, ring books and linked books keep their status look; other unread books fade
    if (rd.isRead[i] || s.rings!.ringOf[i] || linked.has(i)) return base
    return { ...base, alpha: 0.2 }
  }

  function drawLabels() {
    const s = scene!
    const rd = reader!
    const req = (i: number, title = false): LabelReq => ({ i, x: px(i), y: py(i), text: truncate(meta.titles[i]!), r: i === s.sel ? r * 1.9 : r, title })
    let forced: LabelReq[] = []
    let optional: LabelReq[] = []
    if (s.sel >= 0) {
      forced = [req(s.sel, true), ...s.linked.map((i) => req(i))]
      if (!s.chip && s.list) optional = s.list.items.slice(0, 20).map((it) => req(it.i))
    } else {
      // overview: read books, best rated first, as many as fit
      const read: number[] = []
      for (let i = 0; i < count; i++) if (rd.isRead[i] && s.visible[i]) read.push(i)
      read.sort((a, b) => rd.rating[b]! - rd.rating[a]! || cols.priority[b]! - cols.priority[a]! || a - b)
      optional = read.map((i) => req(i))
    }
    // keep labels off the region names
    const avoid = [...bubblesG.querySelectorAll('text')].map((el) => {
      const b = el.getBBox()
      return { x0: b.x, y0: b.y, x1: b.x + b.width, y1: b.y + b.height }
    })
    const placed = placeLabels(forced, optional, s.sel >= 0 ? px(s.sel) : W / 2, W, H, measure, avoid)
    front.innerHTML = placed
      .map((l) => {
        const lead = l.leader ? `<line class="leader" x1="${l.x}" y1="${l.y}" x2="${l.lx + (l.anchor === 'start' ? -3 : 3)}" y2="${l.ly - 4}"/>` : ''
        return `${lead}<text class="${l.title ? 'book-label is-title' : 'book-label'}" x="${l.lx.toFixed(1)}" y="${l.ly.toFixed(1)}" text-anchor="${l.anchor}">${esc(l.text)}</text>`
      })
      .join('')
  }

  /* ---------- picking and pointer events ---------- */

  function pick(clientX: number, clientY: number): number {
    const rect = root.getBoundingClientRect()
    const mx = (clientX - rect.left - t.tx) / t.k
    const my = (clientY - rect.top - t.ty) / t.k
    const s = scene
    if (s && s.sel >= 0) {
      const d = Math.hypot(clientX - rect.left - px(s.sel), clientY - rect.top - py(s.sel))
      if (d <= r * 2.2) return s.sel
    }
    let found = tree.find(mx, my, (r + 3) / t.k)
    // a hidden book cannot be picked; look for a visible one nearby instead
    if (found !== undefined && s && !s.visible[found]) {
      found = undefined
      tree.visit((node, x0, y0, x1, y1) => {
        if (!('length' in node)) {
          let n: typeof node | undefined = node
          while (n) {
            const i = n.data
            if (s.visible[i] && Math.hypot(cols.x[i]! - mx, cols.y[i]! - my) <= (r + 3) / t.k) found = i
            n = n.next
          }
        }
        const pad = (r + 3) / t.k
        return x0 > mx + pad || x1 < mx - pad || y0 > my + pad || y1 < my - pad
      })
    }
    return found ?? -1
  }

  function ringAt(clientX: number, clientY: number): 0 | 1 | 2 {
    const s = scene
    if (!s || s.sel < 0 || !s.rings) return 0
    const rect = root.getBoundingClientRect()
    const d = Math.hypot(clientX - rect.left - px(s.sel), clientY - rect.top - py(s.sel))
    if (d <= s.rings.r1 * t.k + r) return 1
    if (d <= s.rings.r2 * t.k + r) return 2
    return 0
  }

  root.addEventListener('pointermove', (e) => {
    const i = pick(e.clientX, e.clientY)
    root.style.cursor = i >= 0 || ringAt(e.clientX, e.clientY) ? 'pointer' : 'default'
    on.hover(e.pointerType === 'mouse' ? i : -1, e.clientX, e.clientY)
  })
  root.addEventListener('pointerleave', () => on.hover(-1, 0, 0))
  root.addEventListener('click', (e) => {
    const i = pick(e.clientX, e.clientY)
    if (i >= 0) return on.select(i)
    const ring = ringAt(e.clientX, e.clientY)
    if (ring) return on.ring(ring)
    on.clear()
  })

  new ResizeObserver(resize).observe(root)

  return {
    extent,
    setBubbles(b: RegionBubble[]) {
      bubbles = b
      request()
    },
    render(next: Scene, rd: Reader) {
      scene = next
      reader = rd
      request()
    },
  }
}
