// Legend bar under the map: status and kind keys, and the Style fit chips.
const SWATCH = {
  circle: '<circle cx="7" cy="7" r="4.5"/>',
  diamond: '<path d="M7 1.5 12.5 7 7 12.5 1.5 7Z"/>',
  square: '<rect x="2.5" y="2.5" width="9" height="9"/>',
}
const swatch = (shape: keyof typeof SWATCH, cls: string) =>
  `<svg class="swatch ${cls}" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">${SWATCH[shape]}</svg>`

/** Read books take their region's colour: the key shows them as a dot split across the region hues. */
function readSwatch(hues: readonly string[]) {
  const n = hues.length || 1
  const slices = hues
    .map((h, k) => {
      const a0 = (k / n) * 2 * Math.PI - Math.PI / 2
      const a1 = ((k + 1) / n) * 2 * Math.PI - Math.PI / 2
      const p = (a: number) => `${(7 + 5 * Math.cos(a)).toFixed(2)} ${(7 + 5 * Math.sin(a)).toFixed(2)}`
      return `<path d="M7 7L${p(a0)}A5 5 0 0 1 ${p(a1)}Z" style="fill:var(--${h})"/>`
    })
    .join('')
  return `<svg class="swatch" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">${slices}</svg>`
}

export function createLegend(el: HTMLElement, regionHues: readonly string[], onToggle: (level: 0 | 1 | 2) => void) {
  el.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('[data-level]')
    if (b && !b.disabled) onToggle(Number(b.dataset.level) as 0 | 1 | 2)
  })
  return {
    render(fitOn: readonly boolean[], hasFit: boolean) {
      const chips = ['High', 'Medium', 'Low']
        .map(
          (label, k) =>
            `<button class="chip" data-level="${k}" aria-pressed="${fitOn[k]}"${hasFit ? '' : ' disabled title="Import your ratings to see style fit."'}>${label}</button>`,
        )
        .join('')
      el.innerHTML = `<div class="key">
          <span title="Filled with the colour of its region">${readSwatch(regionHues)}Read</span>
          <span>${swatch('circle', 'is-want')}Want to read</span>
          <span>${swatch('circle', 'is-other')}Other</span>
          <span class="key-gap">${swatch('circle', 'is-shape')}Factual</span>
          <span>${swatch('diamond', 'is-shape')}Sci-fi</span>
          <span>${swatch('square', 'is-shape')}Novel</span>
        </div>
        <div class="fit" role="group" aria-labelledby="fit-label">
          <span id="fit-label" title="How closely a book is told like the books you loved. Each level is a third of the books you have not read. Read books always show.">Style fit</span>
          <div class="chips">${chips}</div>
        </div>`
    },
  }
}
