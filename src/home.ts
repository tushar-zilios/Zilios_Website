import { inject } from '@vercel/analytics'
import { board, here } from './chrome.ts'
import { $ } from './dom.ts'
import { motion } from './motion.ts'
import { bank, chat } from './demos/afternoon.ts'
import { building } from './demos/building.ts'
import { books, tally } from './demos/evening.ts'
import { keyboard } from './demos/keys.ts'
import { sale } from './demos/sale.ts'
import { tasks } from './demos/tasks.ts'

inject()
board()
here()

const demos: [string, (root: HTMLElement) => void][] = [
  ['.building', building],
  ['#sale', sale],
  ['.keyboard', keyboard],
  ['#tasks', tasks],
  ['#chat', chat],
  ['#bank', bank],
  ['#books', books],
  ['.close', tally],
]
for (const [where, start] of demos) {
  const root = $(where)
  if (root) start(root)
}
motion()

// The guide arrives once the page is ready, so it never holds the page back.
const guide = () => void import('./owl.ts').then((m) => m.owl()).catch((e) => console.warn('The owl could not load', e))
if (document.readyState === 'complete') guide()
else addEventListener('load', guide)
