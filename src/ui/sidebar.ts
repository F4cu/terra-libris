// The sidebar: start from your shelf, or the selected book, Explore by chips and one list.
// Rendered as HTML from the scene on every change; clicks are delegated through data attributes.
import type { BookData } from '../data/load.ts'
import { ERAS, FEEL_COUNT, FEEL_PARTS, PLACES, STORY_SHAPES } from '../data/schema.ts'
import type { UserLayer } from '../data/userLayer.ts'
import { CHIPS, type ChipId } from '../model/explore.ts'
import { FIT_LEVEL_LABELS } from '../model/fit.ts'
import type { Reader, Scene } from '../state/scene.ts'

export interface SidebarActions {
  select(i: number): void
  jump(pos: number): void
  back(): void
  chip(id: ChipId): void
  ring(which: 1 | 2): void
  toggleWant(i: number): void
  showHidden(): void
  importFile(file: File): void
  forget(): void
}

export interface SidebarInput {
  data: BookData
  scene: Scene
  reader: Reader
  trail: number[]
  user: UserLayer
  /** Error from the last import, shown once. */
  importError: string
}

const esc = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

export function createSidebar(el: HTMLElement, data: BookData, act: SidebarActions) {
  const { meta, cols } = data
  const file = document.createElement('input')
  file.type = 'file'
  file.accept = '.json,application/json'
  file.hidden = true
  document.body.append(file)
  file.addEventListener('change', () => {
    const f = file.files?.[0]
    if (f) act.importFile(f)
    file.value = ''
  })

  el.addEventListener('click', (e) => {
    const t = (e.target as Element).closest<HTMLElement>('[data-book],[data-crumb],[data-chip],[data-ring],[data-action]')
    if (!t) return
    const d = t.dataset
    if (d.book !== undefined) act.select(Number(d.book))
    else if (d.crumb !== undefined) act.jump(Number(d.crumb))
    else if (d.chip !== undefined) act.chip(d.chip as ChipId)
    else if (d.ring !== undefined) act.ring(d.ring === '2' ? 2 : 1)
    else if (d.action === 'back') act.back()
    else if (d.action === 'want') act.toggleWant(Number(d.i))
    else if (d.action === 'show-hidden') act.showHidden()
    else if (d.action === 'import') file.click()
    else if (d.action === 'forget') act.forget()
  })

  const title = (i: number) => esc(meta.titles[i]!)
  const author = (i: number) => esc(meta.authors[cols.author[i]!]!)
  const hue = (i: number) => `var(--${meta.regions[cols.region[i]!]!.hue})`
  const bookButton = (i: number, inner = `<i>${title(i)}</i>`) => `<button class="link" data-book="${i}">${inner}</button>`

  function status(i: number, rd: Reader): string {
    if (rd.isRead[i]) return 'read'
    const level = rd.fit ? `${FIT_LEVEL_LABELS[rd.fit.levels[i]!]!.toLowerCase()} fit` : ''
    return [level, rd.isWant[i] ? 'want to read' : ''].filter(Boolean).join(' · ')
  }

  function start(input: SidebarInput): string {
    const { reader: rd, user } = input
    const read: number[] = []
    for (let i = 0; i < data.count; i++) if (rd.isRead[i]) read.push(i)
    read.sort((a, b) => rd.rating[b]! - rd.rating[a]! || meta.titles[a]!.localeCompare(meta.titles[b]!))
    const body = read.length
      ? `<h2 class="side-title">Start from a book you have read</h2>
         <p class="hint">Your ${read.length} read books, best rated first. Or click any book on the map.</p>
         <ul class="book-list">${read
           .map((i) => `<li><span class="dot" style="background:${hue(i)}"></span>${bookButton(i)}<small>${author(i)}${rd.rating[i] ? ` · ${rd.rating[i]} stars` : ''}</small></li>`)
           .join('')}</ul>`
      : `<h2 class="side-title">Start from a book you have read</h2>
         <p class="hint">No reading data on this device yet. Import your reading file to see your read books, closest reads and style fit. It stays in this browser.</p>
         <p><button class="btn" data-action="import">Import reading file</button></p>
         <p class="hint">Or click any book on the map to explore from it.</p>`
    // with no data the body already offers the import button; show only an import error then
    const empty = !Object.keys(user.shelf).length
    const err = input.importError ? `<p class="error" role="alert">${esc(input.importError)}</p>` : ''
    return body + (empty ? err : footer(user, input.importError))
  }

  function footer(user: UserLayer, error: string): string {
    const n = Object.keys(user.shelf).length
    const err = error ? `<p class="error" role="alert">${esc(error)}</p>` : ''
    if (!n)
      return `${err}<p class="side-footer">No reading data in this browser, so no book shows as read.
        <button class="link" data-action="import">Import reading file</button></p>`
    return `${err}<p class="side-footer">Reading data: ${n} books${user.source ? ` from ${esc(user.source)}` : ''}.
      <button class="link" data-action="import">Replace</button> · <button class="link" data-action="forget">Remove</button></p>`
  }

  function crumbs(trail: number[]): string {
    if (!trail.length) return ''
    const parts = trail.map((i, k) => (k === trail.length - 1 ? `<span>${title(i)}</span>` : `<button class="link" data-crumb="${k}">${title(i)}</button>`))
    // long trails keep the first book and the last two
    const shown = parts.length > 4 ? [parts[0], '…', ...parts.slice(-2)] : parts
    return `<nav class="trail" aria-label="Your path"><button class="btn btn-small" data-action="back">‹ Back</button>
      <span class="crumbs">From ${shown.join(' › ')}</span></nav>`
  }

  function selected(input: SidebarInput): string {
    const { scene: s, reader: rd } = input
    const i = s.sel
    const feel = Array.from({ length: FEEL_COUNT }, (_, p) => FEEL_PARTS[p]!.values[cols.feel[i * FEEL_COUNT + p]!]?.label).join(', ')
    const shelf = rd.isRead[i] ? `Read${rd.rating[i] ? `, rated ${rd.rating[i]} stars` : ''}` : rd.isWant[i] ? 'On your Want to read list' : 'Not on your shelf'
    const want = rd.isRead[i]
      ? ''
      : `<button class="btn want" data-action="want" data-i="${i}" aria-pressed="${rd.isWant[i] ? 'true' : 'false'}">${rd.isWant[i] ? 'On Want to read' : 'Want to read'}</button>`
    const closest = !rd.isRead[i] && rd.closest[i]! >= 0 ? `<p class="closest">Closest read: ${bookButton(rd.closest[i]!)}</p>` : ''
    let fit: string
    if (rd.isRead[i]) fit = 'You have read it.'
    else if (rd.fit) {
      const from = rd.fit.from[i]!
      fit = `${FIT_LEVEL_LABELS[rd.fit.levels[i]!]} fit, ${Math.round(rd.fit.score[i]! * 100)}%${from >= 0 ? `, told most like ${bookButton(from)}` : ''}`
    } else fit = 'Import your ratings to see it.'
    return `<section class="selected">
      <h2 class="side-title">${title(i)}</h2>
      <p class="by">${author(i)} · <span class="muted">${shelf}</span></p>
      ${want}${closest}
      <dl class="facts">
        <dt>Feel</dt><dd>${esc(feel)}</dd>
        <dt>Setting</dt><dd>${esc(PLACES[cols.place[i]!]!.label)}, ${esc(ERAS[cols.era[i]!]!.label)}</dd>
        <dt>Story shape</dt><dd>${esc(STORY_SHAPES[cols.storyShape[i]!]!.label)}</dd>
        <dt>Style fit</dt><dd>${fit}</dd>
      </dl></section>`
  }

  function explore(s: Scene): string {
    const chips = CHIPS.map((c) => {
      const off = s.disabled[c.id]
      return `<button class="chip" data-chip="${c.id}" aria-pressed="${s.chip === c.id}"${off ? ` disabled title="${esc(off)}"` : ''}>${c.label}</button>`
    }).join('')
    const reasons = Object.values(s.disabled)
    return `<hr class="divider"><h3 class="label">Explore by <small>(one at a time)</small></h3>
      <div class="chips" role="group" aria-label="Explore by">${chips}</div>
      ${reasons.length ? `<p class="hint">${reasons.map(esc).join(' ')}</p>` : ''}`
  }

  function list(s: Scene, rd: Reader): string {
    const l = s.list
    if (!l) return ''
    const ringSwitch =
      l.kind === 'ring'
        ? `<div class="chips ring-switch" role="group" aria-label="Ring">
            <button class="chip" data-ring="1" aria-pressed="${l.heading.startsWith('Similar')}">Similar ${s.rings!.similar.length}</button>
            <button class="chip" data-ring="2" aria-pressed="${l.heading.startsWith('Related')}">Related ${s.rings!.related.length}</button></div>`
        : ''
    let empty = ''
    if (!l.items.length) {
      if (l.total && l.canShowHidden) {
        empty = `<p class="hint">All ${l.total} are ${l.hiddenLevels.join(' or ')} fit. <button class="link" data-action="show-hidden">Show them</button></p>`
      } else if (l.total) empty = `<p class="hint">All ${l.total} are hidden by the Style fit filter.</p>`
      else empty = `<p class="hint">${esc(l.empty ?? '')}</p>`
    }
    const items = l.items
      .map(
        (it) => `<li><span class="dot" style="background:${hue(it.i)}"></span>${bookButton(it.i)}
          <small>${esc(it.why)}${status(it.i, rd) ? ` · ${status(it.i, rd)}` : ''}</small></li>`,
      )
      .join('')
    return `${ringSwitch}<h3 class="list-head">${esc(l.heading)} <small>${l.items.length}</small></h3>
      ${l.note ? `<p class="hint">${esc(l.note)}</p>` : ''}
      ${l.hidden && l.items.length ? `<p class="hint">${l.hidden} hidden by the Style fit filter.</p>` : ''}
      ${empty}<ul class="book-list">${items}</ul>
      <p class="hint">${s.chip ? 'Click the active chip again to list the ring books.' : 'Click a ring on the map to list its books.'} Click a book to move there.</p>`
  }

  let lastSel = -2
  return {
    render(input: SidebarInput) {
      const moved = input.scene.sel !== lastSel
      lastSel = input.scene.sel
      const focused = document.activeElement instanceof HTMLElement && el.contains(document.activeElement) ? focusKey(document.activeElement) : ''
      el.innerHTML = input.scene.sel < 0 ? start(input) : crumbs(input.trail) + selected(input) + explore(input.scene) + list(input.scene, input.reader) + footer(input.user, input.importError)
      if (moved) {
        // a new book: start at the top, with focus on its title for keyboard and screen reader users
        el.scrollTop = 0
        el.querySelector<HTMLElement>('.side-title')?.setAttribute('tabindex', '-1')
        if (focused) el.querySelector<HTMLElement>('.side-title')?.focus({ preventScroll: true })
      } else if (focused) el.querySelector<HTMLElement>(focused)?.focus()
    },
  }
}

/** A selector for the focused control, so keyboard focus survives a re-render. */
function focusKey(node: HTMLElement): string {
  for (const a of ['data-chip', 'data-ring', 'data-action', 'data-crumb', 'data-book']) {
    const v = node.getAttribute(a)
    if (v !== null) return `[${a}="${CSS.escape(v)}"]`
  }
  return ''
}
