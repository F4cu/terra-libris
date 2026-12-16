// Region bubbles: one outline per region around its books, as metaballs.
// Each book adds a Gaussian bump; the outline is the level where a lone book gets a disc of radius
// about 1.2 sigma, so nearby books merge into one bubble. Runs in the worker (heavy at 10k; M5
// precomputes borders.json offline).
import { contours } from 'd3-contour'

export interface RegionBubble {
  region: number
  /** Polygons in map units: each is a list of rings, each ring a flat [x0, y0, x1, y1, ...] array. */
  polygons: number[][][]
}

export interface BubbleInput {
  x: Float32Array
  y: Float32Array
  region: Uint8Array
  regionCount: number
  /** Map-unit extent to cover: [minX, minY, maxX, maxY]. */
  extent: [number, number, number, number]
  sigma: number
  grid: number
}

export function regionBubbles({ x, y, region, regionCount, extent, sigma, grid }: BubbleInput): RegionBubble[] {
  const [x0, y0, x1, y1] = extent
  const pad = sigma * 3
  const minX = x0 - pad
  const minY = y0 - pad
  const span = Math.max(x1 - x0, y1 - y0) + pad * 2
  const cell = span / grid
  const n = grid
  const reach = Math.ceil((sigma * 3) / cell)
  const inv2s2 = 1 / (2 * sigma * sigma)
  const out: RegionBubble[] = []
  const gen = contours().size([n, n]).thresholds([0.5])

  for (let r = 0; r < regionCount; r++) {
    const field = new Float64Array(n * n)
    let any = false
    for (let i = 0; i < x.length; i++) {
      if (region[i] !== r) continue
      any = true
      const gx = (x[i]! - minX) / cell
      const gy = (y[i]! - minY) / cell
      const cx = Math.round(gx)
      const cy = Math.round(gy)
      for (let j = Math.max(0, cy - reach); j <= Math.min(n - 1, cy + reach); j++) {
        for (let k = Math.max(0, cx - reach); k <= Math.min(n - 1, cx + reach); k++) {
          // d3-contour samples cell centres at (k + 0.5, j + 0.5)
          const dx = (k + 0.5 - gx) * cell
          const dy = (j + 0.5 - gy) * cell
          field[j * n + k]! += Math.exp(-(dx * dx + dy * dy) * inv2s2)
        }
      }
    }
    if (!any) continue
    const [mp] = gen(Array.from(field))
    const polygons = (mp?.coordinates ?? []).map((poly) =>
      poly.map((ring) => {
        const flat: number[] = []
        for (const [px, py] of ring) flat.push(minX + px! * cell, minY + py! * cell)
        return flat
      }),
    )
    out.push({ region: r, polygons })
  }
  return out
}
