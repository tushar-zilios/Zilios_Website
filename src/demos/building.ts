import { $, $$, el, still } from '../dom.ts'

type Spot = readonly [x: number, y: number]
type Unit = 'accounts' | 'godown' | 'tracker' | 'workspace' | 'people' | 'zi'

interface Act {
  from: Unit
  say: string
  /** Rooms it reaches, and the slip it leaves there. */
  to: { unit: Unit; note: string }[]
}

const acts: Record<string, Act> = {
  sell: {
    from: 'accounts',
    say: '<b>Kabir posts one invoice.</b> Two chairs leave the godown and ₹10,000 of income joins the Kaveri project. Nobody types it again.',
    to: [
      { unit: 'godown', note: '38 left' },
      { unit: 'tracker', note: 'Kaveri project, income\u00a0₹10,000' },
    ],
  },
  leave: {
    from: 'people',
    say: '<b>Asha approves Meera’s leave.</b> It goes on the team calendar and into the workload table, where the next person to plan something will see it.',
    to: [
      { unit: 'workspace', note: 'Meera on leave, Thu and Fri' },
      { unit: 'tracker', note: 'Meera: on leave' },
    ],
  },
  close: {
    from: 'tracker',
    say: '<b>Asha closes a task.</b> The one that waited for it is free to start, and the card shared in the chat says so too.',
    to: [{ unit: 'workspace', note: 'Confirm the fabric: Closed' }],
  },
  word: {
    from: 'workspace',
    say: '<b>Ben types a word the team has marked.</b> Zef reads the day and the time from the sentence and offers to make the task.',
    to: [{ unit: 'tracker', note: 'New task, Thu 4 PM' }],
  },
  ask: {
    from: 'zi',
    say: '<b>Asha asks for it in a sentence.</b> ZI makes the task, gives it to Ben, and lists each step it took.',
    to: [{ unit: 'tracker', note: 'Deliver the chairs, Ben, Fri 11 AM' }],
  },
}

/** People come in, sit down, and whatever you press in one room walks to the others through the doors. */
export function building(root: HTMLElement): void {
  const unit = (name: Unit) => $(`[data-unit=${name}]`, root)!
  const way = $('.way', root)!
  const say = $('.hall-end', root)!
  const stock = $$<SVGGElement>('.stock', unit('godown'))
  const count = $('[data-left]', root)!
  const route = $<SVGSVGElement>('.route', root)!
  const buttons = $$<HTMLButtonElement>('.act', root)
  let shown: string | null = null

  const centre = (node: Element): Spot => {
    const a = root.getBoundingClientRect()
    const b = node.getBoundingClientRect()
    return [b.left - a.left + b.width / 2, b.top - a.top + b.height / 2]
  }
  const upright = () => way.offsetHeight > way.offsetWidth

  /** From one point to another, square to the walls, through both doors. */
  const through = (a: Spot, from: Unit | 'street', b: Spot, to: Unit): Spot[] => {
    const spine = centre(way)
    if (from === 'accounts' && to === 'godown') {
      const [x, y] = centre($('.gap-side', root)!)
      // along the wall, clear of the chairs
      const wall = unit('godown').getBoundingClientRect().left - root.getBoundingClientRect().left + 10
      return upright() ? [a, [x, a[1]], [x, b[1]], b] : [a, [a[0], y], [wall, y], [wall, b[1]], b]
    }
    const door = (name: Unit): Spot => centre($('.gap:not(.gap-side)', unit(name === 'godown' ? 'accounts' : name))!)
    const [bx, by] = door(to)
    if (upright()) {
      const start: Spot[] = from === 'street' ? [a, [spine[0], a[1]]] : [a, [a[0], door(from)[1]], [spine[0], door(from)[1]]]
      return [...start, [spine[0], by], [b[0], by], b]
    }
    const start: Spot[] = from === 'street' ? [a, [a[0] + 90, a[1]], [a[0] + 90, spine[1]]] : [a, [door(from)[0], a[1]], [door(from)[0], spine[1]]]
    return [...start, [bx, spine[1]], [bx, b[1]], b]
  }

  /** The same corners, rounded. */
  const draw = (pts: Spot[]): string => {
    const p = pts.filter((q, i) => !i || Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) > 1)
    let d = `M${p[0].join(' ')}`
    for (let i = 1; i < p.length - 1; i++) {
      const [x, y] = p[i]
      const back = Math.hypot(x - p[i - 1][0], y - p[i - 1][1])
      const on = Math.hypot(p[i + 1][0] - x, p[i + 1][1] - y)
      const r = Math.min(16, back / 2, on / 2)
      const near = (q: Spot, len: number) => `${x + ((q[0] - x) / len) * r} ${y + ((q[1] - y) / len) * r}`
      d += `L${near(p[i - 1], back)}Q${x} ${y} ${near(p[i + 1], on)}`
    }
    return `${d}L${p[p.length - 1].join(' ')}`
  }

  const clear = () => {
    route.replaceChildren()
    for (const n of $$('.slip-note', root)) n.remove()
  }

  const play = (name: string, moving = !still.matches) => {
    const act = acts[name]
    clear()
    shown = name
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.act === name))
    say.innerHTML = act.say
    const sold = name === 'sell'
    stock.forEach((s, i) => s.classList.toggle('gone', sold && i < 2))
    count.textContent = sold ? '38' : '40'

    const start = centre($(`[data-from]`, unit(act.from))!)
    act.to.forEach((t, i) => {
      const goal = centre($('[data-to]', unit(t.unit))!)
      const d = draw(through(start, act.from, goal, t.unit))
      const wait = i * 420
      for (const cls of ['case', 'line']) {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
        path.setAttribute('d', d)
        path.setAttribute('class', cls)
        route.append(path)
        if (!moving) continue
        const len = path.getTotalLength()
        path.style.strokeDasharray = `${len} ${len}`
        path.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 900, delay: wait, easing: 'cubic-bezier(0.6, 0, 0.2, 1)', fill: 'backwards' })
      }
      const note = el('p', 'slip-note')
      note.textContent = t.note
      note.style.top = `${goal[1]}px`
      root.append(note)
      // Now that its width is known, keep it inside the walls.
      const over = goal[0] + note.offsetWidth / 2 + 6 - root.offsetWidth
      note.style.left = `${goal[0] - Math.max(0, over)}px`
      if (moving) note.animate([{ opacity: 0, translate: '0 -8px' }, { opacity: 1, translate: '0 0' }], { duration: 260, delay: wait + 820, fill: 'backwards' })
    })
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
    dot.setAttribute('cx', String(start[0]))
    dot.setAttribute('cy', String(start[1]))
    dot.setAttribute('r', '8')
    route.append(dot)
  }

  let touched = false
  for (const b of buttons) {
    b.addEventListener('click', () => {
      touched = true
      play(b.dataset.act!)
    })
  }

  // When the window changes size the doors move, so an old line has to be drawn again.
  let width = root.offsetWidth
  new ResizeObserver(() => {
    if (Math.abs(root.offsetWidth - width) < 2) return
    width = root.offsetWidth
    if (shown) play(shown, false)
  }).observe(root)

  if (still.matches) return

  // Five to nine: everybody walks in and sits down, then Kabir posts the first invoice.
  const street = centre($('.gap-street', root)!)
  const people = $$<SVGGElement>('.person', root)
  let last = 0
  people.forEach((who, i) => {
    const seat = centre(who)
    const home = who.closest<HTMLElement>('[data-unit]')?.dataset.unit as Unit
    const steps = through([street[0] - 40, street[1]], 'street', seat, home)
    let far = 0
    const reach = steps.map((s, n) => (far += n ? Math.hypot(s[0] - steps[n - 1][0], s[1] - steps[n - 1][1]) : 0))
    const time = far * 1.9
    const delay = 250 + i * 340
    last = Math.max(last, delay + time)
    who.animate(
      steps.map((s, n) => ({ transform: `translate(${s[0] - seat[0]}px, ${s[1] - seat[1]}px)`, offset: reach[n] / far })),
      { duration: time, delay, fill: 'backwards', easing: 'linear' },
    )
  })
  setTimeout(() => {
    if (!touched && scrollY < innerHeight * 0.5) play('sell')
  }, last + 350)
}
