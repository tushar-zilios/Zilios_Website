/**
 * Furniture and people drawn from above, for the floor plan on the home page and the
 * room at the top of each inner page. One unit is one pixel at scale 1.
 * Used in HTML as <!--plan:name-->.
 */

type Turn = 0 | 90 | 180 | 270 | number

const at = (x: number, y: number, inner: string, turn: Turn = 0) =>
  `<g transform="translate(${x} ${y})${turn ? ` rotate(${turn})` : ''}">${inner}</g>`

/** A chair, 26 across, centred on its seat. The back is at the top. */
const seat = '<rect x="-11" y="-9" width="22" height="20" rx="5"/><path d="M-13 -5c0-7 5-9 13-9s13 2 13 9"/>'
const chair = (x: number, y: number, turn: Turn = 0) => at(x, y, seat, turn)

const box = (x: number, y: number, w: number, h: number, r = 2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`
const round = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}"/>`

/** A laptop, screen away from the chair below it. */
const laptop = (x: number, y: number, turn: Turn = 0) => at(x, y, '<rect x="-13" y="-8" width="26" height="17" rx="2"/><path d="M-14 -11h28"/>', turn)
const papers = (x: number, y: number, turn: Turn = 0) => at(x, y, '<rect x="-9" y="-12" width="18" height="24"/><path d="M-5 -6h10M-5 -1h10M-5 4h6"/>', turn)

const plant = (x: number, y: number, r = 16) =>
  at(
    x,
    y,
    `<circle r="${r * 0.42}"/>` +
      Array.from({ length: 9 }, (_, i) => `<path d="M0 0C${r * 0.3} ${-r * 0.5} ${r * 0.2} ${-r * 0.9} 0 ${-r}C${-r * 0.2} ${-r * 0.9} ${-r * 0.3} ${-r * 0.5} 0 0" transform="rotate(${i * 40})"/>`).join(''),
  )

const colours = { asha: '#8a5a2b', ben: '#2f5d9b', kabir: '#1f7a5c', meera: '#7b4aa0', dev: '#a8433a', leena: '#4d4d4d' } as const
type Name = keyof typeof colours

/** A person from above: shoulders, then a head with the same initial the product shows. */
const person = (who: Name, x: number, y: number, turn: Turn = 0) =>
  `<g transform="translate(${x} ${y})"><g class="person" data-person="${who}"><ellipse rx="20" ry="9.500" fill="${colours[who]}" transform="rotate(${turn})"/><circle r="12.500" fill="${colours[who]}" stroke="#fff" stroke-width="2"/><text y="4.600" text-anchor="middle">${who === 'leena' ? 'L' : who[0].toUpperCase()}</text></g></g>`

/** The spot in a room where a slip of paper lands. It draws nothing. */
const goal = (x: number, y: number) => `<circle data-to cx="${x}" cy="${y}" r="1" fill="none" stroke="none"/>`

/** The way something or somebody took. The line draws itself once when the page opens. */
const walked = (d: string) => `<path class="walked" pathLength="1" d="${d}"/>`

/** Chairs in rows. Each one can be taken away by a script. */
function stack(cols: number, rows: number, gapX = 31, gapY = 33, first = ''): string {
  let out = first
  for (let i = 0; i < cols * rows; i++) out += `<g class="stock" transform="translate(${16 + (i % cols) * gapX} ${17 + Math.floor(i / cols) * gapY})">${seat}</g>`
  return svg((cols - 1) * gapX + 32, (rows - 1) * gapY + 32, out, 'stack')
}

function svg(w: number, h: number, inner: string, cls = ''): string {
  return `<svg class="scene ${cls}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" focusable="false">${inner}</svg>`
}

/** Six chairs around a round table. */
const roundTable = (x: number, y: number, r: number, chairs: number, skip: number[] = []) =>
  Array.from({ length: chairs }, (_, i) => {
    if (skip.includes(i)) return ''
    const a = (i / chairs) * Math.PI * 2 - Math.PI / 2
    return chair(x + Math.cos(a) * (r + 17), y + Math.sin(a) * (r + 17), (a * 180) / Math.PI + 90)
  }).join('') + round(x, y, r)

const longTable = (x: number, y: number, w: number, h: number, seats: number) => {
  const step = w / seats
  return (
    Array.from({ length: seats }, (_, i) => chair(x + step * (i + 0.5), y - 9) + chair(x + step * (i + 0.5), y + h + 9, 180)).join('') +
    box(x, y, w, h, 3)
  )
}

export const plans: Record<string, () => string> = {
  /* home, one per room */
  'home-accounts': () =>
    svg(210, 132, chair(74, 100, 180) + box(16, 32, 128, 48) + box(144, 32, 40, 92) + laptop(74, 56) + papers(118, 56, 8) + papers(164, 74, -6) + papers(166, 82, 10) + person('kabir', 74, 101)),
  'home-godown': () => stack(3, 6, 31, 33, goal(31, 17)),
  'godown-40': () => stack(10, 4, 46, 44),
  'home-tracker': () =>
    svg(262, 136, goal(131, 67) + longTable(16, 38, 230, 58, 4) + laptop(103, 54, 180) + laptop(160, 81) + papers(212, 66, 12) + person('asha', 102, 28) + person('meera', 160, 107)),
  'home-workspace': () => svg(176, 168, goal(88, 84) + roundTable(88, 84, 42, 6) + papers(80, 76, -14) + laptop(100, 98, -30) + person('ben', 139, 113, 120)),
  'home-people': () =>
    svg(196, 128, `<path d="M20 116V52a28 28 0 0 1 28-28h92v28H56a8 8 0 0 0-8 8v56z"/>` + chair(92, 72, 180) + laptop(92, 38) + plant(136, 98, 18) + person('dev', 92, 74)),
  'home-zi': () => svg(120, 120, round(60, 60, 52) + `<path class="spark" d="M60 26l9.500 24.500L94 60l-24.500 9.500L60 94l-9.500-24.500L26 60l24.500-9.500z"/>`),
  'home-hall': () => svg(150, 48, box(4, 8, 100, 32, 5) + '<path d="M37 8v32M71 8v32"/>' + plant(130, 24, 18)),

  /* the room at the top of each inner page */
  accounts: () =>
    svg(
      640, 520,
      `<path class="partition" d="M404 -500v676M404 262v760"/><path class="swing" d="M404 262a86 86 0 0 1-86-86"/><path class="leaf" d="M404 176h-86"/>` +
        box(40, 70, 210, 78) + box(250, 70, 66, 0) + chair(140, 172, 180) + laptop(140, 112) + papers(196, 108, 9) + papers(204, 114, -7) + papers(78, 110, -4) +
        box(24, 300, 60, 180) + papers(54, 334) + papers(54, 372) + papers(54, 410) + papers(54, 448) +
        longTable(150, 356, 190, 70, 3) + papers(204, 390, -10) + laptop(276, 398) +
        plant(356, 474, 26) +
        walked('M222 112h44q24 0 24 24v58q0 24 24 24h112') + walked('M290 196v156') +
        person('kabir', 140, 174) + person('asha', 277, 438) +
        Array.from({ length: 40 }, (_, i) => chair(450 + (i % 5) * 38, 44 + Math.floor(i / 5) * 58)).join(''),
    ),
  tracker: () =>
    svg(
      640, 520,
      longTable(60, 74, 500, 96, 7) + laptop(168, 96, 180) + laptop(310, 148) + papers(238, 122, 14) + papers(420, 118, -9) + laptop(454, 96, 180) +
        box(60, 316, 230, 74) + chair(175, 420, 180) + laptop(175, 352) + papers(246, 350, 10) +
        roundTable(470, 380, 46, 5) + papers(470, 380, 20) + plant(596, 474, 28) + plant(24, 478, 20) +
        walked('M188 100h98q24 0 24 24v12') + walked('M310 204v104q0 40-40 40h-4') +
        person('asha', 167, 64) + person('meera', 310, 181) + person('dev', 453, 64) + person('kabir', 175, 422) + person('ben', 531, 360, 72),
    ),
  workspace: () =>
    svg(
      640, 520,
      roundTable(300, 262, 128, 8) + papers(256, 214, -18) + laptop(300, 352) + laptop(390, 262, -90) + papers(338, 214, 24) + laptop(210, 262, 90) +
        box(566, 150, 22, 224) + plant(74, 78, 30) + plant(600, 466, 26) + box(26, 376, 78, 128, 14) + '<path d="M90 392H42v96h48M42 440h48"/>' +
        person('asha', 300, 408) + person('kabir', 446, 262, 90) + person('meera', 403, 159, 45) + person('ben', 154, 262, 90),
    ),
  people: () =>
    svg(
      640, 520,
      `<path d="M70 250V120a60 60 0 0 1 60-60h190v62H146a14 14 0 0 0-14 14v114z"/>` + chair(232, 146, 180) + laptop(232, 92) + papers(98, 190) +
        [0, 1, 2, 3, 4].map((i) => box(60 + i * 62, 430, 54, 62)).join('') +
        [0, 1, 2, 3, 4].map((i) => `<path d="M${76 + i * 62} 444h22"/>`).join('') +
        box(440, 324, 144, 78, 14) + `<path d="M456 388V340h112v48M512 340v48"/>` + plant(596, 442, 28) + plant(400, 78, 24) + chair(480, 180) + chair(540, 180) + chair(600, 180) +
        person('dev', 232, 148) + person('asha', 482, 362) + person('ben', 330, 330, 20) + person('kabir', 400, 306, -16),
    ),
  zi: () =>
    svg(
      640, 520,
      round(330, 262, 196) + round(330, 262, 112) + `<path class="spark" d="M330 184l22 56 56 22-56 22-22 56-22-56-56-22 56-22z"/>` + walked('M330 408v-66') + chair(330, 432, 180) + plant(74, 440, 34) + person('asha', 330, 434),
    ),
  pricing: () => svg(640, 520, Array.from({ length: 44 }, (_, i) => chair(40 + (i % 9) * 68, 48 + Math.floor(i / 9) * 98)).join('') + person('asha', 176, 50) + person('kabir', 448, 147) + person('meera', 244, 245) + person('ben', 516, 343) + person('dev', 108, 441)),
  security: () =>
    svg(
      640, 520,
      `<path class="partition side" d="M7 -500v1522"/><path class="partition stacked" d="M-400 180H1"/><path class="partition" d="M0 180h120M206 180h176M468 180h672M320 180v80M320 346v676"/>` +
        `<path class="swing" d="M206 180a86 86 0 0 1-86 86"/><path class="leaf" d="M120 180v86"/><path class="leaf" d="M382 180h86"/><path class="leaf" d="M320 260v86"/>` +
        '<circle class="spark" cx="425" cy="180" r="12"/><circle class="spark" cx="320" cy="303" r="12"/>' +
        box(60, 40, 200, 60) + chair(160, 124, 180) + laptop(160, 72) + chair(480, 70) + box(440, 88, 90, 46) + [0, 1, 2].map((i) => box(40, 400 + i * 38, 200, 28)).join('') + box(400, 300, 190, 70) + chair(495, 394, 180) + laptop(495, 336) + plant(590, 470, 26) +
        person('asha', 160, 126) + person('ben', 164, 232) + person('kabir', 495, 396),
    ),
  walkthrough: () =>
    svg(
      640, 360,
      `<path class="partition" d="M170 -500v612M170 248v612"/><path class="swing" d="M238 112a68 68 0 0 1-68 68a68 68 0 0 1 68 68"/><path class="leaf" d="M170 112h68M170 248h68"/>` +
        roundTable(446, 180, 74, 6) + papers(420, 152, -16) + laptop(478, 214, 145) + plant(604, 40, 26) + plant(604, 322, 20) +
        walked('M92 180h208q34 0 48 18l6 8') +
        person('leena', 78, 180, 90) + person('asha', 446, 89) + person('ben', 525, 226, 120),
    ),
  /* a Pod with somebody at the door; src/demos/lobby.ts opens it */
  pod: () =>
    svg(
      640, 380,
      '<rect class="pod-room" x="27" y="27" width="406" height="326"/><path class="opening" d="M433 147v86"/><path class="leaf pod-leaf" d="M433 144v92"/>' +
        roundTable(216, 190, 66, 4) + laptop(216, 158, 180) + laptop(216, 224) + papers(182, 196, -12) + plant(80, 80, 24) + plant(388, 306, 20) +
        person('asha', 216, 107) + person('kabir', 216, 275) + person('leena', 552, 190, 90),
    ),
  lost: () =>
    svg(
      640, 520,
      `<path class="partition" d="M90 90h460v340H90z"/>` + `<path class="opening" d="M270 90h100"/><path class="swing" d="M370 90a100 100 0 0 1-100 100"/><path class="leaf" d="M270 90v100"/><path class="partition" d="M240 212h160"/>` + person('leena', 326, 168),
    ),
}
