// The user layer: personal reading data. Never in public/ or git (docs/ARCHITECTURE.md, D1).
// M1 defines the import file shape only; loading, localStorage and settings arrive in M2 and M3.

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
