/**
 * Light and dark. The head of each page sets data-theme before anything is drawn
 * (site/partials.ts); this keeps the switches, the browser bar and the 3D plan in step.
 */
const KEY = 'zef-theme'
const root = document.documentElement
const system = matchMedia('(prefers-color-scheme: dark)')

export const isDark = () => root.dataset.theme === 'dark'

function stored(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

function paint(dark: boolean): void {
  root.dataset.theme = dark ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#1c1e25' : '#ffffff')
  for (const b of document.querySelectorAll('.theme, .menu-theme')) {
    b.setAttribute('aria-pressed', String(dark))
    const label = dark ? 'Switch to light mode' : 'Switch to dark mode'
    if (b.classList.contains('menu-theme')) b.textContent = dark ? 'Light mode' : 'Dark mode'
    else {
      b.setAttribute('aria-label', label)
      b.setAttribute('title', label)
    }
  }
  document.dispatchEvent(new CustomEvent('zef:theme', { detail: { dark } }))
}

export function setDark(dark: boolean): void {
  try {
    localStorage.setItem(KEY, dark ? 'dark' : 'light')
  } catch {
    // private windows: the choice lasts for this page
  }
  paint(dark)
}

export function theme(): void {
  for (const b of document.querySelectorAll('.theme, .menu-theme')) b.addEventListener('click', () => setDark(!isDark()))
  // Until someone chooses, the page follows the device.
  system.addEventListener('change', () => {
    if (!stored()) paint(system.matches)
  })
  // A choice made in another tab, or before coming back to this page.
  addEventListener('storage', (e) => {
    if (e.key === KEY && e.newValue) paint(e.newValue === 'dark')
  })
  addEventListener('pageshow', () => paint(stored() ? stored() === 'dark' : system.matches))
  paint(isDark())
}
