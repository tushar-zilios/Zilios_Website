import { describe, expect, it } from 'vitest'
import { journal, payslip } from './payroll.ts'

describe('the example payslip', () => {
  it('caps the PF wage at 15,000', () => {
    expect(payslip(20000, 0).pfEmployee).toBe(1200)
    expect(payslip(30000, 0).pfEmployee).toBe(1800)
    expect(payslip(90000, 0).pfEmployee).toBe(1800)
  })

  it('charges ESI only up to a gross of 21,000', () => {
    expect(payslip(21000, 0).esiEmployee).toBe(157.5)
    expect(payslip(21000, 0).esiEmployer).toBe(682.5)
    expect(payslip(22000, 0).esiEmployee).toBe(0)
  })

  it('takes a flat tenth above 2,50,000 a year', () => {
    expect(payslip(20000, 0).tds).toBe(0)
    expect(payslip(50000, 0).tds).toBe(2916.67)
  })

  it('takes unpaid days off every part of the salary', () => {
    const p = payslip(31000, 2)
    expect(p.gross).toBe(29000)
    expect(p.basic).toBe(14500)
  })

  it('drafts a journal that balances for every salary and every number of days', () => {
    for (let gross = 12000; gross <= 120000; gross += 1000) {
      for (let days = 0; days <= 10; days++) {
        const rows = journal(payslip(gross, days))
        const debit = rows.reduce((n, r) => n + r.debit, 0)
        const credit = rows.reduce((n, r) => n + r.credit, 0)
        expect(debit).toBeCloseTo(credit, 2)
      }
    }
  })
})
