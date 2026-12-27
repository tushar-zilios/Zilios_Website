import { $, el, still, tabs } from '../dom.ts'

type Status = 'closed' | 'ongoing' | 'review' | 'blocked' | 'pending'
type View = 'list' | 'gantt' | 'kanban' | 'calendar' | 'split'

interface Task {
  title: string
  who: [initial: string, name: string, face: string]
  status: Status
  due: string
  /** Gantt columns, 1 is Monday 4 January, 12 is Friday 15 January plus the weekend squeezed out. */
  bar: [from: number, to: number]
  /** Calendar cell of the deadline: column Monday to Friday, week row, place in the cell. */
  cell: [col: number, week: number, n: number]
}

const list: Task[] = [
  { title: 'Confirm the fabric with Kaveri', who: ['A', 'Asha', 'f-asha'], status: 'review', due: 'Mon 4 Jan', bar: [1, 3], cell: [1, 1, 0] },
  { title: 'Order castors from Meridian', who: ['K', 'Kabir', 'f-kabir'], status: 'ongoing', due: 'Tue 5 Jan', bar: [1, 4], cell: [2, 1, 0] },
  { title: 'Cut the seat covers', who: ['M', 'Meera', 'f-meera'], status: 'blocked', due: 'Wed 6 Jan', bar: [3, 5], cell: [3, 1, 0] },
  { title: 'Assemble the chairs', who: ['K', 'Kabir', 'f-kabir'], status: 'pending', due: 'Thu 7 Jan', bar: [5, 7], cell: [4, 1, 0] },
  { title: 'Deliver to Kaveri', who: ['B', 'Ben', 'f-ben'], status: 'pending', due: 'Fri 8 Jan', bar: [7, 9], cell: [5, 1, 0] },
  { title: 'Photograph the room', who: ['A', 'Asha', 'f-asha'], status: 'pending', due: 'Mon 11 Jan', bar: [8, 11], cell: [1, 2, 0] },
]

const colours: Record<Status, [bg: string, fg: string]> = {
  closed: ['#e3f3e4', '#256a29'],
  ongoing: ['#dbe6fd', '#173f9e'],
  review: ['#eae1fd', '#5420ab'],
  blocked: ['#f8e0d6', '#7c2d12'],
  pending: ['#fcebcd', '#7f380b'],
}
const label = (s: Status) => s[0].toUpperCase() + s.slice(1)

const says: Record<View, string> = {
  list: 'Asha reads the list.',
  gantt: 'Ben watches the timeline.',
  kanban: 'Meera moves cards on the board.',
  calendar: 'Kabir plans his week on the calendar.',
  split: 'Anyone can keep the list and one task side by side.',
}

const columns: Status[] = ['pending', 'blocked', 'ongoing', 'review']

/** The parts of each view that are not tasks: day lines, column heads, calendar cells, the detail pane. */
function chrome(view: View): HTMLElement[] {
  if (view === 'gantt') {
    return ['4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15'].map((d, i) => {
      const day = el('div', 'chrome day', d)
      day.style.gridColumn = String(i + 1)
      return day
    })
  }
  if (view === 'kanban') {
    return columns.map((s, i) => {
      const head = el('div', 'chrome col', `<i class="dot ${s === 'blocked' ? '' : s}"${s === 'blocked' ? ' style="background:#7c2d12"' : ''}></i>${label(s)}`)
      head.style.gridColumn = String(i + 1)
      head.style.gridRow = '1'
      head.style.setProperty('--mcol', String((i % 2) + 1))
      head.style.setProperty('--mslot', i < 2 ? '1' : '5')
      return head
    })
  }
  if (view === 'calendar') {
    const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d, i) => {
      const n = el('div', 'chrome dayname', d)
      n.style.gridArea = `1 / ${i + 1}`
      return n
    })
    const cells = [4, 5, 6, 7, 8, 11, 12, 13, 14, 15].map((d, i) => {
      const c = el('div', 'chrome cell', String(d))
      c.style.gridArea = `${i < 5 ? 2 : 3} / ${(i % 5) + 1}`
      return c
    })
    return [...names, ...cells]
  }
  if (view === 'split') {
    return [
      el('div', 'chrome detail', `<span class="pill review">Review</span><h3>Confirm the fabric with Kaveri</h3>
        <dl><div><dt>Project</dt><dd>Kaveri office fit-out</dd></div><div><dt>Assignee</dt><dd>Asha</dd></div><div><dt>Deadline</dt><dd>Monday 4 January</dd></div><div><dt>Blocks</dt><dd>Cut the seat covers</dd></div><div><dt>Checklist</dt><dd>2 of 3 done</dd></div><div><dt>Comments</dt><dd>Kaveri like the green. One more sample for the arms.</dd></div></dl>`),
    ]
  }
  return []
}

export function tasks(section: HTMLElement): void {
  const box = $('.tasks', section)!
  const grid = el('div', 'tasks-grid')
  const say = $('.views-say', section)!
  box.replaceChildren(grid)

  const slot: Partial<Record<Status, number>> = {}
  const nodes = list.map((t, i) => {
    const n = (slot[t.status] = (slot[t.status] ?? 0) + 1)
    const col = columns.indexOf(t.status)
    const [bg, fg] = colours[t.status]
    const node = el('div', `task${i > 3 ? ' late' : ''}`, `<span class="t-title">${t.title}</span><span class="pill ${t.status}">${label(t.status)}</span><span class="face ${t.who[2]}" title="${t.who[1]}">${t.who[0]}</span><span class="t-due">${t.due}</span>`)
    const vars: Record<string, string | number> = {
      '--bg': bg, '--fg': fg,
      '--from': t.bar[0], '--to': t.bar[1], '--row': i + 2,
      '--col': col + 1, '--slot': n + 1,
      '--mcol': (col % 2) + 1, '--mslot': (col < 2 ? 1 : 5) + n,
      '--cal-col': t.cell[0], '--cal-row': t.cell[1] + 1, '--cal-n': t.cell[2],
    }
    for (const [k, v] of Object.entries(vars)) node.style.setProperty(k, String(v))
    return node
  })
  grid.append(...nodes)

  const show = (view: View, animate: boolean) => {
    const before = nodes.map((n) => n.getBoundingClientRect())
    for (const c of [...grid.children]) if (c.classList.contains('chrome')) c.remove()
    const extra = chrome(view)
    grid.prepend(...extra)
    box.dataset.view = view
    say.textContent = says[view]
    if (!animate || still.matches) return
    for (const c of extra) c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' })
    nodes.forEach((n, i) => {
      const to = n.getBoundingClientRect()
      const dx = before[i].left - to.left
      const dy = before[i].top - to.top
      n.animate(
        [
          { transform: `translate(${dx}px, ${dy}px)`, width: `${before[i].width}px` },
          { transform: 'none', width: `${to.width}px` },
        ],
        { duration: 620, delay: i * 26, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards' },
      )
    })
  }

  show('list', false)
  tabs($('[role=tablist]', section)!, (tab) => show(tab.dataset.view as View, true))
}
