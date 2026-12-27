import { inject } from '@vercel/analytics'
import { board, here } from './chrome.ts'
import { $ } from './dom.ts'
import { bank, chat, leave } from './demos/afternoon.ts'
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
  ['#leave', leave],
  ['#bank', bank],
  ['#books', books],
  ['.close', tally],
]
for (const [where, start] of demos) {
  const root = $(where)
  if (root) start(root)
}
