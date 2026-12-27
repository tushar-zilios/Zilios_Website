import { earlier, invoice, num, trialBalance, type Ledger, type Voucher } from '../books.ts'
import { $, el } from '../dom.ts'

const label: Partial<Record<Ledger, string>> = { 'GST Payable': 'GST payable, input set off', 'Opening Stock': 'Opening stock' }
const name = (l: Ledger) => label[l] ?? l

/**
 * The Voucher Walkthrough: step through vouchers and see what each one would do to the
 * trial balance. Like the real one, it saves nothing and leaves closing stock out.
 */
export function rehearsal(root: HTMLElement): void {
  const all: Voucher[] = [...earlier, invoice({ qty: 2, customer: 'kaveri' }).voucher]
  const list = $('.steps', root)!
  const entry = $('.entry', root)!
  const table = $('.effect tbody', root)!
  const foot = $('.effect tfoot', root)!
  const at = $('[data-at]', root)!
  const [back, next] = [$<HTMLButtonElement>('[data-go="-1"]', root)!, $<HTMLButtonElement>('[data-go="1"]', root)!]
  // Start early in the list, so there is something to step through.
  let i = 2

  const rows = all.map((v, n) => {
    const b = el('button', '', `<span>${v.kind}</span>${v.what}`)
    b.type = 'button'
    b.addEventListener('click', () => go(n))
    const li = el('li')
    li.append(b)
    list.append(li)
    return b
  })

  function go(n: number): void {
    i = Math.max(0, Math.min(all.length - 1, n))
    const v = all[i]
    rows.forEach((b, k) => {
      if (k === i) b.setAttribute('aria-current', 'step')
      else b.removeAttribute('aria-current')
      b.classList.toggle('past', k < i)
    })
    at.textContent = `Voucher ${i + 1} of ${all.length}`
    back.disabled = i === 0
    next.disabled = i === all.length - 1

    const lines = [...v.entries].sort((a, b) => Math.sign(b[1]) - Math.sign(a[1]))
    entry.innerHTML = lines
      .map(([l, a]) => `<li class="${a > 0 ? 'dr' : 'cr'}"><span>${a > 0 ? 'Dr' : 'Cr'}</span>${name(l)}<b>${num(Math.abs(a))}</b></li>`)
      .join('')

    const tb = trialBalance(all.slice(0, i + 1))
    const touched = new Set(v.entries.map(([l]) => l))
    const final = trialBalance(all).rows
    // Every ledger keeps its line, so the eye can follow a figure from step to step.
    table.innerHTML = final
      .map(({ ledger }) => {
        const r = tb.rows.find((x) => x.ledger === ledger)
        const cell = (x?: number) => (x ? num(x) : '')
        return `<tr class="${touched.has(ledger) ? 'touched' : r ? '' : 'idle'}"><td>${name(ledger)}</td><td>${cell(r?.debit)}</td><td>${cell(r?.credit)}</td></tr>`
      })
      .join('')
    foot.innerHTML = `<tr class="sum"><td>Total</td><td>${num(tb.debit)}</td><td>${num(tb.credit)}</td></tr>`
  }

  back.addEventListener('click', () => go(i - 1))
  next.addEventListener('click', () => go(i + 1))
  root.addEventListener('keydown', (e) => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!by) return
    e.preventDefault()
    go(i + by)
    if (rows.includes(document.activeElement as HTMLButtonElement)) rows[i].focus()
  })
  go(i)
}
