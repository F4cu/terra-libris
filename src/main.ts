import '@fontsource/newsreader/400.css'
import '@fontsource/newsreader/600.css'
import '@fontsource/ibm-plex-sans/400.css'
import '@fontsource/ibm-plex-mono/400.css'
import './styles/tokens.css'
import './styles/base.css'
import { describeBook, loadBooks } from './data/load.ts'

// M0 skeleton: a paper-coloured 2D canvas. See docs/ARCHITECTURE.md section 7 for M1 onwards.
const canvas = document.querySelector<HTMLCanvasElement>('#map')!
const ctx = canvas.getContext('2d')!

function resize() {
  const dpr = Math.min(window.devicePixelRatio, 2)
  canvas.width = Math.round(window.innerWidth * dpr)
  canvas.height = Math.round(window.innerHeight * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim() || '#F4EFE6'
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight)
}
window.addEventListener('resize', resize)
resize()

// M1: load the book fixture and log it. The map view arrives in M2.
loadBooks()
  .then((data) => {
    const books = Array.from({ length: data.count }, (_, i) => describeBook(data, i))
    console.info(`Terra Libris: ${data.count} books loaded`)
    console.table(books.map(({ title, author, kind, region, place, era, storyShape }) => ({ title, author, kind, region, place, era, storyShape })))
    console.info('First book in full:', books[0])
  })
  .catch((err) => console.error('Terra Libris: book data failed to load', err))
