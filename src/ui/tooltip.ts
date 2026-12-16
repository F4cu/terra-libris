// Hover tooltip: title, author, closest read (unread books), themes, fit level.
import type { BookData } from '../data/load.ts'
import { NO_THEME, THEME_SLOTS } from '../data/schema.ts'
import { FIT_LEVEL_LABELS } from '../model/fit.ts'
import type { Reader } from '../state/scene.ts'

const esc = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

export function createTooltip(data: BookData) {
  const { meta, cols } = data
  const el = document.createElement('div')
  el.className = 'tooltip'
  el.hidden = true
  document.body.append(el)

  return {
    show(i: number, x: number, y: number, rd: Reader) {
      if (i < 0) {
        el.hidden = true
        return
      }
      const themes: string[] = []
      for (let s = 0; s < THEME_SLOTS; s++) {
        const t = cols.themeIds[i * THEME_SLOTS + s]!
        if (t !== NO_THEME) themes.push(meta.themes[t]!.label)
      }
      const closest = !rd.isRead[i] && rd.closest[i]! >= 0 ? `<small>Closest read: <i>${esc(meta.titles[rd.closest[i]!]!)}</i></small>` : ''
      const fit = rd.isRead[i] ? 'Read' : rd.fit ? `${FIT_LEVEL_LABELS[rd.fit.levels[i]!]} fit` : ''
      el.innerHTML = `<b>${esc(meta.titles[i]!)}</b><small>${esc(meta.authors[cols.author[i]!]!)}</small>${closest}
        <small>${esc(themes.join(', '))}${fit ? ` · ${fit}` : ''}${rd.isWant[i] ? ' · want to read' : ''}</small>`
      el.hidden = false
      const w = el.offsetWidth
      el.style.left = `${Math.min(window.innerWidth - w - 8, x + 14)}px`
      el.style.top = `${Math.min(window.innerHeight - el.offsetHeight - 8, y + 14)}px`
    },
  }
}
