import { $, $$, el, icon, still } from '../dom.ts'

interface Turn {
  ask: string
  steps: string[]
  /** Set when ZI has to stop and wait for a person. */
  confirm?: { what: string; yes: string; no: string }
  answer?: string
}

const turns: Record<string, Turn> = {
  find: {
    ask: 'What is holding up the Kaveri project?',
    steps: ['Found the project “Kaveri office fit-out”', 'Listed its open tasks'],
    answer: '“Cut the seat covers” is Blocked. “Confirm the fabric” is still in review with Asha and is due today.',
  },
  make: {
    ask: 'Create a task to photograph the room on Monday and give it to Asha',
    steps: ['Found Asha on your team', 'Created “Photograph the room”', 'Assigned it to Asha, due Mon 11 Jan'],
    answer: 'Done. “Photograph the room” is on Asha’s list for Monday 11 January.',
  },
  remove: {
    ask: 'Delete the old layout task for Harbour Cafe',
    steps: ['Found “Harbour Cafe layout, first try”'],
    confirm: {
      what: 'Delete the task “Harbour Cafe layout, first try”',
      yes: 'Deleted. Nothing else was changed.',
      no: 'Left as it was. Nothing was changed.',
    },
  },
}

export function ask(root: HTMLElement): void {
  const picks = $$<HTMLButtonElement>('[data-ask]', root)
  const log = $('.zi-log', root)!
  let run = 0

  const wait = (ms: number) => new Promise((r) => setTimeout(r, still.matches ? 0 : ms))
  const step = (text: string) => {
    const li = el('li', '', `<i>${icon('check')}</i>${text}<span>Done</span>`)
    if (!still.matches) li.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' })
    return li
  }

  async function play(key: string): Promise<void> {
    const mine = ++run
    const t = turns[key]
    for (const p of picks) p.setAttribute('aria-pressed', String(p.dataset.ask === key))
    const steps = el('ul', 'zi-steps')
    log.replaceChildren(el('p', 'zi-ask', t.ask), steps)
    for (const s of t.steps) {
      await wait(420)
      if (mine !== run) return
      steps.append(step(s))
    }
    await wait(420)
    if (mine !== run) return
    if (t.confirm) {
      const c = t.confirm
      const box = el('div', 'zi-confirm', `<p><b>Needs confirmation</b>${c.what}</p>`)
      const yes = el('button', 'btn btn-gold', 'Confirm')
      const no = el('button', 'btn btn-line', 'Cancel')
      yes.type = no.type = 'button'
      const end = (text: string) => {
        const p = el('p', 'zi-answer', text)
        p.tabIndex = -1
        box.replaceWith(p)
        p.focus({ preventScroll: true })
      }
      yes.addEventListener('click', () => end(c.yes))
      no.addEventListener('click', () => end(c.no))
      const row = el('div', 'zi-do')
      row.append(yes, no)
      box.append(row)
      log.append(box)
    }
    if (t.answer) log.append(el('p', 'zi-answer', t.answer))
  }

  for (const p of picks) p.addEventListener('click', () => void play(p.dataset.ask!))
  void play('remove')
}
