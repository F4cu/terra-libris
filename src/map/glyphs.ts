// Book glyphs on the canvas. Shape = kind (circle factual, diamond sci-fi, square novel).
// Fill = status: read = its region colour, want to read = empty with an ink outline, other = light grey.
import type { Palette } from './palette.ts'

export function glyphPath(ctx: CanvasRenderingContext2D, kind: number, x: number, y: number, r: number) {
  ctx.beginPath()
  if (kind === 1) {
    const d = r * 1.3
    ctx.moveTo(x, y - d)
    ctx.lineTo(x + d, y)
    ctx.lineTo(x, y + d)
    ctx.lineTo(x - d, y)
    ctx.closePath()
  } else if (kind === 2) {
    const h = r * 0.9
    ctx.rect(x - h, y - h, h * 2, h * 2)
  } else {
    ctx.arc(x, y, r, 0, Math.PI * 2)
  }
}

export interface GlyphStyle {
  r: number
  /** Null = empty (want to read). */
  fill: string | null
  edge: string
  edgeWidth: number
  alpha: number
  /** Heavy ink outline around the selected book. */
  selected?: boolean
}

export function drawGlyph(ctx: CanvasRenderingContext2D, p: Palette, kind: number, x: number, y: number, s: GlyphStyle) {
  ctx.globalAlpha = s.alpha
  glyphPath(ctx, kind, x, y, s.r)
  if (s.fill) {
    ctx.fillStyle = s.fill
    ctx.fill()
  } else {
    // empty glyph: paper inside, so lines and bubbles do not show through
    ctx.fillStyle = p.paper
    ctx.fill()
  }
  ctx.lineWidth = s.edgeWidth
  ctx.strokeStyle = s.edge
  ctx.stroke()
  if (s.selected) {
    glyphPath(ctx, kind, x, y, s.r + 2.5)
    ctx.lineWidth = 2.5
    ctx.strokeStyle = p.selectedOutline
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}
