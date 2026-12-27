import { $, el, still } from '../dom.ts'

interface Link {
  id: string
  title: string
  who: [initial: string, face: string]
  status: 'ongoing' | 'review' | 'pending'
  needs: string[]
}

const links: Link[] = [
  { id: 'fabric', title: 'Confirm the fabric', who: ['A', 'f-asha'], status: 'review', needs: [] },
  { id: 'castors', title: 'Order the castors', who: ['K', 'f-kabir'], status: 'ongoing', needs: [] },
  { id: 'covers', title: 'Cut the seat covers', who: ['M', 'f-meera'], status: 'pending', needs: ['fabric'] },
  { id: 'chairs', title: 'Assemble the chairs', who: ['K', 'f-kabir'], status: 'pending', needs: ['covers', 'castors'] },
  { id: 'deliver', title: 'Deliver to Kaveri', who: ['B', 'f-ben'], status: 'pending', needs: ['chairs'] },
]

const word = { ongoing: 'Ongoing', review: 'Review', pending: 'Pending', blocked: 'Blocked', closed: 'Closed' }

/** Close a task and whatever was waiting for it moves on, as "blocks" links do in Zef. */
export function chain(root: HTMLElement): void {
  const board = $('.links', root)!
  const say = $('.chain-say', root)!
  const closed = new Set<string>()
  const byId = new Map(links.map((l) => [l.id, l]))
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('aria-hidden', 'true')
  svg.classList.add('wires')
  board.append(svg)

  const waits = (l: Link) => l.needs.filter((n) => !closed.has(n))
  const cards = new Map(
    links.map((l) => {
      const card = el('li', `link at-${l.id}`, `<div class="link-top"><span class="pill"></span><span class="face ${l.who[1]}">${l.who[0]}</span></div><p class="link-title">${l.title}</p><p class="link-why"></p>`)
      const button = el('button', 'btn')
      button.type = 'button'
      button.addEventListener('click', () => {
        const before = new Map(links.map((x) => [x.id, waits(x).length > 0]))
        if (closed.has(l.id)) closed.delete(l.id)
        else closed.add(l.id)
        draw()
        const freed = links.filter((x) => before.get(x.id) && !waits(x).length && !closed.has(x.id))
        const held = links.filter((x) => !before.get(x.id) && waits(x).length && !closed.has(x.id))
        say.textContent = closed.size === links.length
          ? 'Everything is closed. The chairs are at Kaveri.'
          : freed.length
            ? `${freed.map((x) => `“${x.title}”`).join(' and ')} went from Blocked to Pending by itself.`
            : held.length
              ? `${held.map((x) => `“${x.title}”`).join(' and ')} went back to Blocked.`
              : closed.has(l.id)
                ? `“${l.title}” is closed. “${links.find((x) => x.needs.includes(l.id))?.title}” still waits for something else.`
                : `“${l.title}” is open again.`
        if (!still.matches) for (const x of [...freed, ...held]) cards.get(x.id)!.card.animate([{ transform: 'translateY(-9px)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(0.34, 1.6, 0.64, 1)' })
      })
      card.append(button)
      board.append(card)
      return [l.id, { card, button }]
    }),
  )

  function wires(): void {
    const box = board.getBoundingClientRect()
    const flat = getComputedStyle(svg).display === 'none'
    if (flat) return
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`)
    svg.innerHTML = links
      .flatMap((l) =>
        l.needs.map((n) => {
          const a = cards.get(n)!.card.getBoundingClientRect()
          const b = cards.get(l.id)!.card.getBoundingClientRect()
          const [x1, y1] = [a.right - box.left, a.top + a.height / 2 - box.top]
          const [x2, y2] = [b.left - box.left, b.top + b.height / 2 - box.top]
          const mid = x2 - 24
          return `<path class="${closed.has(n) ? 'done' : ''}" d="M${x1} ${y1}H${mid}V${y2}H${x2 - 7}m-7 -6l7 6l-7 6"/>`
        }),
      )
      .join('')
  }

  function draw(): void {
    for (const l of links) {
      const { card, button } = cards.get(l.id)!
      const held = waits(l)
      const status = closed.has(l.id) ? 'closed' : held.length ? 'blocked' : l.status
      const pill = $('.pill', card)!
      pill.className = `pill ${status}`
      pill.textContent = word[status]
      $('.link-why', card)!.textContent = held.length && !closed.has(l.id) ? `Waits for: ${held.map((n) => byId.get(n)!.title.toLowerCase()).join(', ')}` : ''
      card.className = `link at-${l.id} is-${status}`
      button.hidden = status === 'blocked'
      button.className = `btn ${closed.has(l.id) ? 'btn-line' : 'btn-gold'}`
      button.textContent = closed.has(l.id) ? 'Reopen' : 'Close'
      button.setAttribute('aria-label', `${button.textContent} “${l.title}”`)
    }
    wires()
  }
  draw()
  new ResizeObserver(wires).observe(board)
}
