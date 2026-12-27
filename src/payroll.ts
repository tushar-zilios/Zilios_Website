/**
 * A payslip worked out the way Zef HRMS does it with its default India settings.
 * Source: Zef-hrms/src/internal/handlers/payroll/compute.go and models/payroll_tax_config.go
 */
export const rules = {
  pfRate: 0.12,
  pfWageCeiling: 15000,
  esiEmployeeRate: 0.0075,
  esiEmployerRate: 0.0325,
  esiGrossCeiling: 21000,
  tdsExemptAnnual: 250000,
  tdsFlatRate: 0.1,
}

const round = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100

export interface Payslip {
  basic: number
  hra: number
  allowance: number
  gross: number
  pfEmployee: number
  pfEmployer: number
  esiEmployee: number
  esiEmployer: number
  tds: number
  net: number
}

/** Half the salary is basic, a fifth is house rent, the rest is an allowance. */
export function payslip(monthlyGross: number, unpaidDays: number, daysInMonth = 31): Payslip {
  const present = Math.max(0, daysInMonth - Math.min(daysInMonth, Math.max(0, unpaidDays)))
  const part = (amount: number) => round((amount * present) / daysInMonth)
  const basic = part(monthlyGross * 0.5)
  const hra = part(monthlyGross * 0.2)
  const allowance = part(monthlyGross * 0.3)
  const gross = round(basic + hra + allowance)

  const pfWage = Math.min(basic, rules.pfWageCeiling)
  const pf = round(pfWage * rules.pfRate)
  const covered = gross <= rules.esiGrossCeiling
  const esiEmployee = covered ? round(gross * rules.esiEmployeeRate) : 0
  const esiEmployer = covered ? round(gross * rules.esiEmployerRate) : 0
  const tds = round((Math.max(0, gross * 12 - rules.tdsExemptAnnual) * rules.tdsFlatRate) / 12)
  return {
    basic, hra, allowance, gross,
    pfEmployee: pf, pfEmployer: pf, esiEmployee, esiEmployer, tds,
    net: Math.max(0, round(gross - pf - esiEmployee - tds)),
  }
}

/** The journal a payroll run drafts for the accountant. Lines of nothing are left out. */
export function journal(p: Payslip): { ledger: string; debit: number; credit: number }[] {
  return [
    { ledger: 'Salary Expense', debit: round(p.gross + p.pfEmployer + p.esiEmployer), credit: 0 },
    { ledger: 'PF Payable', debit: 0, credit: round(p.pfEmployee + p.pfEmployer) },
    { ledger: 'ESI Payable', debit: 0, credit: round(p.esiEmployee + p.esiEmployer) },
    { ledger: 'TDS Payable', debit: 0, credit: p.tds },
    { ledger: 'Net Pay Payable', debit: 0, credit: p.net },
  ].filter((r) => r.debit || r.credit)
}
