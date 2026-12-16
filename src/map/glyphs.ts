// Book glyphs on the canvas. Shape = kind (circle factual, diamond sci-fi, square novel).
// Status is a mark, never a hue: read = heavy ink outline, want to read = ink pip.
import type { Palette } from './palette.ts'

export const KIND_SHAPES = ['circle', 'diamond', 'square'] as const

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
  fill: string
  /** Thin edge that separates touching glyphs (paper) or outlines an outer-ring book (region hue). */
  edge: string
  edgeWidth: number
  read: boolean
  want: boolean
  alpha: number
  /** Heavier read outline for the selected book. */
  selected?: boolean
}

export function drawGlyph(ctx: CanvasRenderingContext2D, p: Palette, kind: number, x: number, y: number, s: GlyphStyle) {
  ctx.globalAlpha = s.alpha
  glyphPath(ctx, kind, x, y, s.r)
  ctx.fillStyle = s.fill
  ctx.fill()
  ctx.lineWidth = s.edgeWidth
  ctx.strokeStyle = s.edge
  ctx.stroke()
  if (s.read || s.selected) {
    // the read mark sits outside any ring colouring, so it survives every fill
    const out = s.edgeWidth > 1.5 ? s.edgeWidth / 2 + 1 : 0
    glyphPath(ctx, kind, x, y, s.r + out)
    ctx.lineWidth = s.selected ? 3 : 2
    ctx.strokeStyle = p.readOutline
    ctx.stroke()
  }
  if (s.want) {
    ctx.beginPath()
    ctx.arc(x, y, Math.max(1.6, s.r * 0.4), 0, Math.PI * 2)
    ctx.fillStyle = p.wantPip
    ctx.fill()
  }
  ctx.globalAlpha = 1
}
