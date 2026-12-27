import { $, el, still } from '../dom.ts'

type Layer = 'zef' | 'google' | 'leave' | 'wfh' | 'birthday' | 'anniversary' | 'shift' | 'milestone' | 'holiday'

/** The nine calendar sources that work in Zef today, in the order of its filter. */
const layers: [id: Layer, label: string, colour: string][] = [
  ['zef', 'Zef events', '#8a6424'],
  ['google', 'Google Calendar', '#2f5d9b'],
  ['leave', 'Leave', '#1c7d5b'],
  ['wfh', 'Work from home', '#1d6a78'],
  ['birthday', 'Birthdays', '#b0386d'],
  ['anniversary', 'Work anniversaries', '#7b4aa0'],
  ['shift', 'Shifts', '#5b5148'],
  ['milestone', 'HR milestones', '#a8452f'],
  ['holiday', 'Holidays', '#8a1f1f'],
]

interface Item {
  layer: Layer
  day: number
  span?: number
  time?: string
  text: string
}

/** Monday 25 to Friday 29 January 2027. */
const items: Item[] = [
  { layer: 'holiday', day: 2, text: 'Republic Day' },
  { layer: 'leave', day: 4, span: 2, text: 'Kabir on leave' },
  { layer: 'wfh', day: 1, text: 'Ben works from home' },
  { layer: 'birthday', day: 3, text: 'Meera’s birthday' },
  { layer: 'anniversary', day: 5, text: 'Asha, 4 years here' },
  { layer: 'milestone', day: 4, text: 'Dev, probation review' },
  { layer: 'shift', day: 1, text: 'Meera, morning shift' },
  { layer: 'shift', day: 3, text: 'Meera, general shift' },
  { layer: 'zef', day: 1, time: '9:15', text: 'Stand-up' },
  { layer: 'zef', day: 3, time: '16:00', text: 'Harbour Cafe review' },
  { layer: 'zef', day: 4, time: '11:00', text: 'Sprint planning' },
  { layer: 'google', day: 5, time: '10:00', text: 'School meeting' },
]

export function week(root: HTMLElement): void {
  const toggles = $('.layers', root)!
  const grid = $('.days', root)!
  const say = $('.week-say', root)!
  const on = new Set<Layer>(['zef'])
  const colour = Object.fromEntries(layers.map(([id, , c]) => [id, c]))

  ;['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].forEach((d, i) => {
    const head = el('div', 'day-head', `${d}<b>${25 + i}</b>`)
    head.style.gridColumn = String(i + 1)
    grid.append(head)
    const back = el('div', 'day-back')
    back.style.gridColumn = String(i + 1)
    grid.append(back)
  })

  // All-day entries first, then by the clock, each in the first free row of the days it covers.
  const taken: boolean[][] = [[], [], [], [], [], []]
  const nodes = items.map((it) => {
    const node = el('div', `ev${it.time ? ' timed' : ''}`, it.time ? `<time>${it.time}</time>${it.text}` : it.text)
    node.style.setProperty('--c', colour[it.layer])
    grid.append(node)
    return node
  })
  function place(): void {
    taken.forEach((t) => (t.length = 0))
    items.forEach((it, i) => {
      const shown = on.has(it.layer)
      nodes[i].hidden = !shown
      if (!shown) return
      const span = it.span ?? 1
      const days = Array.from({ length: span }, (_, k) => it.day + k)
      let row = 0
      while (days.some((d) => taken[d][row])) row++
      days.forEach((d) => (taken[d][row] = true))
      nodes[i].style.gridArea = `${row + 2} / ${it.day} / auto / span ${span}`
    })
  }

  for (const [id, label, c] of layers) {
    const box = el('label', 'check layer', `<input type="checkbox"${on.has(id) ? ' checked' : ''}><i></i>${label}`)
    box.style.setProperty('--c', c)
    const input = $<HTMLInputElement>('input', box)!
    input.addEventListener('change', () => {
      const before = nodes.map((n) => (n.hidden ? null : n.getBoundingClientRect()))
      if (input.checked) on.add(id)
      else on.delete(id)
      place()
      tell()
      if (still.matches) return
      nodes.forEach((n, i) => {
        if (n.hidden) return
        const was = before[i]
        const now = n.getBoundingClientRect()
        if (!was) n.animate([{ opacity: 0, transform: 'scale(0.92)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' })
        else if (was.top !== now.top) n.animate([{ transform: `translateY(${was.top - now.top}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' })
      })
    })
    toggles.append(box)
  }

  function tell(): void {
    const has = (l: Layer) => on.has(l)
    say.textContent = !on.size
      ? 'Nothing is switched on, so the week looks free. It is not.'
      : has('holiday') && has('leave')
        ? 'Now you can see it: Tuesday is a holiday and Kabir is away from Thursday, so Wednesday is the day to meet.'
        : has('leave')
          ? 'Kabir is on leave from Thursday, so sprint planning needs another day.'
          : has('holiday')
            ? 'Tuesday is Republic Day. The week has four working days.'
            : on.size === 1 && has('zef')
              ? 'Meetings only. Switch on leave and holidays before you plan anything.'
              : `${on.size} of ${layers.length} layers are on.`
  }
  place()
  tell()
}
