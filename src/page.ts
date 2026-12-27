import { inject } from '@vercel/analytics'
import { board } from './chrome.ts'
import { $, $$ } from './dom.ts'
import { motion } from './motion.ts'

inject()
board()

/** Inner pages load only the demos they hold. */
const demos: Record<string, () => Promise<(root: HTMLElement) => void>> = {
  rehearsal: async () => (await import('./demos/rehearsal.ts')).rehearsal,
  chain: async () => (await import('./demos/chain.ts')).chain,
  week: async () => (await import('./demos/week.ts')).week,
  lobby: async () => (await import('./demos/lobby.ts')).lobby,
  sketch: async () => (await import('./demos/sketch.ts')).sketch,
  ask: async () => (await import('./demos/ask.ts')).ask,
  order: async () => (await import('./demos/order.ts')).order,
  request: async () => (await import('./demos/request.ts')).request,
}

for (const root of $$('[data-demo]')) void demos[root.dataset.demo!]?.().then((start) => start(root))

motion()

// The page for a wrong address says which one it was, and offers the way back.
const asked = $('.lost-at')
if (asked) {
  $('code', asked)!.textContent = location.pathname
  asked.hidden = false
  const back = $<HTMLButtonElement>('.lost-back')!
  back.hidden = history.length < 2
  back.addEventListener('click', () => history.back())
}

// The guide arrives once the page is ready, so it never holds the page back.
const guide = () => void import('./owl.ts').then((m) => m.owl()).catch((e) => console.warn('The owl could not load', e))
if (document.readyState === 'complete') guide()
else addEventListener('load', guide)

/** Starting one demo film stops the others. */
document.addEventListener(
  'play',
  (e) => {
    for (const film of $$<HTMLVideoElement>('video')) if (film !== e.target) film.pause()
  },
  true,
)
