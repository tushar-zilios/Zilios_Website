export const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel)
export const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)]

export const still = matchMedia('(prefers-reduced-motion: reduce)')

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (cls) node.className = cls
  if (html) node.innerHTML = html
  return node
}

export const icon = (name: string) => `<svg class="i" aria-hidden="true"><use href="#i-${name}"/></svg>`

/** Changes text and, when it really changed, marks it for a moment. */
export function setText(node: Element, text: string, mark = true): void {
  if (node.textContent === text) return
  node.textContent = text
  if (!mark || still.matches || !node.classList.contains('live')) return
  node.classList.remove('pop')
  void (node as HTMLElement).offsetWidth
  node.classList.add('pop')
}

/** Tabs with arrow keys, Home and End, as in the product. */
export function tabs(list: HTMLElement, onPick: (tab: HTMLButtonElement) => void): void {
  const all = $$<HTMLButtonElement>('[role=tab]', list)
  const pick = (tab: HTMLButtonElement, focus = false) => {
    for (const t of all) {
      const on = t === tab
      t.setAttribute('aria-selected', String(on))
      t.tabIndex = on ? 0 : -1
    }
    if (focus) tab.focus()
    onPick(tab)
  }
  all.forEach((tab, i) => {
    tab.addEventListener('click', () => pick(tab))
    tab.addEventListener('keydown', (e) => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: all.length - 1 }[e.key]
      if (to === undefined) return
      e.preventDefault()
      pick(all[(to + all.length) % all.length], true)
    })
  })
}
