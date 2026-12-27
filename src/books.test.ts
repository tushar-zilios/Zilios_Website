import { describe, expect, it } from 'vitest'
import {
  balanceSheet, balances, chair, earlier, invoice, profitAndLoss, statement, statementOpening, stockValue, trialBalance,
  type CustomerId,
} from './books.ts'

const customers: CustomerId[] = ['kaveri', 'harbour']

describe('the example books', () => {
  it('has only balanced vouchers', () => {
    for (const v of earlier) expect(v.entries.reduce((n, [, a]) => n + a, 0), v.what).toBe(0)
  })

  it('starts the day at 7,65,000 on each side', () => {
    const tb = trialBalance(earlier)
    expect(tb.debit).toBe(765000)
    expect(tb.credit).toBe(765000)
  })

  it('stays balanced for every sale a visitor can make', () => {
    for (const customer of customers) {
      for (let qty = 1; qty <= chair.inStock; qty++) {
        const inv = invoice({ qty, customer })
        const all = [...earlier, inv.voucher]
        const tb = trialBalance(all)
        expect(tb.debit).toBe(tb.credit)
        expect(tb.debit).toBe(765000 + inv.total)
        expect(inv.cgst + inv.sgst + inv.igst).toBe(inv.tax)
        const stock = stockValue(qty)
        const bs = balanceSheet(all, stock)
        expect(bs.totalAssets).toBe(bs.totalOwed)
        expect(profitAndLoss(all, stock).net).toBe(19000 + qty * (chair.price - chair.cost))
      }
    }
  })

  it('splits GST by the state of the buyer', () => {
    expect(invoice({ qty: 2, customer: 'kaveri' })).toMatchObject({ taxable: 10000, cgst: 900, sgst: 900, igst: 0, total: 11800 })
    expect(invoice({ qty: 2, customer: 'harbour' })).toMatchObject({ cgst: 0, sgst: 0, igst: 1800, total: 11800 })
  })

  it('has a bank statement that agrees with the bank ledger', () => {
    const closing = statement.reduce((n, l) => n + l.amount, statementOpening)
    expect(closing).toBe(balances(earlier).get('Bank'))
  })
})
