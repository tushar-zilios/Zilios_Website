import { $, still } from '../dom.ts'

/** The in-and-out board: Meera has not clocked in yet, and the visitor does it for her. */
export function clockin(root: HTMLElement): void {
  const button = $<HTMLButtonElement>('.clock-btn', root)!
  const plate = $('.meera', root)!
  const where = $('.meera .plate-why', root)!
  const count = $('.in-count', root)!
  let isIn = false

  const toggle = () => {
    const before = plate.getBoundingClientRect().left
    isIn = !isIn
    plate.classList.toggle('is-in', isIn)
    plate.classList.toggle('is-out', !isIn)
    where.textContent = isIn ? 'Clocked in, 9:04 AM' : 'Not in yet'
    count.textContent = isIn ? 'Three in, one at home, one on leave.' : 'Two in, one at home, one on leave. Meera is not in yet.'
    button.innerHTML = isIn ? 'Undo that' : 'Clock in <kbd>Alt I</kbd>'
    if (still.matches) return
    const by = before - plate.getBoundingClientRect().left
    plate.animate([{ transform: `translateX(${by}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(0.3, 1.3, 0.5, 1)' })
  }
  button.addEventListener('click', toggle)
  addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.code !== 'KeyI') return
    const r = root.getBoundingClientRect()
    if (r.bottom < 0 || r.top > innerHeight) return
    e.preventDefault()
    if (!isIn) toggle()
  })
}
