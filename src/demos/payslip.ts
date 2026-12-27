import { journal, payslip as work } from '../payroll.ts'
import { $, $$, setText } from '../dom.ts'

const money = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function payslip(root: HTMLElement): void {
  const gross = $<HTMLInputElement>('[name=gross]', root)!
  const days = $<HTMLInputElement>('[name=days]', root)!
  const rows = $('.draft tbody', root)!

  const draw = () => {
    const g = Number(gross.value)
    const d = Number(days.value)
    const p = work(g, d)
    for (const input of [gross, days]) {
      input.style.setProperty('--fill', `${((Number(input.value) - Number(input.min)) / (Number(input.max) - Number(input.min))) * 100}%`)
    }
    gross.setAttribute('aria-valuetext', `${g.toLocaleString('en-IN')} rupees a month`)
    days.setAttribute('aria-valuetext', d === 1 ? '1 unpaid day' : `${d} unpaid days`)
    const values: Record<string, string> = {
      salary: `₹${g.toLocaleString('en-IN')}`,
      days: d === 1 ? '1 day' : `${d} days`,
      basic: money(p.basic), hra: money(p.hra), allowance: money(p.allowance), gross: money(p.gross),
      pf: money(p.pfEmployee), esi: money(p.esiEmployee), tds: money(p.tds), net: `₹${money(p.net)}`,
      pfWhy: p.basic > 15000 ? '12% of ₹15,000, the wage ceiling' : '12% of basic',
      esiWhy: p.gross > 21000 ? 'None, because gross is above ₹21,000' : '0.75% of gross',
    }
    for (const node of $$('[data-pay]', root)) setText(node, values[node.dataset.pay!])
    const entry = journal(p)
    const cell = (n: number) => (n ? money(n) : '')
    rows.innerHTML =
      entry.map((r) => `<tr><td>${r.ledger}</td><td>${cell(r.debit)}</td><td>${cell(r.credit)}</td></tr>`).join('') +
      `<tr class="sum"><td>Total</td><td>${money(entry.reduce((n, r) => n + r.debit, 0))}</td><td>${money(entry.reduce((n, r) => n + r.credit, 0))}</td></tr>`
  }
  gross.addEventListener('input', draw)
  days.addEventListener('input', draw)
  draw()
}
