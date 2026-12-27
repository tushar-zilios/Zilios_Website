import { balanceSheet, inr, num, invoice, profitAndLoss, statement, trialBalance } from '../books.ts'
import { closingStock, day, onChange, vouchers } from '../day.ts'
import { $, icon, tabs } from '../dom.ts'

type Report = 'tb' | 'pl' | 'bs'

const cell = (n: number) => (n ? num(n) : '')
const row = (name: string, amount: number, touched = false, sum = false) =>
  `<tr class="${touched ? 'touched' : ''}${sum ? ' sum' : ''}"><td>${name}</td><td>${n2(amount)}</td></tr>`
const n2 = (n: number) => (n < 0 ? `(${num(-n)})` : num(n))
const agree = (text: string) => `<p class="agree">${icon('check')}${text}</p>`

/** The names people see. The books use one GST ledger; the page says what it holds. */
const label: Record<string, string> = { 'GST Payable': 'GST payable, input set off', 'Opening Stock': 'Opening stock' }

function draw(which: Report): string {
  const all = vouchers()
  const stock = closingStock()
  const who = invoice(day.sale).customer.name

  if (which === 'tb') {
    const tb = trialBalance(all)
    const mine = new Set([who, 'Sales', 'GST Payable'])
    return `<table><caption>As on 4 January 2027, in rupees</caption><thead><tr><th scope="col">Ledger</th><th scope="col">Debit</th><th scope="col">Credit</th></tr></thead><tbody>
      ${tb.rows.map((r) => `<tr class="${mine.has(r.ledger) ? 'touched' : ''}"><td>${label[r.ledger] ?? r.ledger}</td><td>${cell(r.debit)}</td><td>${cell(r.credit)}</td></tr>`).join('')}
      <tr class="sum"><td>Total</td><td>${num(tb.debit)}</td><td>${num(tb.credit)}</td></tr></tbody></table>${agree('Books balance')}`
  }

  if (which === 'pl') {
    const p = profitAndLoss(all, stock)
    return `<table><caption>1 April 2026 to 4 January 2027, in rupees</caption><thead><tr><th scope="col">Particulars</th><th scope="col">Amount</th></tr></thead><tbody>
      ${row('Sales', p.sales, true)}${row('Closing stock', p.closingStock, true)}${row('Opening stock', -p.openingStock)}${row('Purchases', -p.purchases)}
      ${row('Gross profit', p.gross, true)}${row('Rent', -p.rent)}${row('Software', -p.software)}
      ${row('Net profit', p.net, true, true)}</tbody></table>`
  }

  const b = balanceSheet(all, stock)
  return `<div class="sheet"><table><caption>Where the money came from</caption><tbody>
      ${row('Capital', b.owed.capital)}${row('Profit for the year', b.owed.profit, true)}${row('GST payable', b.owed.gst, true)}${row('Credit card', b.owed.card)}
      ${row('Total', b.totalOwed, false, true)}</tbody></table>
    <table><caption>Where it is now</caption><tbody>
      ${row('Bank', b.assets.bank)}${row('Petty cash', b.assets.cash)}${row('Stock', b.assets.stock, true)}${row(`Owed by ${who}`, b.assets.receivable, true)}
      ${row('Total', b.totalAssets, false, true)}</tbody></table></div>${agree('Both sides agree')}`
}

export function books(section: HTMLElement): void {
  const out = $('.report', section)!
  let which: Report = 'tb'
  const show = () => { out.innerHTML = draw(which) }
  tabs($('[role=tablist]', section)!, (tab) => {
    which = tab.dataset.report as Report
    show()
  })
  onChange(show)
}

/** Closing time: what the visitor did, read back to them. */
export function tally(section: HTMLElement): void {
  const set = (key: string, text: string) => { $(`[data-tally=${key}]`, section)!.textContent = text }
  onChange(() => {
    const inv = invoice(day.sale)
    set('sale', `${inv.qty} ${inv.qty === 1 ? 'chair' : 'chairs'}`)
    set('total', inr(inv.total))
    set('meeting', day.meetingMade ? 'you made from a sentence' : 'Ben made from a sentence')
    set('leave', day.leaveApproved ? 'you approved' : 'Asha approved')
    set('bank', `${day.matched.size || statement.length} of ${statement.length}`)
    set('matcher', day.matched.size ? 'you matched' : 'Kabir matched')
    set('trial', inr(trialBalance(vouchers()).debit))
  })
}
