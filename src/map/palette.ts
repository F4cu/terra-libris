// Canvas code reads its colours from tokens.css (CLAUDE.md: no raw hex outside the tokens).
import type { RegionMeta } from '../data/schema.ts'

export interface Palette {
  paper: string
  ink: string
  ink2: string
  ink3: string
  link: string
  readOutline: string
  wantPip: string
  unread: string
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
    readOutline: v('--status-read-outline'),
    wantPip: v('--status-want-pip'),
    unread: v('--glyph-unread'),
    regions: regions.map((r) => v(`--${r.hue}`)),
  }
}
