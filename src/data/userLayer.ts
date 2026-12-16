// The user layer: personal reading data. Never in public/ or git (docs/ARCHITECTURE.md, D1).
// M2: import file, localStorage and the Want to read toggle. Settings arrive in M3.

export type ShelfStatus = 'read' | 'reading' | 'to-read'
export type Rating = 1 | 2 | 3 | 4 | 5
export type StyleLetter = 'A' | 'B' | 'C' | 'D'

export interface ShelfEntry {
  status: ShelfStatus
  rating?: Rating
}

/** A user-layer import file, e.g. data/user/facundo.json. Keys are BooksMeta.keys. */
export interface UserImport {
  version: 1
  source: string
  shelf: Record<string, ShelfEntry>
  /** Hand-given style letters for unread books; M3 checks that computed fit still reproduces them. */
  letters?: Record<string, StyleLetter>
  /** Hand-picked closest reads; M2 checks the computed closest read against them. */
  handClosest?: Record<string, string[]>
}

/* ---------- Stored layer (localStorage on this device) ---------- */

/** What the app keeps in localStorage. Settings (feel parts, fit weights) arrive in M3. */
export interface UserLayer {
  version: 1
  /** Where the shelf came from ("facundo.json"), or empty when it was built in the app. */
  source: string
  shelf: Record<string, ShelfEntry>
  letters?: Record<string, StyleLetter>
}

const STORAGE_KEY = 'terra-libris:user'

export const emptyLayer = (): UserLayer => ({ version: 1, source: '', shelf: {} })

export function loadLayer(): UserLayer {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY)
    if (!raw) return emptyLayer()
    const parsed = JSON.parse(raw) as UserLayer
    return parsed.version === 1 && parsed.shelf ? parsed : emptyLayer()
  } catch {
    return emptyLayer()
  }
}

export function saveLayer(layer: UserLayer): void {
  globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(layer))
}

export function clearLayer(): void {
  globalThis.localStorage?.removeItem(STORAGE_KEY)
}

/** Validate an import file (data/user/*.json). Throws a plain-sentence error when it is not one. */
export function parseImport(text: string, fileName: string): UserLayer {
  let data: Partial<UserImport>
  try {
    data = JSON.parse(text) as Partial<UserImport>
  } catch {
    throw new Error(`${fileName} is not a JSON file.`)
  }
  if (data.version !== 1 || typeof data.shelf !== 'object' || data.shelf === null) {
    throw new Error(`${fileName} is not a Terra Libris reading file.`)
  }
  const shelf: Record<string, ShelfEntry> = {}
  for (const [key, e] of Object.entries(data.shelf)) {
    if (e && (e.status === 'read' || e.status === 'reading' || e.status === 'to-read')) {
      shelf[key] = e.rating && e.rating >= 1 && e.rating <= 5 ? { status: e.status, rating: e.rating } : { status: e.status }
    }
  }
  return { version: 1, source: fileName, shelf, letters: data.letters }
}
