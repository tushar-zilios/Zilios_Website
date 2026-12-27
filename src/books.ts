/**
 * The books of Northwind Studio, the made-up furniture business used on the
 * site. Every figure a visitor sees comes from here, posted as real double
 * entry, so the numbers on different parts of a page always agree.
 */

export type Nature = 'asset' | 'liability' | 'equity' | 'income' | 'expense'

export const ledgers = {
  Bank: 'asset',
  'Petty Cash': 'asset',
  'Opening Stock': 'expense',
  'Kaveri Interiors': 'asset',
  'Harbour Cafe': 'asset',
  Purchases: 'expense',
  Rent: 'expense',
  Software: 'expense',
  Capital: 'equity',
  Sales: 'income',
  'GST Payable': 'liability',
  'Credit Card': 'liability',
} as const satisfies Record<string, Nature>

export type Ledger = keyof typeof ledgers

/** Positive amounts are debits, negative amounts are credits. */
export type Entry = readonly [Ledger, number]

export interface Voucher {
  kind: 'Opening' | 'Purchase' | 'Sales' | 'Payment' | 'Receipt' | 'Contra'
  what: string
  entries: readonly Entry[]
}

export const chair = { name: 'Ergo Chair', hsn: '9401', cost: 4000, price: 5000, inStock: 40 }
export const desk = { name: 'Study Desk', hsn: '9403', cost: 6000, price: 8000, inStock: 10 }
export const GST_RATE = 18

/** Everything posted before the day on the home page starts, on 4 January. */
export const earlier: readonly Voucher[] = [
  { kind: 'Opening', what: 'Opening balances', entries: [['Bank', 280000], ['Opening Stock', 220000], ['Capital', -500000]] },
  { kind: 'Purchase', what: '50 chairs from Meridian Woodworks', entries: [['Purchases', 200000], ['GST Payable', 36000], ['Bank', -236000]] },
  { kind: 'Sales', what: '30 chairs to Kaveri Interiors', entries: [['Bank', 177000], ['Sales', -150000], ['GST Payable', -27000]] },
  { kind: 'Sales', what: '20 chairs to Harbour Cafe', entries: [['Bank', 118000], ['Sales', -100000], ['GST Payable', -18000]] },
  { kind: 'Payment', what: 'Rent', entries: [['Rent', 25000], ['Bank', -25000]] },
  { kind: 'Contra', what: 'Cash for the counter', entries: [['Petty Cash', 10000], ['Bank', -10000]] },
  { kind: 'Payment', what: 'Drawing software, on the card', entries: [['Software', 6000], ['Credit Card', -6000]] },
]

export const customers = {
  kaveri: { name: 'Kaveri Interiors', place: 'Bengaluru, Karnataka', sameState: true },
  harbour: { name: 'Harbour Cafe', place: 'Panaji, Goa', sameState: false },
} as const

export type CustomerId = keyof typeof customers

export interface Sale {
  qty: number
  customer: CustomerId
}

export interface Invoice {
  qty: number
  customer: (typeof customers)[CustomerId]
  taxable: number
  cgst: number
  sgst: number
  igst: number
  tax: number
  total: number
  voucher: Voucher
}

/** GST splits by place of supply: CGST and SGST inside the state, IGST across states. */
export function invoice({ qty, customer }: Sale): Invoice {
  const who = customers[customer]
  const taxable = qty * chair.price
  const tax = (taxable * GST_RATE) / 100
  const half = tax / 2
  const total = taxable + tax
  return {
    qty,
    customer: who,
    taxable,
    cgst: who.sameState ? half : 0,
    sgst: who.sameState ? half : 0,
    igst: who.sameState ? 0 : tax,
    tax,
    total,
    voucher: {
      kind: 'Sales',
      what: `${qty} ${qty === 1 ? 'chair' : 'chairs'} to ${who.name}`,
      entries: [[who.name, total], ['Sales', -taxable], ['GST Payable', -tax]],
    },
  }
}

export function balances(vouchers: readonly Voucher[]): Map<Ledger, number> {
  const sums = new Map<Ledger, number>()
  for (const v of vouchers) for (const [ledger, amount] of v.entries) sums.set(ledger, (sums.get(ledger) ?? 0) + amount)
  return sums
}

export interface TrialRow {
  ledger: Ledger
  debit: number
  credit: number
}

export function trialBalance(vouchers: readonly Voucher[]) {
  const sums = balances(vouchers)
  const rows: TrialRow[] = (Object.keys(ledgers) as Ledger[])
    .filter((l) => (sums.get(l) ?? 0) !== 0)
    .map((ledger) => {
      const amount = sums.get(ledger) ?? 0
      return { ledger, debit: Math.max(amount, 0), credit: Math.max(-amount, 0) }
    })
  const debit = rows.reduce((n, r) => n + r.debit, 0)
  const credit = rows.reduce((n, r) => n + r.credit, 0)
  return { rows, debit, credit }
}

export function profitAndLoss(vouchers: readonly Voucher[], closingStock: number) {
  const sums = balances(vouchers)
  const of = (l: Ledger) => sums.get(l) ?? 0
  const sales = -of('Sales')
  const openingStock = of('Opening Stock')
  const purchases = of('Purchases')
  const gross = sales + closingStock - openingStock - purchases
  const rent = of('Rent')
  const software = of('Software')
  return { sales, openingStock, purchases, closingStock, gross, rent, software, net: gross - rent - software }
}

export function balanceSheet(vouchers: readonly Voucher[], closingStock: number) {
  const sums = balances(vouchers)
  const of = (l: Ledger) => sums.get(l) ?? 0
  const receivable = of('Kaveri Interiors') + of('Harbour Cafe')
  const assets = { bank: of('Bank'), cash: of('Petty Cash'), stock: closingStock, receivable }
  const owed = {
    capital: -of('Capital'),
    profit: profitAndLoss(vouchers, closingStock).net,
    gst: -of('GST Payable'),
    card: -of('Credit Card'),
  }
  const add = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0)
  return { assets, owed, totalAssets: add(assets), totalOwed: add(owed) }
}

export const stockValue = (chairsSold: number) => (chair.inStock - chairsSold) * chair.cost + desk.inStock * desk.cost

/** The bank statement that arrives at ten past five. It lists the same money the books already hold. */
export const statement = [
  { date: '1 Jan', text: 'NEFT KAVERI INTERIORS INV 0131', amount: 177000, match: 'Receipt, Kaveri Interiors' },
  { date: '2 Jan', text: 'RTGS MERIDIAN WOODWORKS', amount: -236000, match: 'Payment, Meridian Woodworks' },
  { date: '2 Jan', text: 'NEFT HARBOUR CAFE INV 0139', amount: 118000, match: 'Receipt, Harbour Cafe' },
  { date: '4 Jan', text: 'IMPS SHOP RENT JANUARY', amount: -25000, match: 'Payment, Rent' },
  { date: '4 Jan', text: 'CASH WDL SELF', amount: -10000, match: 'Contra, Petty Cash' },
] as const

export const statementOpening = 280000

export const inr = (n: number) => `${n < 0 ? '−' : ''}₹${Math.abs(n).toLocaleString('en-IN')}`
export const num = (n: number) => n.toLocaleString('en-IN')
