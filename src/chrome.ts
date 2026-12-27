import { $, $$ } from './dom.ts'

/** The bar at the top: menu on small screens. Used on every page. */
export function board(): void {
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

/** Fills the room you are reading about on the small plan in the bar. */
export function here(): void {
  const rooms = $$('.here i')
  const sections = $$('[data-in]')
  if (!rooms.length || !sections.length) return
  const seen = new IntersectionObserver(
    (entries) => {
      const now = entries.find((e) => e.isIntersecting)?.target as HTMLElement | undefined
      if (!now) return
      for (const r of rooms) r.classList.toggle('on', r.classList.contains(`in-${now.dataset.in}`))
    },
    { rootMargin: '-45% 0px -54% 0px' },
  )
  for (const s of sections) seen.observe(s)
}
