// Shared UI state for the map and the sidebar. The selection trail is mirrored to the URL hash
// (#/wager/unbroken), so browser Back steps through it and a link reopens the same path.
import { atom } from 'nanostores'
import { loadLayer, saveLayer, type UserLayer } from '../data/userLayer.ts'
import type { ChipId } from '../model/explore.ts'

/** Book indices from the first selected book to the current one. Empty = nothing selected. */
export const $trail = atom<number[]>([])
/** Active Explore by chip; null lists the clicked ring (Similar by default). */
export const $chip = atom<ChipId | null>(null)
export const $ringList = atom<1 | 2>(1)
/** Style fit chips: High, Medium, Low. */
export const $fitOn = atom<readonly [boolean, boolean, boolean]>([true, true, true])
/** "Show them" on a list the fit filter emptied: applies to this list only, reset on any change. */
export const $showHidden = atom(false)
export const $hover = atom(-1)
export const $user = atom<UserLayer>(loadLayer())

export function setUser(layer: UserLayer) {
  saveLayer(layer)
  $user.set(layer)
}

/* ---------- Trail and URL hash ---------- */

let keys: readonly string[] = []
let keyIndex = new Map<string, number>()

function parseHash(): number[] {
  return location.hash
    .replace(/^#\/?/, '')
    .split('/')
    .map((k) => keyIndex.get(decodeURIComponent(k)))
    .filter((i): i is number => i !== undefined)
}

const hashOf = (trail: number[]) => (trail.length ? `#/${trail.map((i) => encodeURIComponent(keys[i]!)).join('/')}` : location.pathname + location.search)

function apply(trail: number[]) {
  $trail.set(trail)
  $showHidden.set(false)
  if (!$chip.get()) $ringList.set(1)
}

/** Push a new trail as a history entry, so browser Back returns to the previous one. */
function push(trail: number[]) {
  const depth = ((history.state as { tl?: number } | null)?.tl ?? 0) + 1
  history.pushState({ tl: depth }, '', hashOf(trail))
  apply(trail)
}

export function initTrail(bookKeys: readonly string[]) {
  keys = bookKeys
  keyIndex = new Map(bookKeys.map((k, i) => [k, i]))
  apply(parseHash())
  window.addEventListener('popstate', () => apply(parseHash()))
}

export function selectBook(i: number) {
  const t = $trail.get()
  if (t.at(-1) === i) return
  push([...t, i])
}

/** Jump back to a crumb: the trail is cut after it. */
export function jumpTo(pos: number) {
  push($trail.get().slice(0, pos + 1))
}

export function clearSelection() {
  if ($trail.get().length) push([])
}

/** Sidebar Back: browser Back when the previous entry is ours, otherwise drop the last book. */
export function back() {
  if (((history.state as { tl?: number } | null)?.tl ?? 0) > 0) history.back()
  else {
    const t = $trail.get().slice(0, -1)
    history.replaceState(null, '', hashOf(t))
    apply(t)
  }
}
