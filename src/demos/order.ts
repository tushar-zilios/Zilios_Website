import { site } from '../../site/config.ts'
import { inr } from '../books.ts'
import { $, $$ } from '../dom.ts'

type Tier = 'starter' | 'team' | 'business'
const modules = { accounts: 'Accounts', tracker: 'Tracker', workspace: 'Workspace', people: 'People', zi: 'ZI' } as const
type Module = keyof typeof modules

/** One chair for each person. A room holds sixty before the rest are only counted. */
const seats = (n: number) => `<span class="seats" aria-hidden="true">${'<i></i>'.repeat(Math.min(n, 60))}${n > 60 ? `and ${n - 60} more` : ''}</span>`

/** Adds up an order. While site/config.ts has no prices it counts seats and hands the order to the walkthrough form. */
export function order(root: HTMLElement): void {
  const rows = $$('[data-module]', root)
  const out = $('.order-list', root)!
  const total = $('.order-total', root)!
  const go = $<HTMLAnchorElement>('.order-go', root)!

  const draw = () => {
    const tier = $<HTMLInputElement>('[name=tier]:checked', root)!.value as Tier
    const yearly = $<HTMLInputElement>('[name=bill]:checked', root)!.value === 'yearly'
    const picked = rows
      .map((row) => {
        const id = row.dataset.module as Module
        const count = $<HTMLInputElement>('input[type=number]', row)!
        const on = $<HTMLInputElement>('input[type=checkbox]', row)!.checked
        count.disabled = !on
        row.classList.toggle('on', on)
        const people = Math.min(999, Math.max(1, Math.round(Number(count.value)) || 1))
        return { id, on, people, price: site.prices[id]?.[tier] ?? null }
      })
      .filter((r) => r.on)

    const priced = picked.length > 0 && picked.every((r) => r.price !== null)
    out.innerHTML = picked.length
      ? picked
          .map((r) => {
            const who = `${r.people} ${r.people === 1 ? 'person' : 'people'}`
            const cost = r.price === null ? '' : `, ${inr(r.price * r.people * (yearly ? 12 : 1))}`
            return `<li class="in-${r.id}"><b>${modules[r.id]}</b><span>${who}${cost}</span>${seats(r.people)}</li>`
          })
          .join('')
      : '<li>Nothing yet. Tick a module to start.</li>'
    const all = picked.reduce((n, r) => n + r.people, 0)
    total.textContent = !picked.length
      ? ''
      : priced
        ? `${inr(picked.reduce((n, r) => n + r.price! * r.people, 0) * (yearly ? 12 : 1))} a ${yearly ? 'year' : 'month'}`
        : `${all} ${all === 1 ? 'seat' : 'seats'} on ${tier[0].toUpperCase() + tier.slice(1)}, billed ${yearly ? 'by the year' : 'by the month'}.`
    const base = go.href.split('#')[0]
    go.href = picked.length ? `${base}#${picked.map((r) => `${r.id}=${r.people}`).join('&')}&plan=${tier}&bill=${yearly ? 'yearly' : 'monthly'}` : base
  }
  root.addEventListener('input', draw)
  for (const row of rows) {
    const count = $<HTMLInputElement>('input[type=number]', row)!
    for (const b of $$<HTMLButtonElement>('[data-by]', row)) {
      b.addEventListener('click', () => {
        const box = $<HTMLInputElement>('input[type=checkbox]', row)!
        box.checked = true
        count.value = String(Math.min(999, Math.max(1, Number(count.value) + Number(b.dataset.by))))
        draw()
      })
    }
  }
  draw()
}
