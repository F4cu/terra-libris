// Heavy maths over the whole catalogue, off the main thread (CLAUDE.md architecture rules).
import { expose, transfer } from 'comlink'
import { regionBubbles, type BubbleInput, type RegionBubble } from '../model/bubbles.ts'
import { computeFit, fitLevels } from '../model/fit.ts'

const api = {
  /** Fit score, the loved book behind it and the High / Medium / Low level for every book. */
  fit(feel: Uint8Array, count: number, loved: Int32Array, isRead: Uint8Array, weights: number[]) {
    const { score, from } = computeFit(feel, count, loved, weights)
    const levels = fitLevels(score, isRead)
    return transfer({ score, from, levels }, [score.buffer, from.buffer, levels.buffer])
  },
  bubbles(input: BubbleInput): RegionBubble[] {
    return regionBubbles(input)
  },
}

export type MapWorkerApi = typeof api
expose(api)
