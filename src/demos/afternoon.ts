import { inr, statement } from '../books.ts'
import { change, day, onChange } from '../day.ts'
import { $, $$, el } from '../dom.ts'

/** 1:15. A marked word in a chat message opens a small event form; the event lands on four calendars. */
export function chat(section: HTMLElement): void {
  const word = $<HTMLButtonElement>('.keyword', section)!
  const form = $<HTMLFormElement>('.quick', section)!
  const made = $('.made', section)!
  const title = $<HTMLInputElement>('input[name=title]', form)!

  const open = (on: boolean) => {
    form.hidden = !on
    word.setAttribute('aria-expanded', String(on))
    word.classList.add('used')
  }
  word.addEventListener('click', () => {
    open(form.hidden)
    if (!form.hidden) title.select()
  })
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      open(false)
      word.focus()
    }
  })
  form.addEventListener('submit', (e) => {
    e.preventDefault()
    change((d) => {
      d.meeting = title.value.trim() || 'Site meeting at Kaveri'
      d.meetingMade = true
    })
    open(false)
    $('.what', made)!.textContent = day.meeting
    made.hidden = false
    made.focus({ preventScroll: true })
  })
}

/** 3:20. One approval, and the four places that needed to know. */
export function leave(section: HTMLElement): void {
  const box = $('.leave', section)!
  const pill = $('[data-leave=pill]', section)!
  const approve = $<HTMLButtonElement>('[data-leave=approve]', section)!
  const undo = $<HTMLButtonElement>('[data-leave=undo]', section)!
  approve.addEventListener('click', () => {
    change((d) => { d.leaveApproved = true })
    undo.focus({ preventScroll: true })
  })
  undo.addEventListener('click', () => {
    change((d) => { d.leaveApproved = false })
    approve.focus({ preventScroll: true })
  })
  onChange(() => {
    box.classList.toggle('approved', day.leaveApproved)
    pill.textContent = day.leaveApproved ? 'Approved' : 'Pending'
    pill.className = `pill ${day.leaveApproved ? 'approved' : 'pending'}`
    approve.hidden = day.leaveApproved
    undo.hidden = !day.leaveApproved
    for (const m of $$('[data-meeting]', section)) m.textContent = day.meeting
  })
}

/** 5:10. Statement lines on one side, the entries they belong to on the other. */
export function bank(section: HTMLElement): void {
  const recon = $('.recon', section)!
  const ul = $('.lines', section)!
  const all = $<HTMLButtonElement>('[data-bank=all]', section)!
  const rows = statement.map((line, i) => {
    const row = el('button', 'line')
    row.type = 'button'
    row.innerHTML = `<span class="l-date">${line.date}</span><span class="l-text">${line.text}<small>${line.match}</small></span><span class="l-amt">${inr(line.amount)}</span><span class="l-tag pill"></span>`
    row.addEventListener('click', () => toggle(i))
    row.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.shiftKey) {
        e.preventDefault()
        change((d) => statement.forEach((_, j) => d.matched.add(j)))
        return
      }
      const to = { ArrowDown: i + 1, ArrowUp: i - 1 }[e.key]
      if (to === undefined) return
      e.preventDefault()
      rows[(to + rows.length) % rows.length].focus()
    })
    const li = el('li')
    li.append(row)
    ul.append(li)
    return row
  })
  const toggle = (i: number) => {
    change((d) => void (d.matched.has(i) ? d.matched.delete(i) : d.matched.add(i)))
    if (!day.matched.has(i)) return
    const next = rows.findIndex((_, j) => j > i && !day.matched.has(j))
    if (next > 0) rows[next].focus({ preventScroll: true })
  }
  all.addEventListener('click', () =>
    change((d) => {
      if (d.matched.size === statement.length) d.matched.clear()
      else statement.forEach((_, i) => d.matched.add(i))
    }),
  )
  onChange(() => {
    const n = day.matched.size
    const total = statement.length
    rows.forEach((row, i) => {
      const on = day.matched.has(i)
      row.setAttribute('aria-pressed', String(on))
      $('.l-tag', row)!.textContent = on ? 'Matched' : 'Suggested match'
    })
    const ring = $('[data-bank=ring]', section)!
    ring.style.setProperty('--p', String((n / total) * 100))
    ring.textContent = `${n}/${total}`
    $('[data-bank=left]', section)!.textContent = String(total - n)
    $('[data-bank=say]', section)!.textContent = n === total ? 'Books match the bank' : 'Needs reconciling'
    recon.classList.toggle('done', n === total)
    all.textContent = n === total ? 'Start again' : `Confirm ${total - n} suggested`
  })
}
