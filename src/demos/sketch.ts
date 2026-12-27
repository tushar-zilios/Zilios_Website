import { $, el } from '../dom.ts'

/** The pen colours and line widths of Zef's own whiteboard, minus white. */
const inks: [name: string, value: string][] = [
  ['Black', '#1a1a1a'],
  ['Red', '#e5484d'],
  ['Green', '#3e9b4f'],
  ['Blue', '#3b82f6'],
  ['Gold', '#d9b061'],
]
const nibs: [name: string, width: number][] = [
  ['Thin', 2],
  ['Medium', 4],
  ['Thick', 8],
]

interface Line {
  ink: string
  nib: number
  /** Points in units of the board's width, so a resize keeps the drawing in shape. */
  at: [number, number][]
}

export function sketch(root: HTMLElement): void {
  const canvas = $<HTMLCanvasElement>('canvas', root)!
  const g = canvas.getContext('2d')!
  const undo = $<HTMLButtonElement>('[data-do=undo]', root)!
  const wipe = $<HTMLButtonElement>('[data-do=wipe]', root)!
  // Something to react to: a room plan with two rows of chairs and a question.
  const start: Line[] = [
    { ink: '#1a1a1a', nib: 4, at: [[0.08, 0.2], [0.08, 0.78], [0.38, 0.79], [0.385, 0.2], [0.17, 0.19]] },
    { ink: '#3b82f6', nib: 4, at: [[0.13, 0.38], [0.16, 0.38], [0.16, 0.47], [0.13, 0.47], [0.13, 0.38]] },
    { ink: '#3b82f6', nib: 4, at: [[0.2, 0.38], [0.23, 0.38], [0.23, 0.47], [0.2, 0.47], [0.2, 0.38]] },
    { ink: '#3b82f6', nib: 4, at: [[0.27, 0.38], [0.3, 0.38], [0.3, 0.47], [0.27, 0.47], [0.27, 0.38]] },
    { ink: '#3b82f6', nib: 4, at: [[0.13, 0.59], [0.16, 0.59], [0.16, 0.68], [0.13, 0.68], [0.13, 0.59]] },
    { ink: '#3b82f6', nib: 4, at: [[0.2, 0.59], [0.23, 0.59], [0.23, 0.68], [0.2, 0.68], [0.2, 0.59]] },
    { ink: '#e5484d', nib: 4, at: [[0.265, 0.585], [0.27, 0.56], [0.29, 0.555], [0.303, 0.58], [0.297, 0.61], [0.283, 0.63], [0.282, 0.66]] },
    { ink: '#e5484d', nib: 8, at: [[0.281, 0.7], [0.282, 0.702]] },
  ]
  // The plan was drawn on a wide board; a phone shows it twice as large.
  const zoom = canvas.clientWidth < 600 ? 2 : 1
  let lines: Line[] = start.map((l) => ({ ...l, at: l.at.map(([x, y]) => [x * zoom, y * 0.38 * zoom]) }))
  let ink = inks[0][1]
  let nib = 4
  let live: Line | null = null

  const pick = <T>(box: HTMLElement, name: string, options: [string, T][], chosen: T, style: (v: T) => [string, string], set: (v: T) => void) => {
    for (const [label, value] of options) {
      const l = el('label', '')
      const input = document.createElement('input')
      input.type = 'radio'
      input.name = name
      input.checked = value === chosen
      input.setAttribute('aria-label', label)
      input.style.setProperty(...style(value))
      input.addEventListener('change', () => set(value))
      l.append(input)
      box.append(l)
    }
  }
  pick($('.inks', root)!, 'ink', inks, ink, (v) => ['--c', v], (v) => (ink = v))
  pick($('.nibs', root)!, 'nib', nibs, nib, (v) => ['--w', `${v}px`], (v) => (nib = v))

  function draw(): void {
    const { width: w, height: h } = canvas
    const scale = devicePixelRatio || 1
    g.clearRect(0, 0, w, h)
    g.lineCap = g.lineJoin = 'round'
    for (const l of lines) {
      g.strokeStyle = l.ink
      g.lineWidth = l.nib * scale
      g.beginPath()
      l.at.forEach(([x, y], i) => (i ? g.lineTo(x * w, y * w) : g.moveTo(x * w, y * w)))
      if (l.at.length === 1) g.lineTo(l.at[0][0] * w + 0.1, l.at[0][1] * w)
      g.stroke()
    }
    undo.disabled = wipe.disabled = !lines.length
  }
  const size = () => {
    const r = canvas.getBoundingClientRect()
    const scale = devicePixelRatio || 1
    canvas.width = Math.round(r.width * scale)
    canvas.height = Math.round(r.height * scale)
    draw()
  }
  new ResizeObserver(size).observe(canvas)

  const point = (e: PointerEvent): [number, number] => {
    const r = canvas.getBoundingClientRect()
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.width]
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button) return
    canvas.setPointerCapture(e.pointerId)
    live = { ink, nib, at: [point(e)] }
    lines.push(live)
    draw()
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!live) return
    for (const p of e.getCoalescedEvents?.() ?? [e]) live.at.push(point(p))
    draw()
  })
  const end = () => (live = null)
  canvas.addEventListener('pointerup', end)
  // A finger that turns out to be scrolling the page leaves no mark.
  canvas.addEventListener('pointercancel', () => {
    if (live) lines = lines.filter((l) => l !== live)
    end()
    draw()
  })
  const back = () => {
    lines.pop()
    draw()
  }
  undo.addEventListener('click', back)
  wipe.addEventListener('click', () => {
    lines = []
    draw()
  })
  root.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
      e.preventDefault()
      back()
    }
  })
}
