// Main-thread handle to the map worker. Inputs are copied before transfer, so the book columns
// (views into the books.bin buffer) stay usable here.
import { transfer, wrap } from 'comlink'
import type { BookData } from '../data/load.ts'
import type { RegionBubble } from '../model/bubbles.ts'
import { DEFAULT_FIT_WEIGHTS, type FitResult } from '../model/fit.ts'
import type { MapWorkerApi } from './map.worker.ts'

const worker = wrap<MapWorkerApi>(new Worker(new URL('./map.worker.ts', import.meta.url), { type: 'module' }))

export interface FitData extends FitResult {
  levels: Uint8Array
}

export async function fitInWorker(data: BookData, loved: number[], isRead: Uint8Array): Promise<FitData> {
  const feel = data.cols.feel.slice()
  const lovedArr = Int32Array.from(loved)
  const read = isRead.slice()
  return worker.fit(transfer(feel, [feel.buffer]), data.count, transfer(lovedArr, [lovedArr.buffer]), transfer(read, [read.buffer]), [...DEFAULT_FIT_WEIGHTS])
}

export async function bubblesInWorker(data: BookData, extent: [number, number, number, number]): Promise<RegionBubble[]> {
  const span = Math.max(extent[2] - extent[0], extent[3] - extent[1])
  return worker.bubbles({
    x: data.cols.x.slice(),
    y: data.cols.y.slice(),
    region: data.cols.region.slice(),
    regionCount: data.meta.regions.length,
    extent,
    sigma: span * 0.032,
    grid: 220,
  })
}
