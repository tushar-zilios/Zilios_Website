import { $, $$ } from '../dom.ts'

/** A guest waits outside the Pod until the host decides. */
export function lobby(root: HTMLElement): void {
  const knock = $('.lob-knock', root)!
  const guest = $('.lob-guest', root)!
  const say = $('.lob-say', root)!
  for (const b of $$<HTMLButtonElement>('[data-let]', root)) {
    b.addEventListener('click', () => {
      const yes = b.dataset.let === 'yes'
      root.dataset.guest = yes ? 'in' : 'away'
      guest.hidden = !yes
      knock.hidden = true
      say.hidden = false
      say.textContent = yes ? 'Leena is in.' : 'Leena was turned away and cannot see or hear the room.'
      say.tabIndex = -1
      say.focus({ preventScroll: true })
    })
  }
}
