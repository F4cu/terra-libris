import '@fontsource/newsreader/400.css'
import '@fontsource/newsreader/400-italic.css'
import '@fontsource/newsreader/600.css'
import '@fontsource/ibm-plex-sans/400.css'
import '@fontsource/ibm-plex-sans/500.css'
import '@fontsource/ibm-plex-mono/400.css'
import './styles/tokens.css'
import './styles/base.css'
import { loadBooks } from './data/load.ts'
import { clearLayer, emptyLayer, parseImport, type UserLayer } from './data/userLayer.ts'
import { createMap } from './map/view.ts'
import { readPalette } from './map/palette.ts'
import { toCatalog } from './model/catalog.ts'
import { buildReader, buildScene, lovedBooks, type Reader, type Scene } from './state/scene.ts'
import { $chip, $fitOn, $ringList, $showHidden, $trail, $user, back, clearSelection, initTrail, jumpTo, selectBook, setUser } from './state/store.ts'
import { createLegend } from './ui/legend.ts'
import { createSidebar } from './ui/sidebar.ts'
import { createTooltip } from './ui/tooltip.ts'
import { bubblesInWorker, fitInWorker, type FitData } from './worker/client.ts'

async function boot() {
  const data = await loadBooks()
  await document.fonts.ready
  const cat = toCatalog(data.count, data.cols, data.meta)
  const palette = readPalette(data.meta.regions)
  initTrail(data.meta.keys)
  if (import.meta.env.DEV) await loadDevDefault()

  let fit: FitData | null = null
  let reader: Reader = buildReader(data, cat, $user.get(), null)
  let scene: Scene
  let importError = ''
  let pending = false

  const tooltip = createTooltip(data)
  const map = createMap(document.querySelector<HTMLElement>('#map')!, data, palette, {
    select: (i) => selectBook(i),
    ring: (which) => {
      $chip.set(null)
      $ringList.set(which)
    },
    clear: () => clearSelection(),
    hover: (i, x, y) => tooltip.show(i, x, y, reader),
  })
  const legend = createLegend(document.querySelector<HTMLElement>('#legend')!, data.meta.regions.map((r) => r.hue), (k) => {
    const next = [...$fitOn.get()] as [boolean, boolean, boolean]
    next[k] = !next[k]
    $fitOn.set(next)
  })
  const sidebar = createSidebar(document.querySelector<HTMLElement>('#sidebar')!, data, {
    select: (i) => selectBook(i),
    jump: (pos) => jumpTo(pos),
    back: () => back(),
    chip: (id) => {
      $showHidden.set(false)
      $chip.set($chip.get() === id ? null : id)
    },
    ring: (which) => {
      $chip.set(null)
      $ringList.set(which)
    },
    toggleWant: (i) => {
      const layer = $user.get()
      const key = data.meta.keys[i]!
      const shelf = { ...layer.shelf }
      if (shelf[key]?.status === 'to-read') delete shelf[key]
      else shelf[key] = { status: 'to-read' }
      setUser({ ...layer, shelf })
    },
    showHidden: () => $showHidden.set(true),
    importFile: async (file) => {
      try {
        setUser(parseImport(await file.text(), file.name))
        importError = ''
      } catch (err) {
        importError = err instanceof Error ? err.message : String(err)
        update()
      }
    },
    forget: () => {
      if (!confirm('Remove your reading data from this browser?')) return
      clearLayer()
      $user.set(emptyLayer())
    },
  })

  function update() {
    if (pending) return
    pending = true
    queueMicrotask(() => {
      pending = false
      scene = buildScene({
        data,
        cat,
        reader,
        trail: $trail.get(),
        chip: $chip.get(),
        ringList: $ringList.get(),
        fitOn: $fitOn.get(),
        showHidden: $showHidden.get(),
      })
      map.render(scene, reader)
      sidebar.render({ data, scene, reader, trail: $trail.get(), user: $user.get(), importError })
      legend.render($fitOn.get(), !!reader.fit)
    })
  }

  // fit depends only on what is read and how it is rated; Want to read changes skip the worker
  let fitKey = ''
  async function onUser(layer: UserLayer) {
    const loved = lovedBooks(data, layer)
    const key = data.meta.keys.map((k) => `${layer.shelf[k]?.status === 'read' ? 1 : 0}${layer.shelf[k]?.rating ?? 0}`).join('')
    if (key !== fitKey) {
      fitKey = key
      const base = buildReader(data, cat, layer, null)
      fit = loved.length ? await fitInWorker(data, loved, base.isRead) : null
    }
    reader = buildReader(data, cat, layer, fit)
    update()
  }

  for (const store of [$trail, $chip, $ringList, $fitOn, $showHidden]) store.listen(update)
  $user.listen((layer) => void onUser(layer))
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') clearSelection()
  })

  void bubblesInWorker(data, map.extent).then((b) => map.setBubbles(b))
  await onUser($user.get())
}

/**
 * Prototyping default: on the dev server only, a browser with no reading data starts from
 * data/user/goodreads.json (npm run data:goodreads). It is not saved to localStorage, so Import and
 * Remove still work. The file is gitignored, and the glob sits behind import.meta.env.DEV, so it never
 * reaches a build or the deployed site.
 */
async function loadDevDefault() {
  if (Object.keys($user.get().shelf).length) return
  const files = import.meta.glob<string>('/data/user/goodreads.json', { query: '?raw', import: 'default' })
  const load = files['/data/user/goodreads.json']
  if (load) $user.set(parseImport(await load(), 'goodreads.json'))
}

boot().catch((err) => {
  console.error('Terra Libris failed to start', err)
  document.querySelector('#sidebar')!.textContent = 'The book data failed to load. Reload the page to try again.'
})
