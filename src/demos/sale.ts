import { chair, inr, invoice, num, trialBalance } from '../books.ts'
import { change, closingStock, day, onChange, vouchers } from '../day.ts'
import { $$, setText } from '../dom.ts'

/** The sentence at 10:42. Changing it posts a different invoice, and everything on the page follows. */
export function sale(root: HTMLElement): void {
  const steps = $$<HTMLButtonElement>('[data-step]', root)
  const buyers = $$<HTMLButtonElement>('[data-customer]', root)
  const cols = 10
  const place = (i: number) => (i % cols) * 100 + Math.floor(i / cols)
  const stock = $$('.store .stock', root)
    .map((c, i) => ({ c, at: place(i) }))
    .sort((a, b) => a.at - b.at)
    .map(({ c }) => c)

  for (const b of steps) {
    b.addEventListener('click', () => {
      const qty = Math.min(chair.inStock, Math.max(1, day.sale.qty + Number(b.dataset.step)))
      change((d) => { d.sale = { ...d.sale, qty } })
    })
  }
  for (const b of buyers) {
    b.addEventListener('click', () => change((d) => { d.sale = { ...d.sale, customer: b.dataset.customer as typeof d.sale.customer } }))
  }

  onChange(() => {
    const inv = invoice(day.sale)
    const values: Record<string, string> = {
      qty: String(inv.qty),
      chairs: inv.qty === 1 ? 'Chair' : 'Chairs',
      name: inv.customer.name,
      place: inv.customer.place,
      taxable: num(inv.taxable),
      taxableR: inr(inv.taxable),
      cgst: num(inv.cgst),
      sgst: num(inv.sgst),
      igst: num(inv.igst),
      cgstR: inr(inv.cgst),
      sgstR: inr(inv.sgst),
      igstR: inr(inv.igst),
      total: inr(inv.total),
      left: String(chair.inStock - inv.qty),
      stock: inr(closingStock()),
      profit: inr(inv.qty * (chair.price - chair.cost)),
      trial: inr(trialBalance(vouchers()).debit),
    }
    for (const node of $$('[data-sale]', root)) setText(node, values[node.dataset.sale!])
    // The sold chairs leave the godown, the ones nearest the door first.
    stock.forEach((c, i) => c.classList.toggle('gone', i < inv.qty))
    for (const node of $$('[data-tax]', root)) node.hidden = (node.dataset.tax === 'igst') === inv.customer.sameState
    for (const b of buyers) b.setAttribute('aria-pressed', String(b.dataset.customer === day.sale.customer))
    for (const b of steps) b.disabled = b.dataset.step === '1' ? inv.qty >= chair.inStock : inv.qty <= 1
  })
}
