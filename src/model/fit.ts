// Style fit: how closely a book is told like any book the reader loved (docs/ARCHITECTURE.md section 1).
// Pure functions over the feel column, so the worker, the app and node:test share them.
import { FEEL_COUNT } from '../data/schema.ts'

/** Pace, drive, voice, shape, tone, prose (Facundo's style rules: prose and shape count most). */
export const DEFAULT_FIT_WEIGHTS: readonly number[] = [1, 1, 1, 1.3, 0.6, 1.5]

/** 0 = no level (no loved books yet), then High, Medium, Low. */
export type FitLevel = 0 | 1 | 2 | 3
export const FIT_LEVEL_LABELS = ['', 'High', 'Medium', 'Low'] as const

export interface FitResult {
  /** Best weighted share of matching feel parts against any loved book, 0..1. */
  score: Float32Array
  /** Index of the loved book that gives the score, -1 when none matches. */
  from: Int32Array
}

/** Weighted share of feel parts two books have in common. Unknown (0) never matches. */
export function feelMatch(feel: ArrayLike<number>, a: number, b: number, weights: readonly number[] = DEFAULT_FIT_WEIGHTS): number {
  let sum = 0
  let total = 0
  for (let p = 0; p < FEEL_COUNT; p++) {
    const w = weights[p] ?? 1
    total += w
    const va = feel[a * FEEL_COUNT + p]
    if (va !== 0 && va === feel[b * FEEL_COUNT + p]) sum += w
  }
  return total > 0 ? sum / total : 0
}

/** Count of feel parts two books share (unweighted), optionally only over enabled parts. */
export function feelShared(feel: ArrayLike<number>, a: number, b: number, parts?: readonly boolean[]): number {
  let n = 0
  for (let p = 0; p < FEEL_COUNT; p++) {
    if (parts && !parts[p]) continue
    const va = feel[a * FEEL_COUNT + p]
    if (va !== 0 && va === feel[b * FEEL_COUNT + p]) n++
  }
  return n
}

/** Fit for every book: best match against any loved book other than itself (first loved book wins ties). */
export function computeFit(feel: ArrayLike<number>, count: number, loved: ArrayLike<number>, weights: readonly number[] = DEFAULT_FIT_WEIGHTS): FitResult {
  const score = new Float32Array(count)
  const from = new Int32Array(count).fill(-1)
  for (let i = 0; i < count; i++) {
    let best = 0
    for (let k = 0; k < loved.length; k++) {
      const l = loved[k]!
      if (l === i) continue
      const v = feelMatch(feel, i, l, weights)
      if (v > best) {
        best = v
        from[i] = l
      }
    }
    score[i] = best
  }
  return { score, from }
}

/**
 * High / Medium / Low as thirds of the reader's unread books, so the split adapts to any reader.
 * Read books get a level too (by the same cut-offs) but always show on the map.
 */
export function fitLevels(score: Float32Array, isRead: ArrayLike<number>): Uint8Array {
  const unread: number[] = []
  for (let i = 0; i < score.length; i++) if (!isRead[i]) unread.push(score[i]!)
  const levels = new Uint8Array(score.length)
  if (!unread.length) return levels.fill(1)
  unread.sort((a, b) => a - b)
  const q = (k: number) => unread[Math.floor(k * (unread.length - 1))]!
  const lo = q(1 / 3)
  const hi = q(2 / 3)
  for (let i = 0; i < score.length; i++) levels[i] = score[i]! > hi ? 1 : score[i]! > lo ? 2 : 3
  return levels
}
