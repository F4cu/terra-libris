import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import {
  COLUMNS,
  createColumns,
  decodeBooks,
  encodeBooks,
  ERAS,
  FEEL_COUNT,
  FEEL_PARTS,
  KINDS,
  NO_THEME,
  PLACES,
  STORY_SHAPES,
  THEME_SLOTS,
  type BooksMeta,
} from '../src/data/schema.ts'

const ROOT = join(import.meta.dirname, '..')

describe('books.bin encoder and decoder', () => {
  it('round-trips every column', () => {
    const n = 37 // odd count, so u8 and u16 columns force alignment padding
    const cols = createColumns(n)
    let seed = 1
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (const col of COLUMNS) {
      const arr = cols[col.name]
      for (let i = 0; i < arr.length; i++) {
        const r = rnd()
        arr[i] =
          col.type === 'f32' ? Math.fround(r) :
          col.type === 'u8' ? Math.floor(r * 256) :
          col.type === 'u16' ? Math.floor(r * 65536) :
          col.type === 'i16' ? Math.floor(r * 65536) - 32768 :
          Math.floor(r * 2 ** 32)
      }
    }
    const { count, cols: back } = decodeBooks(encodeBooks(cols, n))
    assert.equal(count, n)
    for (const col of COLUMNS) assert.deepEqual(Array.from(back[col.name]), Array.from(cols[col.name]), col.name)
  })

  it('round-trips zero books', () => {
    assert.equal(decodeBooks(encodeBooks(createColumns(0), 0)).count, 0)
  })

  it('rejects a column of the wrong length', () => {
    const cols = createColumns(3)
    cols.feel = new Uint8Array(3)
    assert.throws(() => encodeBooks(cols, 3), /column feel/)
  })

  it('rejects a wrong magic, a newer version and a truncated file', () => {
    const buf = encodeBooks(createColumns(5), 5)
    const bad = buf.slice(0)
    new Uint8Array(bad)[0] = 0
    assert.throws(() => decodeBooks(bad), /not a books.bin/)
    const newer = buf.slice(0)
    new DataView(newer).setUint16(4, 99, true)
    assert.throws(() => decodeBooks(newer), /version 99/)
    assert.throws(() => decodeBooks(buf.slice(0, buf.byteLength - 8)), /truncated/)
  })
})

describe('prototype fixture (public/data)', () => {
  const { count, cols } = decodeBooks(new Uint8Array(readFileSync(join(ROOT, 'public/data/books.bin'))).buffer)
  const metaText = readFileSync(join(ROOT, 'public/data/books.meta.json'), 'utf8')
  const meta = JSON.parse(metaText) as BooksMeta

  it('holds 153 books, matching the meta file', () => {
    assert.equal(count, 153)
    assert.equal(meta.count, 153)
    assert.equal(meta.keys.length, 153)
    assert.equal(meta.titles.length, 153)
    assert.equal(new Set(meta.keys).size, 153, 'keys are unique')
  })

  it('has every tag set and in range', () => {
    for (let i = 0; i < count; i++) {
      const key = meta.keys[i]
      assert.ok(cols.kind[i]! < KINDS.length, `${key} kind`)
      for (let p = 0; p < FEEL_COUNT; p++) {
        const v = cols.feel[i * FEEL_COUNT + p]!
        assert.ok(v > 0 && v < FEEL_PARTS[p]!.values.length, `${key} feel part ${p} = ${v}`)
      }
      assert.ok(cols.place[i]! > 0 && cols.place[i]! < PLACES.length, `${key} place`)
      assert.ok(cols.era[i]! > 0 && cols.era[i]! < ERAS.length, `${key} era`)
      assert.ok(cols.storyShape[i]! > 0 && cols.storyShape[i]! < STORY_SHAPES.length, `${key} story shape`)
      assert.ok(cols.region[i]! < meta.regions.length, `${key} region`)
      assert.ok(cols.author[i]! < meta.authors.length, `${key} author`)
      const first = cols.themeIds[i * THEME_SLOTS]!
      assert.notEqual(first, NO_THEME, `${key} has a main theme`)
      assert.equal(meta.themes[first]!.region, cols.region[i], `${key} region is its main theme's region`)
      assert.ok(Number.isFinite(cols.x[i]) && Number.isFinite(cols.y[i]), `${key} position`)
    }
  })

  it('keeps personal reading data out of public/', () => {
    assert.ok(cols.rating.every((v) => v === 0), 'no ratings in books.bin')
    assert.doesNotMatch(metaText, /"(status|rating|letter|shelf|to-read|want)/i)
  })
})
