// Canvas code reads its colours from tokens.css (CLAUDE.md: no raw hex outside the tokens).
import type { RegionMeta } from '../data/schema.ts'

export interface Palette {
  paper: string
  ink: string
  ink2: string
  ink3: string
  link: string
  wantOutline: string
  selectedOutline: string
  other: string
  regions: string[]
}

export function readPalette(regions: readonly RegionMeta[]): Palette {
  const css = getComputedStyle(document.documentElement)
  const v = (name: string) => css.getPropertyValue(name).trim()
  return {
    paper: v('--paper'),
    ink: v('--ink'),
    ink2: v('--ink-2'),
    ink3: v('--ink-3'),
    link: v('--link'),
    wantOutline: v('--status-want-outline'),
    selectedOutline: v('--status-selected-outline'),
    other: v('--glyph-other'),
    regions: regions.map((r) => v(`--${r.hue}`)),
  }
}
