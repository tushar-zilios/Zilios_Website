import { inject } from '@vercel/analytics'
import { board } from './chrome.ts'
import { $$ } from './dom.ts'

inject()
board()

/** Inner pages load only the demos they hold. */
const demos: Record<string, () => Promise<(root: HTMLElement) => void>> = {
  rehearsal: async () => (await import('./demos/rehearsal.ts')).rehearsal,
  chain: async () => (await import('./demos/chain.ts')).chain,
  week: async () => (await import('./demos/week.ts')).week,
  lobby: async () => (await import('./demos/lobby.ts')).lobby,
  sketch: async () => (await import('./demos/sketch.ts')).sketch,
  clockin: async () => (await import('./demos/clockin.ts')).clockin,
  payslip: async () => (await import('./demos/payslip.ts')).payslip,
  ask: async () => (await import('./demos/ask.ts')).ask,
  order: async () => (await import('./demos/order.ts')).order,
  request: async () => (await import('./demos/request.ts')).request,
}

for (const root of $$('[data-demo]')) void demos[root.dataset.demo!]?.().then((start) => start(root))
