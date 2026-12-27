/**
 * What the owl does when you press it, on the page and in the 3D plan. Every room has
 * acts of its own: a movement, a face, a few things that float up, and something to say.
 * They are dealt like cards, so you see each before one comes round again.
 */
import * as THREE from 'three'

export type Move =
  | 'twirl' | 'flip' | 'dance' | 'flap' | 'bounce' | 'shy' | 'puff' | 'nuzzle'
  | 'huff' | 'count' | 'stamp' | 'cheer' | 'sing' | 'magic' | 'sneak' | 'bow' | 'wave' | 'doze' | 'startle' | 'dizzy' | 'slide'
export type Face = 'smile' | 'open' | 'wide' | 'wink' | 'sleepy' | 'shut' | 'squint' | 'love' | 'angry' | 'grumpy'
export type Scene = 'hall' | 'accounts' | 'tracker' | 'workspace' | 'zi' | 'pricing' | 'security' | 'walkthrough' | 'lost'

export interface Act {
  move: Move
  face: Face
  say: string
  bits: string
}

const act = (move: Move, face: Face, bits: string, say: string): Act => ({ move, face, bits, say })

const ACTS: Record<Scene, Act[]> = {
  hall: [
    act('wave', 'smile', '♥', 'Hoo, me? Hello!'),
    act('nuzzle', 'love', '♥♥✦', 'You’re my favourite visitor. Don’t tell.'),
    act('twirl', 'wide', '✦', 'Wheee!'),
    act('dance', 'wink', '♪♫', 'I practised that all night.'),
    act('shy', 'shut', '♥', 'My feathers! I just did them.'),
    act('bounce', 'wide', '♥✦', 'That tickles!'),
  ],
  accounts: [
    act('count', 'squint', '₹', 'One, two, three… don’t make me lose count.'),
    act('stamp', 'wink', '✓', 'Approved. Stamped. Adorable.'),
    act('flip', 'wide', '₹✦', 'Debit, credit, backflip!'),
    act('cheer', 'love', '₹♥', 'It balances! It actually balances!'),
    act('dizzy', 'wide', '%', 'Too much GST. The room is spinning.'),
  ],
  tracker: [
    act('cheer', 'smile', '✓', 'Done! Tick that one off.'),
    act('startle', 'wide', '!', 'A deadline? Where? Oh. Friday.'),
    act('slide', 'wink', '✓✦', 'Moving this card to Done, smoothly.'),
    act('stamp', 'squint', '✓', 'Blocked? Not on my watch.'),
    act('flap', 'love', '✓♥', 'Sprint finished. I flew the last bit.'),
  ],
  workspace: [
    act('sing', 'shut', '♪♫', 'La la… this call is on mute, right?'),
    act('wave', 'open', '♥', 'Can you hear me? Can you see me?'),
    act('doze', 'sleepy', 'z', 'Lovely meeting. I was listening. Zz…'),
    act('dance', 'smile', '♪', 'Calendar’s clear. Dance break!'),
    act('nuzzle', 'love', '✉♥', 'You’ve got mail. It’s a hug.'),
  ],
  zi: [
    act('magic', 'shut', '✦✧', 'Thinking very magical thoughts…'),
    act('twirl', 'wide', '✦✧✦', 'Ta-da! Deck drafted.'),
    act('bow', 'wink', '✦', 'At your service. Just ask.'),
    act('puff', 'squint', '?✦', 'Hmm. Is that a bill in your pocket?'),
    act('flap', 'love', '✧♥', 'I did the errand. And a victory lap.'),
  ],
  pricing: [
    act('count', 'squint', '₹', 'Counting chairs. One for you, one for me.'),
    act('puff', 'wide', '✦', 'Look how much room you get!'),
    act('sneak', 'wink', '♥', 'Psst. Take only the rooms you need.'),
    act('bow', 'smile', '♥', 'Hugs are free on every plan.'),
  ],
  security: [
    act('sneak', 'squint', '?', 'Who goes there? …Oh, it’s you.'),
    act('stamp', 'open', '✓', 'Badge checked. You may pat the owl.'),
    act('shy', 'shut', '✦', 'I never look when you type passwords.'),
    act('startle', 'wide', '!', 'Did somebody leave a key out?'),
    act('bow', 'wink', '✓', 'Your secrets are safe under my wing.'),
  ],
  walkthrough: [
    act('wave', 'love', '♥', 'Come in! I put the kettle on.'),
    act('cheer', 'smile', '✦♥', 'Yay, a visitor with questions!'),
    act('bow', 'wink', '✦', 'Allow me to hold the door.'),
    act('bounce', 'wide', '!♥', 'Ooh, pick me for the tour!'),
  ],
  lost: [
    act('dizzy', 'wide', '?', 'Which way was the door again?'),
    act('shy', 'sleepy', '?', 'I’m not lost. I’m exploring.'),
    act('wave', 'smile', '♥', 'This way out. Probably.'),
  ],
}
/** Only in the dark. */
const NIGHT: Act[] = [
  act('doze', 'sleepy', 'z', 'Owls stay up late. This one is trying.'),
  act('startle', 'wide', '✦', 'I was NOT asleep.'),
  act('flap', 'open', '✧', 'Night shift. My favourite.'),
]

/** How long each takes, in milliseconds. */
export const LASTS: Record<Move, number> = {
  huff: 1700, twirl: 900, flip: 1000, dance: 1700, flap: 1400, bounce: 1300, shy: 1900, puff: 1100, nuzzle: 1600,
  count: 1800, stamp: 1200, cheer: 1300, sing: 2200, magic: 2200, sneak: 2000, bow: 1400, wave: 1700, doze: 2600, startle: 1100, dizzy: 1900, slide: 1800,
}

export function deck<T>(cards: T[]): () => T {
  let hand: T[] = []
  let last: T | undefined
  return () => {
    if (!hand.length) {
      hand = cards.map((c) => [Math.random(), c] as const).sort((a, b) => a[0] - b[0]).map(([, c]) => c)
      // never the same card twice across a new shuffle
      if (hand[hand.length - 1] === last) hand.reverse()
    }
    return (last = hand.pop()!)
  }
}

const decks = new Map<string, () => Act>()

export function nextAct(scene: Scene, dark: boolean): Act {
  const key = `${scene}${dark}`
  if (!decks.has(key)) decks.set(key, deck(dark ? [...ACTS[scene], ...NIGHT] : ACTS[scene]))
  return decks.get(key)!()
}

/**
 * Being picked up. It minds more each time: `GRAB` is said as it leaves the floor,
 * `HELD` while it dangles, `SHAKEN` if you wave it about.
 */
export const GRAB = [
  ['Hey! Put me down!', 'Excuse me?! I was standing there.', 'Whoa! Not the feathers!'],
  ['Again?! I have work to do.', 'Unhand this owl at once!', 'I am NOT a paperweight.'],
  ['That’s it. I’m writing this up.', 'HOO do you think you are?!', 'I will remember this. Forever.'],
]
export const HELD = [
  'My legs are just dangling here.',
  'I have wings, you know. I can manage.',
  'Is this a kidnapping? Be honest.',
  'Higher. No, lower. No, DOWN.',
  'I’m counting to three. One…',
  'This is very undignified.',
]
export const SHAKEN = ['Stop shaking me!', 'I’m going to be sick!', 'My coffee! It’s coming back!', 'The whole room is wobbling!']

/** Back on its feet: the telling off. */
const SULKS: Act[] = [
  act('huff', 'angry', '#!', 'Hmph! Don’t do that again.'),
  act('shy', 'grumpy', '…', 'I’m not talking to you.'),
  act('stamp', 'angry', '!?', 'I walked all the way back. Rude.'),
  act('puff', 'angry', '#', 'Look at my feathers. LOOK.'),
  act('huff', 'grumpy', '…', 'Fine. Apology biscuits, please.'),
]
const DIZZY: Act = act('dizzy', 'wide', '✦?', 'Which one of you shook me?')
/** Shaken too far: what it says going down, and on waking with no memory of any of it. */
export const FAINTING = ['Whoaaa… so many birds…', 'The floor is… the ceiling…', 'Tell my eggs… I love them…']
const WORDS = ['banana', 'spoon', 'Tuesday', 'pickle', 'umbrella', 'noodle', 'invoice', 'penguin', 'waffle', 'teapot', 'sock', 'marmalade', 'stapler', 'cloud', 'mango', 'bicycle', 'pudding', 'kazoo', 'cactus', 'button', 'moonbeam', 'potato', 'trumpet', 'jelly']
/** Three words with nothing to do with each other, different every time it comes round. */
export function woke() {
  const left = [...WORDS]
  const [a, b, c] = Array.from({ length: 3 }, () => left.splice(Math.floor(Math.random() * left.length), 1)[0]!)
  return `${a![0]!.toUpperCase()}${a!.slice(1)}… ${b}… ${c}?`
}

/** How long it stays cross after being set down, before it gets something nice. */
export const CROSS = 5000
/** Still sulking: what it mutters now and then, and what a press gets you. */
export const MUTTER = ['Still cross.', 'Don’t look at me.', 'I’m composing a complaint.', 'Hmph.', 'My dignity has not recovered.']
export const NOT_YET = ['Nope. Not yet.', 'No pats. I’m busy being cross.', 'Talk to the wing.', 'Too soon.']
const sulks = deck(SULKS)
export const nextSulk = (shaken: boolean) => (shaken ? DIZZY : sulks())

/** The shape of a movement at u (0 to 1): turns are in radians, `rise` and `shift` in owl heights. */
export function pose(move: Move, u: number) {
  const p = { turn: 0, flip: 0, tilt: 0, lean: 0, rise: 0, shift: 0, air: 0, flapping: 0, press: 0, step: 0, swell: 0, wave: 0, gx: 0, gy: 0 }
  const arc = Math.sin(u * Math.PI)
  const ease = u * u * (3 - 2 * u)
  const hold = Math.min(1, u * 5, (1 - u) * 5) // in, stay, out
  const sin = (turns: number) => Math.sin(u * Math.PI * 2 * turns)
  if (move === 'twirl') {
    p.turn = ease * Math.PI * 4
    p.rise = arc * 0.3
    p.air = arc * 0.6
  } else if (move === 'flip') {
    p.flip = -ease * Math.PI * 2
    p.rise = arc * 0.75
    p.air = arc
  } else if (move === 'dance') {
    p.tilt = sin(4) * 0.3
    p.turn = sin(2) * 0.5
    p.rise = Math.abs(sin(4)) * 0.09
    p.step = sin(4)
    p.air = 0.25
  } else if (move === 'flap') {
    p.rise = arc * 0.9
    p.air = 1
    p.flapping = 1
  } else if (move === 'bounce') {
    const hop = Math.abs(sin(1.5))
    p.rise = hop * 0.42 * (1 - u * 0.6)
    p.press = (1 - hop) * 0.16
  } else if (move === 'shy') {
    // turns its back, then peeks over a shoulder
    const away = Math.min(1, u * 4, (1 - u) * 4)
    p.turn = away * Math.PI - (u > 0.45 && u < 0.72 ? Math.sin(((u - 0.45) / 0.27) * Math.PI) * 1.1 : 0)
    p.press = away * 0.1
  } else if (move === 'puff') {
    p.swell = arc * 0.28 + sin(3) * 0.05 * (1 - u)
    p.air = arc * 0.5
  } else if (move === 'nuzzle') {
    p.tilt = sin(2) * 0.24
    p.turn = sin(1) * 0.3
    p.press = arc * 0.06
  } else if (move === 'huff') {
    // stamps its feet, chest out, then turns its beak up
    const cross = u < 0.6 ? Math.sin((u / 0.6) * Math.PI * 4) : 0
    p.step = cross
    p.rise = Math.abs(cross) * 0.12
    p.tilt = cross * 0.12
    p.swell = 0.12 * hold
    const away = u > 0.6 ? Math.sin(((u - 0.6) / 0.4) * Math.PI) : 0
    p.turn = away * 1.1
    p.lean = -0.25 * away
  } else if (move === 'count') {
    // head down over the coins, one nod to each
    p.lean = hold * 0.28 + Math.abs(sin(2.5)) * 0.14 * hold
    p.gx = sin(2.5)
    p.gy = -0.8 * hold
    p.step = sin(2.5) * 0.5
  } else if (move === 'stamp') {
    // up, hang, and down hard
    p.rise = u < 0.55 ? Math.sin((u / 0.55) * Math.PI * 0.5) * 0.6 : u < 0.68 ? 0.6 * (1 - (u - 0.55) / 0.13) : 0
    p.air = u < 0.6 ? 0.9 : 0
    p.press = u > 0.68 ? 0.3 * (1 - (u - 0.68) / 0.32) : 0
  } else if (move === 'cheer') {
    p.rise = Math.abs(sin(1.5)) * 0.5
    p.air = hold
    p.flapping = hold
    p.lean = -0.18 * hold
    p.tilt = sin(3) * 0.1
  } else if (move === 'sing') {
    p.tilt = sin(2) * 0.2
    p.lean = -0.22 * hold
    p.rise = Math.abs(sin(4)) * 0.04
    p.swell = Math.max(0, sin(4)) * 0.05
    p.wave = hold * 0.3
  } else if (move === 'magic') {
    p.rise = hold * 0.55 + sin(2) * 0.06 * hold
    p.turn = ease * Math.PI * 2
    p.air = hold * 0.8
    p.flapping = 0.2
  } else if (move === 'sneak') {
    // leans out one way, then the other, checking
    p.shift = sin(1) * 0.35
    p.tilt = sin(1) * -0.22
    p.turn = sin(1) * 0.7
    p.press = 0.12 * hold
    p.gx = sin(1)
  } else if (move === 'bow') {
    p.lean = arc * arc * 0.75
    p.wave = arc * 0.8
    p.press = arc * 0.08
  } else if (move === 'wave') {
    p.wave = hold * (0.85 + sin(4) * 0.4)
    p.tilt = -0.1 * hold
    p.rise = Math.abs(sin(2)) * 0.05
  } else if (move === 'doze') {
    // nods off, sinking, then wakes with a jerk
    const down = u < 0.8 ? u / 0.8 : 0
    p.lean = down * 0.34
    p.tilt = down * 0.22
    p.press = down * 0.12 + sin(3) * 0.02
    p.rise = u >= 0.8 ? Math.sin(((u - 0.8) / 0.2) * Math.PI) * 0.22 : 0
  } else if (move === 'startle') {
    p.rise = Math.sin(Math.min(1, u * 2.2) * Math.PI) * 0.55
    p.lean = -0.3 * Math.sin(Math.min(1, u * 1.6) * Math.PI)
    p.air = u < 0.5 ? 1 : 0
    p.flapping = u < 0.5 ? 1 : 0
    p.shift = sin(9) * 0.03 * (1 - u) // still trembling
  } else if (move === 'dizzy') {
    const fade = 1 - u * u
    p.tilt = Math.sin(u * Math.PI * 6) * 0.3 * fade
    p.lean = Math.cos(u * Math.PI * 6) * 0.22 * fade
    p.shift = Math.sin(u * Math.PI * 4) * 0.12 * fade
    p.gx = Math.cos(u * Math.PI * 10) * fade
    p.gy = Math.sin(u * Math.PI * 10) * fade
  } else {
    // slide: a smooth glide out and back
    p.shift = sin(1) * 0.6
    p.tilt = -Math.cos(u * Math.PI * 2) * 0.14 * hold
    p.turn = -sin(1) * 0.35
    p.step = sin(5) * 0.4
  }
  return p
}

/**
 * How far forward the eye and face reach, on a grid over one eye. Each triangle is
 * drawn into the grid, which takes a few milliseconds; casting a ray at every point
 * froze the page as the owl arrived.
 */
function surface(parts: any[], model: any, mid: any, half: number, back: number) {
  const n = 36
  const toModel = model.matrixWorld.clone().invert()
  const grid = new Array<number>((n + 1) * (n + 1)).fill(-Infinity)
  const cell = (2 * half) / n
  const draw = (mesh: any) => {
    const position = mesh.geometry.attributes.position
    const into = toModel.clone().multiply(mesh.matrixWorld)
    // grid coordinates across and up, model depth
    const points = Array.from({ length: position.count }, (_, k) => {
      const q = new THREE.Vector3().fromBufferAttribute(position, k).applyMatrix4(into)
      q.x = (q.x - mid.x + half) / cell
      q.y = (q.y - mid.y + half) / cell
      return q
    })
    const index = mesh.geometry.index
    const count = index ? index.count : position.count
    for (let t = 0; t < count; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => points[index ? index.getX(t + k) : t + k]!)
      const area = (b!.x - a!.x) * (c!.y - a!.y) - (c!.x - a!.x) * (b!.y - a!.y)
      if (!area) continue
      const right = Math.min(n, Math.floor(Math.max(a!.x, b!.x, c!.x)))
      const top = Math.min(n, Math.floor(Math.max(a!.y, b!.y, c!.y)))
      for (let j = Math.max(0, Math.ceil(Math.min(a!.y, b!.y, c!.y))); j <= top; j++) {
        for (let i = Math.max(0, Math.ceil(Math.min(a!.x, b!.x, c!.x))); i <= right; i++) {
          const wb = ((i - a!.x) * (c!.y - a!.y) - (c!.x - a!.x) * (j - a!.y)) / area
          const wc = ((b!.x - a!.x) * (j - a!.y) - (i - a!.x) * (b!.y - a!.y)) / area
          if (wb < -1e-6 || wc < -1e-6 || wb + wc > 1 + 1e-6) continue
          const z = a!.z + wb * (b!.z - a!.z) + wc * (c!.z - a!.z)
          const at = j * (n + 1) + i
          if (z > grid[at]!) grid[at] = z
        }
      }
    }
  }
  for (const part of parts) part.traverse((o: any) => o.isMesh && draw(o))
  for (let k = 0; k < grid.length; k++) if (grid[k] === -Infinity) grid[k] = back
  return (x: number, y: number) => {
    const at = (v: number, m: number) => Math.min(n - 0.001, Math.max(0, ((v - m) / (2 * half) + 0.5) * n))
    const u = at(x, mid.x)
    const v = at(y, mid.y)
    const i = Math.floor(u)
    const j = Math.floor(v)
    const g = (a: number, b: number) => grid[b * (n + 1) + a]!
    const low = g(i, j) + (g(i + 1, j) - g(i, j)) * (u - i)
    const high = g(i, j + 1) + (g(i + 1, j + 1) - g(i, j + 1)) * (u - i)
    return low + (high - low) * (v - j)
  }
}

/** Lays a lid (and every shape it can take) onto the eye, `gap` in front, keeping a little of its thickness. */
function press(mesh: any, toModel: any, mid: any, r: number, depth: (x: number, y: number) => number, gap: number, thick: number) {
  const geometry = (mesh.geometry = mesh.geometry.clone())
  const into = toModel.clone().multiply(mesh.matrixWorld)
  const out = into.clone().invert()
  const base = geometry.attributes.position
  const relative = geometry.morphTargetsRelative
  const shapes: any[] = geometry.morphAttributes.position ?? []
  const p = new THREE.Vector3()
  const read = (shape: any, i: number) => {
    if (!shape) return p.fromBufferAttribute(base, i)
    p.fromBufferAttribute(shape, i)
    if (relative) p.add(new THREE.Vector3().fromBufferAttribute(base, i))
    return p
  }
  // shapes first, while the base they are measured from is untouched
  const laid = [...shapes, null].map((shape) => {
    const points = Array.from({ length: base.count }, (_, i) => read(shape, i).clone().applyMatrix4(into))
    const rear = Math.min(...points.map((q) => q.z))
    return points.map((q) => {
      const far = Math.hypot(q.x - mid.x, q.y - mid.y)
      if (far > r) {
        q.x = mid.x + ((q.x - mid.x) * r) / far
        q.y = mid.y + ((q.y - mid.y) * r) / far
      }
      q.z = depth(q.x, q.y) + gap + (q.z - rear) * thick
      return q.applyMatrix4(out)
    })
  })
  const flat = laid.pop()!
  flat.forEach((q, i) => base.setXYZ(i, q.x, q.y, q.z))
  shapes.forEach((shape, k) =>
    laid[k].forEach((q, i) => {
      if (relative) q = q.clone().sub(flat[i])
      shape.setXYZ(i, q.x, q.y, q.z)
    }),
  )
  base.needsUpdate = true
  delete geometry.morphAttributes.normal
  geometry.computeVertexNormals()
}

/**
 * The owl's face and wings, from the rig. Call it straight after loading, while
 * nothing above the model has been turned.
 */
export function rigOf(model: any) {
  const eyes = ['L', 'R'].map((s) => {
    const lids = [`Owl_Lid_${s}`, `Owl_Lid_Trim_${s}`].map((n) => model.getObjectByName(n))
    const morphs: any[] = []
    for (const lid of lids) lid?.traverse((o: any) => o.morphTargetDictionary && morphs.push(o))
    const pupil = model.getObjectByName(`Owl_Pupil_${s}`)
    return {
      lids,
      morphs,
      pupil,
      size: pupil?.scale.clone(),
      open: ['Iris', 'Pupil', 'Eye_Ring', 'Glint', 'Glint_Small'].map((n) => model.getObjectByName(`Owl_${n}_${s}`)),
      happy: model.getObjectByName(`Owl_Happy_${s}`),
      shut: model.getObjectByName(`Owl_Closed_${s}`),
    }
  })

  // The model's lids are flat plates that stick out past the curve of the eyes and show
  // from the side. They are pressed onto the eyes here, and brows are drawn the same way.
  model.updateMatrixWorld(true)
  const ink = new THREE.MeshStandardMaterial({ color: '#3a2316', roughness: 0.7 })
  const toModel = model.matrixWorld.clone().invert()
  const face = model.getObjectByName('Owl_Face')
  const brows: any[] = []
  // the closed line floats well in front of the eye: bring it back level with the smiling one
  for (const e of eyes) {
    if (!e.shut || !e.happy) continue
    const front = (part: any) => new THREE.Box3().setFromObject(part, true).applyMatrix4(toModel).max.z
    const from = e.shut.getWorldPosition(new THREE.Vector3())
    const to = from.clone().applyMatrix4(toModel)
    to.z += front(e.happy) - front(e.shut)
    e.shut.position.copy(e.shut.parent.worldToLocal(to.applyMatrix4(model.matrixWorld)))
  }
  for (const e of eyes) {
    const ring = e.open[2]
    if (!ring) continue
    const around = new THREE.Box3().setFromObject(ring, true).applyMatrix4(toModel)
    const mid = around.getCenter(new THREE.Vector3())
    const r = (around.max.x - around.min.x) / 2
    const depth = surface([e.open[2], e.open[0], e.open[1], face].filter(Boolean), model, mid, r * 1.35, around.min.z)
    for (const [i, part] of e.lids.entries()) part?.traverse((mesh: any) => mesh.isMesh && press(mesh, toModel, mid, r, depth, i ? 0.028 : 0.018, i ? 0.35 : 0.1))
    // the inner ends of the brows come down
    const inward = mid.x < 0 ? 1 : -1
    const points = [-0.66, -0.22, 0.22, 0.66].map((at) => {
      const x = mid.x + at * r * inward
      const y = mid.y + r * (1.08 - at * 0.36 - at * at * 0.14)
      return new THREE.Vector3(x, y, depth(x, y) + r * 0.09)
    })
    const brow = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 16, r * 0.1, 8), ink)
    for (const end of [points[0], points[3]]) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.1, 8, 6), ink)
      cap.position.copy(end)
      brow.add(cap)
    }
    brow.visible = false
    model.add(brow)
    brows.push(brow)
  }

  /** Set the face; `blink` runs from 0 (open) to 1. */
  const look = (face: Face, blink = 0) => {
    const cross = face === 'angry' || face === 'grumpy'
    for (const b of brows) b.visible = cross
    eyes.forEach((e, i) => {
      const f = face === 'wink' ? (i ? 'open' : 'smile') : face
      const happy = f === 'smile'
      const closed = f === 'shut'
      const lid = happy ? 0 : closed ? 1 : Math.max(blink, f === 'sleepy' ? 0.62 : f === 'grumpy' ? 0.5 : f === 'squint' ? 0.45 : f === 'angry' ? 0.24 : 0)
      // all the way shut, only the closed line is drawn: nothing of the eye can poke through
      const gone = !happy && lid > 0.9
      for (const o of e.open) if (o) o.visible = !happy && !gone
      if (e.happy) e.happy.visible = happy
      if (e.shut) e.shut.visible = gone
      for (const part of e.lids) if (part) part.visible = !happy && !gone && lid > 0.02
      for (const mesh of e.morphs) {
        const at = mesh.morphTargetDictionary.blink
        if (at !== undefined) mesh.morphTargetInfluences[at] = lid
      }
      // big pupils for surprise, bigger still when smitten
      e.pupil?.scale.copy(e.size).multiplyScalar(f === 'love' ? 1.55 : f === 'wide' ? 1.25 : 1)
    })
  }

  const wings = ['wingL', 'wingR'].map((name) => {
    const node = model.getObjectByName(name)
    if (!node) return null
    const inverse = node.parent.getWorldQuaternion(new THREE.Quaternion()).invert()
    return {
      node,
      turn: node.quaternion.clone(),
      side: Math.sign(node.getWorldPosition(new THREE.Vector3()).x) || 1,
      z: new THREE.Vector3(0, 0, 1).applyQuaternion(inverse),
    }
  })
  const spin = new THREE.Quaternion()
  /** How far each wing is lifted: [left, right] in radians. */
  const flap = (lift: [number, number]) =>
    wings.forEach((w, i) => w && w.node.quaternion.copy(w.turn).premultiply(spin.setFromAxisAngle(w.z, w.side * lift[i])))

  return { look, flap }
}

/** A few symbols that drift up from x, y in the given box. */
export function sparkle(into: HTMLElement, x: number, y: number, bits: string): void {
  const chars = [...bits]
  // sleep drifts up slowly, to one side
  const dozy = bits === 'z'
  for (let i = 0; i < (dozy ? 4 : 8); i++) {
    const bit = document.createElement('span')
    const c = chars[i % chars.length]
    bit.className = 'owl-bit'
    if (c === '♥') bit.classList.add('love')
    if (c === '✓') bit.classList.add('tick')
    bit.setAttribute('aria-hidden', 'true')
    bit.textContent = c
    bit.style.left = `${x}px`
    bit.style.top = `${y}px`
    into.append(bit)
    const dx = dozy ? 30 + i * 14 : (Math.random() - 0.5) * 140
    bit.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.4)', opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { transform: `translate(calc(-50% + ${dx}px), ${dozy ? -40 - i * 18 : -50 - Math.random() * 90}px) scale(${dozy ? 0.8 + i * 0.25 : 1.15}) rotate(${dx / 5}deg)`, opacity: 0 },
      ],
      { duration: (dozy ? 1800 : 1100) + Math.random() * 500, delay: i * (dozy ? 450 : 80), easing: 'ease-out', fill: 'backwards' },
    ).onfinish = () => bit.remove()
  }
}
