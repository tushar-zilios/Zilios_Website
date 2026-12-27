import { $, $$ } from './dom.ts'
import { theme } from './theme.ts'

/** The bar at the top: menu on small screens. Used on every page. */
export function board(): void {
  theme()
  plan()
  const button = $<HTMLButtonElement>('.menu-button')
  const nav = $('#menu')
  if (!button || !nav) return
  const set = (open: boolean) => {
    nav.classList.toggle('open', open)
    button.setAttribute('aria-expanded', String(open))
  }
  button.addEventListener('click', () => set(!nav.classList.contains('open')))
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      set(false)
      button.focus()
    }
  })
  document.addEventListener('click', (e) => {
    if (!nav.contains(e.target as Node) && !button.contains(e.target as Node)) set(false)
  })
}

/** The small plan in the bar, and its line in the phone menu, open the building in 3D. */
function plan(): void {
  for (const opener of $$('.here, .menu-map')) {
    opener.addEventListener('click', () => {
      $('#menu')?.classList.remove('open')
      $('.menu-button')?.setAttribute('aria-expanded', 'false')
      // the 3D code is fetched on the first press: show that something is coming
      opener.setAttribute('aria-busy', 'true')
      void import('./map3d.ts')
        .then((m) => m.openMap())
        .catch((e) => console.warn('The plan could not load', e))
        .finally(() => opener.removeAttribute('aria-busy'))
    })
  }
}

/** Colours the room you are reading about on the small plan in the bar. */
export function here(): void {
  const picture = $<HTMLImageElement>('.here img')
  const sections = $$('[data-in]')
  if (!picture || !sections.length) return
  const seen = new IntersectionObserver(
    (entries) => {
      const now = entries.find((e) => e.isIntersecting)?.target as HTMLElement | undefined
      if (!now) return
      // Anything without a room of its own is the hall.
      const room = ['accounts', 'tracker', 'workspace', 'zi'].includes(now.dataset.in!) ? now.dataset.in : 'hall'
      picture.src = picture.src.replace(/[a-z]+\.png$/, `${room}.png`)
    },
    { rootMargin: '-45% 0px -54% 0px' },
  )
  for (const s of sections) seen.observe(s)
}
