// Legend bar under the map: status and kind keys, and the Style fit chips.
const SWATCH = {
  circle: '<circle cx="7" cy="7" r="4.5"/>',
  diamond: '<path d="M7 1.5 12.5 7 7 12.5 1.5 7Z"/>',
  square: '<rect x="2.5" y="2.5" width="9" height="9"/>',
}
const swatch = (shape: keyof typeof SWATCH, cls: string, pip = false) =>
  `<svg class="swatch ${cls}" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">${SWATCH[shape]}${pip ? '<circle class="pip" cx="7" cy="7" r="1.8"/>' : ''}</svg>`

export function createLegend(el: HTMLElement, onToggle: (level: 0 | 1 | 2) => void) {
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
          <span>${swatch('circle', 'is-read')}Read</span>
          <span>${swatch('circle', 'is-other', true)}Want to read</span>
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
