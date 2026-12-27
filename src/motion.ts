/**
 * Movement shared by every page: things arrive as you scroll to them, the questions
 * open on a click, and the home page has a clock you can walk the day with.
 * Everything is added on top of a page that already reads fine without it.
 */
import { $, $$, el, still } from './dom.ts'
import './styles/motion.css'

export function motion(): void {
  progress()
  questions()
  reveals()
  panels()
  doorsteps()
  clock()
  suite()
}

/** Where nothing can hover, a tap opens one room's door and shuts the others. */
function suite(): void {
  const rooms = $$('.suite li')
  for (const room of rooms) {
    room.addEventListener('click', () => {
      if (!matchMedia('(hover: none)').matches) return
      for (const r of rooms) r.classList.toggle('open', r === room)
    })
  }
}

/** A gold line under the top bar showing how far down the page you are. */
function progress(): void {
  const board = $('.board')
  if (!board) return
  const line = el('i', 'progress')
  line.setAttribute('aria-hidden', 'true')
  board.append(line)
  let queued = false
  const draw = () => {
    queued = false
    const far = document.documentElement.scrollHeight - innerHeight
    line.style.scale = `${far > 0 ? Math.min(1, scrollY / far) : 0} 1`
  }
  const ask = () => {
    if (queued) return
    queued = true
    requestAnimationFrame(draw)
  }
  addEventListener('scroll', ask, { passive: true })
  addEventListener('resize', ask)
  new ResizeObserver(ask).observe(document.body)
  draw()
}

/** What rises into place, one after another, when its part of the page is reached. */
const ARRIVING = [
  '.room > .fact',
  '.room > .lead',
  '.room > .two > *',
  '.room > .aside',
  '.room .sidebyside > *',
  '.sale > *',
  '.combos > div',
  '.keyboard',
  '.views-bar',
  '.win.tasks',
  '.ledger',
  '.reel',
  '.suite > li',
  '.qa > div',
  '.tally > li',
  '.trade > li',
  '.bring > li',
  '.exit > *',
].join(',')

function reveals(): void {
  if (still.matches || !('IntersectionObserver' in window)) return
  // Only what is still below the screen is hidden, so nothing already being read blinks.
  const waiting = $$(ARRIVING).filter((n) => n.getBoundingClientRect().top > innerHeight)
  const seen = new IntersectionObserver(
    (entries) => {
      let n = 0
      for (const e of entries) {
        if (!e.isIntersecting && e.boundingClientRect.top > 0) continue
        arrive(e.target as HTMLElement, Math.min(n++, 6) * 80)
      }
    },
    { rootMargin: '0px 0px -8% 0px' },
  )
  const arrive = (node: HTMLElement, delay: number) => {
    seen.unobserve(node)
    node.style.transitionDelay = `${delay}ms`
    node.classList.add('here-now')
    // Hand the element back to its own styles once it has settled.
    setTimeout(() => {
      node.classList.remove('arriving', 'here-now')
      node.style.transitionDelay = ''
    }, delay + 800)
  }
  for (const node of waiting) {
    node.classList.add('arriving')
    seen.observe(node)
  }
  // Keyboard users may jump to something before it has been scrolled to.
  document.addEventListener('focusin', (e) => {
    const node = (e.target as Element).closest<HTMLElement>('.arriving')
    if (node) arrive(node, 0)
  })
}

/** Each plain answer stays folded until its question is pressed. */
function questions(): void {
  $$('.qa').forEach((list, l) => {
    const items = $$(':scope > div', list)
    const all = el('button', 'qa-all', 'Open every answer')
    all.type = 'button'
    const sync = () => {
      const open = items.every((i) => i.classList.contains('open'))
      all.textContent = open ? 'Close every answer' : 'Open every answer'
    }
    const set = (item: HTMLElement, open: boolean) => {
      item.classList.toggle('open', open)
      $('button', item)!.setAttribute('aria-expanded', String(open))
    }
    items.forEach((item, i) => {
      const dt = $('dt', item)!
      const dd = $('dd', item)!
      dd.id = `answer-${l}-${i}`
      const fold = el('div', 'qa-fold')
      dd.replaceWith(fold)
      fold.append(dd)
      const button = el('button', 'qa-ask', `<span>${dt.innerHTML}</span><i aria-hidden="true"></i>`)
      button.type = 'button'
      button.setAttribute('aria-controls', dd.id)
      dt.replaceChildren(button)
      set(item, false)
      button.addEventListener('click', () => {
        set(item, !item.classList.contains('open'))
        sync()
      })
    })
    all.addEventListener('click', () => {
      const open = !items.every((i) => i.classList.contains('open'))
      for (const i of items) set(i, open)
      sync()
    })
    list.classList.add('folds')
    list.before(all)
  })
}

/** Switching a report fades the new one in. */
function panels(): void {
  if (still.matches) return
  for (const ledger of $$('.ledger')) {
    const out = $('.report', ledger)
    const list = $('[role=tablist]', ledger)
    if (!out || !list) continue
    const fade = () =>
      out.animate(
        [
          { opacity: 0, translate: '0 14px' },
          { opacity: 1, translate: '0 0' },
        ],
        { duration: 380, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
      )
    // The demo has its own listener that redraws the report; this one only moves it.
    for (const tab of $$('[role=tab]', list)) {
      tab.addEventListener('click', fade)
      tab.addEventListener('keydown', (e) => {
        if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) fade()
      })
    }
  }
}

/** A press leaves a ring where the finger landed. */
function doorsteps(): void {
  if (still.matches) return
  document.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !(e.target as Element).closest('a, button, [role=tab], summary')) return
    const ring = el('i', 'ring-press')
    ring.setAttribute('aria-hidden', 'true')
    ring.style.left = `${e.clientX}px`
    ring.style.top = `${e.clientY}px`
    document.body.append(ring)
    ring.addEventListener('animationend', () => ring.remove())
  })
}

const HOURS: [selector: string, time: string, what: string][] = [
  ['.building + .room', '9:00', 'Morning'],
  ['#sale', '10:42', 'A sale'],
  ['#tasks', '11:30', 'Tasks'],
  ['#chat', '1:15', 'A meeting'],
  ['#bank', '5:10', 'The bank'],
  ['#books', '6:05', 'The books'],
  ['#ask', '6:20', 'Tomorrow'],
]

/** Twelve marks and two hands, on a 48 by 48 face. */
const FACE = `<svg viewBox="0 0 48 48">
  <circle class="dial" cx="24" cy="24" r="22"/>
  ${Array.from({ length: 12 }, (_, i) => `<line class="tick${i % 3 ? '' : ' quarter'}" x1="24" y1="4.5" x2="24" y2="${i % 3 ? 7 : 9}" transform="rotate(${i * 30} 24 24)"/>`).join('')}
  <line class="hand-hour" x1="24" y1="26" x2="24" y2="14"/>
  <line class="hand-minute" x1="24" y1="27" x2="24" y2="8"/>
  <circle class="pin" cx="24" cy="24" r="2.6"/>
</svg>`

/** Home page only: the hour you are reading about, with a step back, a step on, and a jump. */
function clock(): void {
  const hours = HOURS.flatMap(([sel, time, what]) => {
    const room = $(sel)
    return room ? [{ room, time, what }] : []
  })
  if (hours.length < 2) return

  const bar = el('nav', 'clock')
  bar.setAttribute('aria-label', 'The day, hour by hour')
  const step = (label: string, sign: string) => {
    const b = el('button', 'clock-step', sign)
    b.type = 'button'
    b.setAttribute('aria-label', label)
    return b
  }
  const back = step('Earlier in the day', '←')
  const on = step('Later in the day', '→')
  const face = el('span', 'clock-face', FACE)
  face.setAttribute('aria-hidden', 'true')
  const hourHand = $<SVGElement>('.hand-hour', face)!
  const minuteHand = $<SVGElement>('.hand-minute', face)!
  const now = el('p', 'clock-now')
  const dots = el('div', 'clock-dots')
  const marks = hours.map((h, i) => {
    const b = el('button')
    b.type = 'button'
    b.setAttribute('aria-label', `${h.time}, ${h.what}`)
    b.title = `${h.time}, ${h.what}`
    b.addEventListener('click', () => go(i))
    dots.append(b)
    return b
  })
  bar.append(back, face, now, dots, on)
  document.body.append(bar)

  const go = (i: number) => {
    const h = hours[Math.max(0, Math.min(hours.length - 1, i))]
    h.room.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' })
  }

  let at = -1
  const read = () => {
    const line = innerHeight * 0.5
    let next = -1
    hours.forEach((h, i) => {
      if (h.room.getBoundingClientRect().top < line) next = i
    })
    // Shown only while the day is on screen.
    const last = hours[hours.length - 1].room.getBoundingClientRect()
    bar.classList.toggle('on', next >= 0 && last.bottom > line * 0.6)
    if (next === at || next < 0) return
    at = next
    now.innerHTML = `<b>${hours[at].time}</b> ${hours[at].what}`
    // Counted in minutes since midnight, so the hands wind forwards going down and back going up.
    const [h, m] = hours[at].time.split(':').map(Number)
    const minutes = (h < 9 ? h + 12 : h) * 60 + m
    hourHand.style.rotate = `${minutes / 2}deg`
    minuteHand.style.rotate = `${minutes * 6}deg`
    if (!still.matches) now.animate([{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], { duration: 260, easing: 'ease-out' })
    marks.forEach((m, i) => {
      m.classList.toggle('done', i < at)
      if (i === at) m.setAttribute('aria-current', 'step')
      else m.removeAttribute('aria-current')
    })
    back.disabled = at === 0
    on.disabled = at === hours.length - 1
  }
  back.addEventListener('click', () => go(at - 1))
  on.addEventListener('click', () => go(at + 1))
  addEventListener('scroll', read, { passive: true })
  addEventListener('resize', read)
  read()
}
