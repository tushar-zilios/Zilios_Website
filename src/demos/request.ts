import { site } from '../../site/config.ts'
import { $, $$ } from '../dom.ts'

const names: Record<string, string> = { accounts: 'Accounts', tracker: 'Tracker', workspace: 'Workspace', people: 'People', zi: 'ZI' }

/** The booking is a sentence with gaps. Nothing leaves the page unless site/config.ts says where to send it. */
export function request(root: HTMLElement): void {
  const form = $<HTMLFormElement>('form', root)!
  const done = $('.sent', root)!
  const problem = $('.err', form)!
  const field = (n: string) => form.elements.namedItem(n) as HTMLInputElement

  // Gaps grow with what is written in them. Newer browsers do it in CSS.
  const grows = CSS.supports('field-sizing', 'content')
  const measure = document.createElement('span')
  measure.className = 'measure'
  form.append(measure)
  const fit = (input: HTMLInputElement) => {
    measure.style.font = getComputedStyle(input).font
    measure.style.letterSpacing = getComputedStyle(input).letterSpacing
    measure.style.fontStretch = getComputedStyle(input).fontStretch
    measure.textContent = input.value || input.placeholder
    input.style.width = `${Math.ceil(measure.getBoundingClientRect().width) + 10}px`
  }
  const gaps = $$<HTMLInputElement>('.gap', form)
  for (const g of gaps) {
    g.addEventListener('input', () => {
      if (!grows) fit(g)
      if (g.value.trim()) g.removeAttribute('aria-invalid')
    })
  }
  const fitAll = () => gaps.forEach(fit)
  if (!grows) {
    void document.fonts.ready.then(fitAll)
    addEventListener('resize', fitAll)
  }

  // The pricing page can hand over what was picked there.
  const from = new URLSearchParams(location.hash.slice(1))
  const extra: string[] = []
  for (const [k, v] of from) {
    const box = $<HTMLInputElement>(`[name=see][value="${k in names ? k : 'none'}"]`, form)
    const count = Number(v)
    if (box && count > 0 && count < 1000) {
      box.checked = true
      extra.push(`${names[k]} for ${count}`)
    }
  }
  const plan = from.get('plan')
  if (extra.length && plan && ['starter', 'team', 'business'].includes(plan)) {
    extra.push(`${plan[0].toUpperCase()}${plan.slice(1)} plan, billed ${from.get('bill') === 'yearly' ? 'by the year' : 'by the month'}`)
    const note = $('.picked', form)!
    note.textContent = `From the pricing page: ${extra.join(', ')}.`
    note.hidden = false
  }

  const text = () => {
    const see = $$<HTMLInputElement>('[name=see]:checked', form).map((b) => names[b.value])
    const awkward = field('awkward').value.trim()
    return [
      `${field('name').value.trim()} from ${field('company').value.trim()} would like a walkthrough of Zef.`,
      `What we do: ${field('trade').value.trim()}.`,
      `Reach me at: ${field('reach').value.trim()}.`,
      see.length ? `We want to see: ${see.join(', ')}.` : 'We want to see all of it.',
      extra.length ? `Picked on the pricing page: ${extra.join(', ')}.` : '',
      awkward ? `Our awkward question: ${awkward}` : '',
    ].filter(Boolean).join('\n')
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const missing = gaps.filter((g) => !g.value.trim())
    for (const g of gaps) {
      if (missing.includes(g)) g.setAttribute('aria-invalid', 'true')
      else g.removeAttribute('aria-invalid')
    }
    problem.hidden = !missing.length
    if (missing.length) {
      problem.textContent = `Fill in ${missing.map((g) => g.dataset.what).join(', ').replace(/, ([^,]*)$/, ' and $1')} to finish the sentence.`
      missing[0].focus()
      return
    }

    const message = text()
    const show = (title: string, line: string) => {
      $('h2', done)!.textContent = title
      $('.sent-line', done)!.textContent = line
      $('pre', done)!.textContent = message
      form.hidden = true
      done.hidden = false
      $('h2', done)!.focus()
    }
    if (site.walkthroughEndpoint) {
      const button = $<HTMLButtonElement>('[type=submit]', form)!
      button.disabled = true
      try {
        const res = await fetch(site.walkthroughEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message }) })
        if (!res.ok) throw new Error(String(res.status))
        show('Your request is with us.', 'We will write or call to agree on a time. This is what we received:')
      } catch {
        problem.textContent = 'The request did not go through. Check your connection and press the button again.'
        problem.hidden = false
      } finally {
        button.disabled = false
      }
      return
    }
    show(
      'Your request is ready.',
      site.contactEmail
        ? `Copy it and send it to ${site.contactEmail}.`
        : 'Nothing has been sent, because this site is not connected to an inbox yet. Copy the text to keep it.',
    )
  })
  if (site.walkthroughEndpoint) $('[type=submit]', form)!.textContent = 'Send my request'

  const copy = $<HTMLButtonElement>('.copy-request', done)!
  copy.addEventListener('click', async () => {
    const pre = $('pre', done)!
    try {
      await navigator.clipboard.writeText(pre.textContent ?? '')
      copy.textContent = 'Copied'
    } catch {
      getSelection()?.selectAllChildren(pre)
      copy.textContent = 'Selected, now press Ctrl+C'
    }
  })
  $<HTMLButtonElement>('.edit-request', done)!.addEventListener('click', () => {
    done.hidden = true
    form.hidden = false
    copy.textContent = 'Copy the request'
    gaps[0].focus()
  })
}
