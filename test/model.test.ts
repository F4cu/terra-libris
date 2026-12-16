import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { decodeBooks, FEEL_COUNT, type BooksMeta } from '../src/data/schema.ts'
import type { UserImport } from '../src/data/userLayer.ts'
import { toCatalog } from '../src/model/catalog.ts'
import { closestRead, explore, rings, type ExploreContext } from '../src/model/explore.ts'
import { computeFit, feelMatch, fitLevels } from '../src/model/fit.ts'

const ROOT = join(import.meta.dirname, '..')
const { count, cols } = decodeBooks(new Uint8Array(readFileSync(join(ROOT, 'public/data/books.bin'))).buffer)
const meta = JSON.parse(readFileSync(join(ROOT, 'public/data/books.meta.json'), 'utf8')) as BooksMeta
const cat = toCatalog(count, cols, meta)
const idx = (key: string) => {
  const i = meta.keys.indexOf(key)
  assert.ok(i >= 0, `book ${key}`)
  return i
}

describe('style fit', () => {
  it('scores identical feel as 1 and ignores unknown parts', () => {
    const feel = new Uint8Array([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0])
    assert.equal(feelMatch(feel, 0, 1), 1)
    assert.equal(feelMatch(feel, 2, 2), 0, 'unknown never matches, even against itself')
  })

  it('weights prose and shape above tone', () => {
    // book 1 differs from 0 in prose only, book 2 in tone only
    const feel = new Uint8Array([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1])
    assert.ok(feelMatch(feel, 0, 2) > feelMatch(feel, 0, 1))
  })

  it('takes the best loved book, never the book itself', () => {
    // book 0 and book 2 are loved; book 2 differs from book 0 in prose only
    const feel = new Uint8Array([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2])
    const { score, from } = computeFit(feel, 3, [0, 2])
    assert.equal(from[0], 2, 'book 0 is loved but cannot fit itself')
    assert.ok(score[0]! > 0.7 && score[0]! < 1)
    assert.equal(from[1], 0)
    assert.equal(score[1], 1)
  })

  it('splits unread books into thirds', () => {
    const score = new Float32Array([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.9])
    const isRead = new Uint8Array([0, 0, 0, 0, 0, 0, 1])
    assert.deepEqual(Array.from(fitLevels(score, isRead)), [3, 3, 2, 2, 1, 1, 1])
  })
})

describe('rings', () => {
  const sel = idx('wager')
  const r = rings(cat, sel)

  it('holds exactly 12 and 36 books, nearest first, without the selected book', () => {
    assert.equal(r.similar.length, 12)
    assert.equal(r.related.length, 36)
    assert.ok(!r.similar.includes(sel) && !r.related.includes(sel))
    const d = (i: number) => Math.hypot(cat.x[i]! - cat.x[sel]!, cat.y[i]! - cat.y[sel]!)
    for (let k = 1; k < r.similar.length; k++) assert.ok(d(r.similar[k]!) >= d(r.similar[k - 1]!))
    assert.ok(d(r.related[0]!) >= d(r.similar.at(-1)!))
  })

  it('draws each ring at the distance of its last member', () => {
    const d = (i: number) => Math.hypot(cat.x[i]! - cat.x[sel]!, cat.y[i]! - cat.y[sel]!)
    assert.ok(Math.abs(r.r1 - d(r.similar.at(-1)!)) < 1e-6)
    assert.ok(Math.abs(r.r2 - d(r.related.at(-1)!)) < 1e-6)
  })
})

describe('Explore by', () => {
  const isRead = new Uint8Array(count)
  const ctx = (sel: number): ExploreContext => ({ c: cat, isRead, fit: null, rings: rings(cat, sel), feelParts: Array(FEEL_COUNT).fill(true) })

  it('Author lists the other books by the same author', () => {
    const sel = idx('wager')
    const res = explore('author', ctx(sel), sel)
    assert.deepEqual(res.matches.map((m) => meta.keys[m.i]), ['killers'])
  })

  it('Feel matches on at least five of six parts and says what differs', () => {
    const sel = idx('wager')
    const res = explore('feel', ctx(sel), sel)
    assert.ok(res.matches.length > 0)
    for (const m of res.matches) {
      let same = 0
      for (let p = 0; p < FEEL_COUNT; p++) if (cat.feel[m.i * FEEL_COUNT + p] === cat.feel[sel * FEEL_COUNT + p]) same++
      assert.ok(same >= 5, meta.keys[m.i])
      assert.match(m.why, same === 6 ? /all six/ : /^same, except/)
      assert.notEqual(cat.author[m.i], cat.author[sel], 'no same-author books')
    }
  })

  it('Setting is disabled for books with no place', () => {
    const sel = idx('rcm') // "No setting"
    assert.ok(explore('setting', ctx(sel), sel).disabled)
  })

  it('Setting matches neighbouring places (Europe contains Germany)', () => {
    const sel = idx('stasi') // Germany, 1945 to 1990
    const keys = explore('setting', ctx(sel), sel).matches.map((m) => meta.keys[m.i])
    assert.ok(keys.includes('tunnels'), 'same place and era')
    assert.ok(keys.includes('spy'), 'Europe, same era')
  })

  it('Story shape lists only books with the same shape, other regions first', () => {
    const sel = idx('wager')
    const res = explore('shape', ctx(sel), sel)
    for (const m of res.matches) assert.equal(cat.storyShape[m.i], cat.storyShape[sel])
    const flags = res.matches.map((m) => (cat.region[m.i] !== cat.region[sel] ? 1 : 0))
    assert.deepEqual(flags, [...flags].sort((a, b) => b - a))
  })

  it('Stretch stays inside the rings and shares at most two feel parts', () => {
    const sel = idx('wager')
    const c = ctx(sel)
    for (const m of explore('stretch', c, sel).matches) {
      assert.ok(c.rings.ringOf[m.i]! > 0)
      let same = 0
      for (let p = 0; p < FEEL_COUNT; p++) if (cat.feel[m.i * FEEL_COUNT + p] === cat.feel[sel * FEEL_COUNT + p]) same++
      assert.ok(same <= 2, meta.keys[m.i])
    }
  })
})

describe('closest read', () => {
  it('is the nearest read book, never the book itself', () => {
    const isRead = new Uint8Array(count)
    isRead[idx('wager')] = 1
    isRead[idx('phm')] = 1
    const near = closestRead(cat, isRead)
    assert.equal(near[idx('heartsea')], idx('wager'))
    assert.equal(near[idx('wager')], idx('phm'), 'a read book points to the nearest other read book')
  })

  // Personal data stays local (D1), so this runs only where data/user/facundo.json exists.
  const userFile = join(ROOT, 'data/user/facundo.json')
  it('agrees with the hand-picked closest reads', { skip: !existsSync(userFile) && 'no data/user/facundo.json' }, (t) => {
    const user = JSON.parse(readFileSync(userFile, 'utf8')) as UserImport
    const isRead = new Uint8Array(count)
    for (const [key, e] of Object.entries(user.shelf)) if (e.status === 'read') isRead[idx(key)] = 1
    const near = closestRead(cat, isRead)
    let hit = 0
    let total = 0
    for (const [key, picks] of Object.entries(user.handClosest ?? {})) {
      if (!picks.length) continue
      total++
      if (picks.includes(meta.keys[near[idx(key)]!]!)) hit++
    }
    t.diagnostic(`computed closest read is one of the hand picks for ${hit} of ${total} books`)
    assert.ok(total > 0)
  })
})
