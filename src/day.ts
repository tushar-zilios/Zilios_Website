import { earlier, invoice, stockValue, type Sale } from './books.ts'

/** What the visitor has done so far. Every demo on the page reads and writes this one record. */
export const day = {
  sale: { qty: 2, customer: 'kaveri' } as Sale,
  meeting: 'Site meeting at Kaveri',
  meetingMade: false,
  leaveApproved: false,
  matched: new Set<number>(),
}

type Listener = () => void
const listeners = new Set<Listener>()

export function onChange(fn: Listener): void {
  listeners.add(fn)
  fn()
}

export function change(fn: (d: typeof day) => void): void {
  fn(day)
  for (const l of listeners) l()
}

export const vouchers = () => [...earlier, invoice(day.sale).voucher]
export const closingStock = () => stockValue(day.sale.qty)
