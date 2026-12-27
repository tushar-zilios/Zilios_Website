import { $, el } from '../dom.ts'

/**
 * Where Shift and a letter go inside the Accountant section.
 * Source: Zef-frontend/src/components/Extensions/accountant/AccountantSidebar/data.ts
 */
export const sections: Record<string, [name: string, what: string]> = {
  Q: ['Quotes', 'Sales and purchase quotes as cards, a board or a list'],
  W: ['Voucher Walkthrough', 'Step through vouchers and watch the reports change before you post'],
  E: ['Expenses', 'What was spent, from which account, for which project'],
  R: ['Reports', '18 reports in five groups, from trial balance to stock ageing'],
  T: ['TDS', 'Deductions, challans, certificates and quarterly data'],
  Y: ['Payments', 'Money going out, on its own or against bills'],
  U: ['Equity & Cap Table', 'Shareholders, funding rounds, ESOP, dividends'],
  I: ['Inventory', 'Items, godowns, price sheets, movements and adjustments'],
  O: ['Settings', 'Branches, financial years, custom fields, import and export'],
  P: ['Purchase', 'Bills, orders, returns, requisitions and receipt notes'],
  A: ['Accountant', 'Chart of accounts, budgets, and an invitation for your outside accountant'],
  S: ['Sales', 'Invoices, recurring invoices, sales orders, returns and approvals'],
  D: ['Day Book', 'Every voucher by date'],
  G: ['GST', 'GSTR-1, 2B and 3B working, input credit, reverse charge, challans'],
  H: ['Receipt', 'Money coming in, on its own or against invoices'],
  K: ['Debt & Loans', 'Schedules, interest, prepayments and rate changes'],
  L: ['Accounts Info', 'Ledgers, groups and the chart of accounts'],
  X: ['Fixed Assets', 'The register, depreciation, sale and scrapping'],
  C: ['Customers', 'Balances, ageing and credit limits'],
  V: ['Vendors', 'GSTIN, PAN, terms, TDS section and bank details beside their bills'],
  B: ['Banking', 'Bank, card and cash accounts, and matching with the statement'],
  N: ['Income', 'Money earned outside invoices'],
  M: ['Manual Journal', 'Debit and credit rows, posted only when they balance'],
}

const rows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']

export function keyboard(root: HTMLElement): void {
  const deck = $('.deck', root)!
  const say = $('.keysay', root)!
  const keys = new Map<string, HTMLElement>()

  rows.forEach((letters, r) => {
    const row = el('div', 'krow')
    if (r === 2) row.append(el('div', 'key shift', '<b>Shift</b><span>hold</span>'))
    for (const letter of letters) {
      const to = sections[letter]
      const key = el('div', to ? 'key' : 'key free', `<b>${letter}</b><span>${to ? to[0].replace('&', '&amp;') : ''}</span>`)
      key.dataset.key = letter
      keys.set(letter, key)
      row.append(key)
    }
    deck.append(row)
  })

  let held = 'S'
  const press = (letter: string) => {
    const key = keys.get(letter)
    if (!key) return
    for (const k of keys.values()) k.classList.toggle('down', k === key)
    held = letter
    const to = sections[letter]
    $('b', say)!.textContent = letter
    $('span', say)!.innerHTML = to
      ? `<strong>${to[0].replace('&', '&amp;')}</strong>${to[1].replace('&', '&amp;')}`
      : '<strong>Free</strong>Three letters are still looking for a job'
  }
  press(held)

  // Letters are only listened to while the keyboard itself has focus, so page shortcuts stay untouched.
  root.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    if (e.key === 'Escape') return root.blur()
    const letter = e.key.toUpperCase()
    if (letter.length !== 1 || !keys.has(letter)) return
    e.preventDefault()
    press(letter)
  })
  deck.addEventListener('pointerover', (e) => {
    const letter = (e.target as Element).closest<HTMLElement>('.key')?.dataset.key
    if (letter && e.pointerType === 'mouse') press(letter)
  })
  deck.addEventListener('click', (e) => {
    const letter = (e.target as Element).closest<HTMLElement>('.key')?.dataset.key
    if (letter) press(letter)
  })
}

