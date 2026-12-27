/**
 * The owl guides you through every page. It stands in the room you have reached,
 * and when the story moves on it hops or flies to the next one through its door.
 *
 * It is drawn on a small canvas of its own that is placed on the page, so it
 * scrolls with the room it stands in. The model is exported from
 * brand/zilios_owl_rigged.blend and keeps the rig's wings, feet and eyelids.
 */
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { $, $$, el, still } from './dom.ts'
import { CROSS, FAINTING, GRAB, woke, HELD, LASTS, MUTTER, NOT_YET, SHAKEN, deck, nextAct, nextSulk, pose, rigOf, sparkle, type Act, type Face, type Scene } from './cute.ts'
import { makeTreats, tongueOf, type Look, type Treat } from './treats.ts'
import { isDark } from './theme.ts'
import './styles/owl.css'

interface Point {
  x: number
  y: number
}
interface Stop {
  room: HTMLElement
  say: string
}

const STOPS: [selector: string, say: string][] = [
  ['.building', 'Hello. Press a button in a room and I’ll follow it.'],
  ['.building + .room', 'Nine o’clock. Here is what needs Asha.'],
  ['#sale', 'Change the chairs and watch every room.'],
  ['#tasks', 'Same six tasks. Pick your view.'],
  ['#chat', 'Press the marked word.'],
  ['#bank', 'Five lines to explain, then we’re square.'],
  ['#books', 'Nothing left to run.'],
  ['#ask', 'Evening already. Just ask.'],
  ['.with-suite', 'Take only the rooms you need.'],
  ['.outside', 'The honest part.'],
  ['.close', 'A good day.'],
  ['.exit', 'Come in. I’ll hold the door.'],
]

/** What it says on the other pages: one line for each room, from the top down. */
const PAGES: Record<string, string[]> = {
  accounts: ['The books live here.', 'Press play.', 'Try it before you post it.', 'The whole year is in here.', 'Bring your accountant in.', 'Coming from Tally? This way.', 'The honest part.', 'Come in. I’ll hold the door.'],
  tracker: ['Who has what? Let’s see.', 'Press play.', 'Close one and watch.', 'Work has a price too.', 'Room for the whole team.', 'No mouse needed.', 'Notes that nudge people.', 'The honest part.', 'Come in. I’ll hold the door.'],
  workspace: ['Talk where the work is.', 'Press play.', 'Check the week first.', 'Chat, then done.', 'Files open where they are.', 'Knock knock.', 'Your address stays yours.', 'Go on, draw.', 'The honest part.', 'Come in. I’ll hold the door.'],
  zi: ['Ask. That’s all.', 'Watch it do the errand.', 'You give a line, you get a draft.', 'Bring your own AI.', 'Fair questions.', 'Come in. I’ll hold the door.'],
  pricing: ['Count the chairs.', 'Pick only what you need.', 'What changes with the plan.', 'Ask before you buy.', 'Come in. I’ll hold the door.'],
  security: ['I’m good with keys.', 'Locked, and how.', 'You decide who gets one.', 'Watch them handed out.', 'The honest part.', 'Come in. I’ll hold the door.'],
  walkthrough: ['Come on in.', 'Tell us about your day.', 'Bring the hard ones.'],
  '404': ['Wrong door. Happens to me too.', 'These ones open.'],
}

/** A value that chases its target like something with weight. */
const spring = (stiff: number, damp: number) => {
  let value = 0
  let speed = 0
  return (target: number, dt: number) => {
    speed += ((target - value) * stiff - speed * damp) * dt
    value += speed * dt
    return value
  }
}
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (t: number) => t * t * (3 - 2 * t)
const rand = (a: number, b: number) => a + Math.random() * (b - a)

export async function owl(): Promise<void> {
  const home = !!$('.building')
  // Anything not listed is the page shown for a wrong address.
  const lines = PAGES[location.pathname.split('/').pop()!.replace(/\.html$/, '')] ?? PAGES['404']
  const stops: Stop[] = home
    ? STOPS.flatMap(([sel, say]) => {
        const room = $(sel)
        return room ? [{ room, say }] : []
      })
    : $$('#main > section, #main .room').map((room, i) => ({ room, say: lines[i] ?? lines[lines.length - 1] }))
  if (!stops.length) return

  const canvas = el('canvas', 'owl')
  const shadow = el('div', 'owl-shadow')
  const bubble = el('p', 'owl-say')
  for (const n of [canvas, shadow, bubble]) n.setAttribute('aria-hidden', 'true')

  // Without 3D graphics the page is complete as it was.
  let renderer: any
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  } catch {
    return
  }
  renderer.toneMapping = THREE.NeutralToneMapping

  const scene = new THREE.Scene()
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.6
  const key = new THREE.DirectionalLight('#fff0d6', 1.5)
  key.position.set(-3, 4, 5)
  scene.add(key, new THREE.HemisphereLight('#ffffff', '#8a7a60', 0.6))
  // One unit is the owl's height; its feet are three quarters down the canvas.
  const camera = new THREE.OrthographicCamera(-1.2, 1.2, 1.8, -0.6, 0.1, 20)
  camera.position.z = 8

  const model = (await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}owl/owl-face.glb`)).scene
  const bounds = new THREE.Box3().setFromObject(model, true)
  const dims = bounds.getSize(new THREE.Vector3())
  const middle = bounds.getCenter(new THREE.Vector3())
  model.position.set(-middle.x, -bounds.min.y, -middle.z)
  const rig = rigOf(model)
  const body = new THREE.Group() // squash, stretch and lean, all from the feet
  const sized = new THREE.Group()
  sized.scale.setScalar(1 / dims.y)
  sized.add(model)
  body.add(sized)
  scene.add(body)
  body.updateMatrixWorld(true)
  // What it cheers itself up with, held in front of the beak.
  const treats = makeTreats()
  const nextTreat = deck(treats)
  const tongue = tongueOf()
  const beak = new THREE.Box3().setFromObject(model.getObjectByName('Owl_Beak'), true)
  const lips = { y: (beak.min.y + beak.max.y) / 2, z: beak.max.z }
  for (const t of treats) t.thing.visible = false
  tongue.visible = false
  body.add(tongue, ...treats.map((t) => t.thing))

  /** A part of the rig, with the world's axes written in its parent's terms. */
  const part = (name: string) => {
    const node = model.getObjectByName(name)
    if (!node) return null
    const inverse = node.parent.getWorldQuaternion(new THREE.Quaternion()).invert()
    const axis = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyQuaternion(inverse)
    return {
      node,
      at: node.position.clone(),
      turn: node.quaternion.clone(),
      side: Math.sign(node.getWorldPosition(new THREE.Vector3()).x) || 1,
      x: axis(1, 0, 0),
      y: axis(0, 1, 0),
      z: axis(0, 0, 1),
      scale: node.parent.getWorldScale(new THREE.Vector3()).x,
    }
  }
  const wings = [part('wingL'), part('wingR')]
  const feet = [part('footL'), part('footR')]
  const gazers = ['L', 'R'].flatMap((s) => ['Pupil', 'Glint', 'Glint_Small'].map((n) => part(`Owl_${n}_${s}`)))
  // The canvas is far wider than the owl, so a button of the owl's own size takes the press.
  const pet = el('button', 'owl-pet')
  pet.type = 'button'
  pet.setAttribute('aria-label', 'Say hello to the owl')
  const heard = el('p', 'sr')
  heard.setAttribute('role', 'status')
  const stars = Array.from({ length: 4 }, (_, i) => el('span', 'owl-star', i % 2 ? '✦' : '★'))
  for (const s of stars) s.setAttribute('aria-hidden', 'true')
  document.body.append(shadow, canvas, bubble, pet, heard, ...stars)

  let doing: { act: Act; start: number } | null = null
  let chat: { text: string; until: number } | null = null

  /** Held by the pointer: where it is, how fast it is being swung, and how it is taking it. */
  let held: { x: number; y: number; vx: number; shake: number; line: number; shaken: boolean } | null = null
  let grabs = 0
  let sulk: { shaken: boolean } | null = null // on the way back, cross about it
  let cross = 0 // until when it is still cross
  /** Out cold after too much shaking: falling first (`at` is 0), then lying since `at`. */
  let faint: { at: number } | null = null
  let owed = false // something nice is due once the sulk is over
  let mutter = 0
  let treat: { start: number; said: number; what: Treat } | null = null

  /* ---- where to stand ---- */

  let size = 120 // the owl's height on the page
  const resize = () => {
    size = clamp(innerWidth * 0.09, 74, 138)
    const side = Math.round(size * 2.4)
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(side, side)
  }
  resize()

  const page = (node: Element) => {
    const r = node.getBoundingClientRect()
    return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height, r: r.right + scrollX, b: r.bottom + scrollY }
  }

  /** The room off the hallway that the owl has walked to: the one last pointed at. */
  let lodger = $('.suite li')

  /** Feet position, height and, where the room has one, the door it is entered by. */
  const perch = (i: number): { at: Point; tall: number; door?: Point } => {
    const room = stops[i].room
    const box = page(room)
    // Other pages open in an entrance: it waits on the floor, between the words and the drawing.
    if (i === 0 && !home) {
      const tall = size * 0.85
      // Just past the words on a wide screen, so it never stands on them; in the corner on a phone.
      const words = [...room.querySelectorAll('p')].pop()
      const x = box.w > 700 && words ? Math.max(page(words).r + tall * 0.55, box.x + box.w * 0.47) : box.r - tall * 0.7
      return { at: { x, y: box.b - 14 }, tall }
    }
    if (i === 0) {
      const way = $('.way', room)!
      const w = page(way)
      // Across the corridor on a wide screen; on a phone it runs downwards, so stand in the hall.
      if (w.w > w.h) return { at: { x: w.x + w.w * 0.29, y: w.b - 4 }, tall: Math.min(size, w.h * 1.3) }
      const hall = page($('.hall', room)!)
      return { at: { x: hall.r - size * 0.5, y: hall.b - 8 }, tall: size * 0.85 }
    }
    const first = [...room.children].find((c) => !c.classList.contains('by')) as HTMLElement | undefined
    const space = first ? page(first).y - box.y : size
    const tall = clamp(space - 26, 62, size)
    const leaf = getComputedStyle(room, '::before')
    const at = parseFloat(leaf.left)
    const wide = parseFloat(leaf.width)
    const hasDoor = leaf.content !== 'none' && leaf.display !== 'none' && at > 0
    // The rooms for sale open off a hallway: stand in it, level with the door last pointed at.
    if (lodger && room.contains(lodger)) {
      const l = page(lodger)
      const suite = page(lodger.parentElement!)
      const leaf = getComputedStyle(lodger, '::before')
      const tallest = getComputedStyle(lodger.parentElement!).gridTemplateColumns.split(' ')
      // The hallway is the middle of three columns, or the first of two on a phone.
      const hall = parseFloat(tallest[tallest.length === 3 ? 1 : 0])
      const x = tallest.length === 3 ? suite.x + suite.w / 2 : suite.x + hall / 2
      const tall = Math.min(size, hall - 22)
      // Beside a side door its middle is level with the door's.
      const y = l.y + parseFloat(leaf.top) + parseFloat(leaf.height) / 2 + tall / 2
      return {
        at: { x, y },
        tall,
        door: hasDoor ? { x: box.x + at + wide / 2, y: box.y } : undefined,
      }
    }
    // Beside the open door, on the side with more room to speak.
    const x = hasDoor ? box.x + at + wide + tall * 0.62 : box.x + box.w - tall
    const y = box.y + Math.max(tall + 16, space - 8)
    return { at: { x: clamp(x, tall * 0.6, innerWidth - tall * 0.6), y }, tall, door: hasDoor ? { x: box.x + at + wide / 2, y: box.y } : undefined }
  }

  /* ---- moving ---- */

  interface Move {
    kind: 'hop' | 'fly' | 'fall'
    from: Point
    to: Point
    via: Point
    start: number
    time: number
    hops: number
    lift: number
    then?: () => void
  }
  let move: Move | null = null
  let here = 0
  let tall = size
  let pos: Point = { x: 0, y: 0 }
  /** The room in the plan that a pressed button reaches: the owl goes to its door. */
  let visit: Element | null = null
  let landed = -1e4
  let cheer = 0
  let aloft = 0 // how high above its floor it was last drawn

  // The owl minds the doors: each stays shut until the owl has come down to it.
  if (!still.matches) for (const s of stops) s.room.classList.add('owl-door')
  let opened = 0 // the last room whose door is open
  const doors = () => stops.forEach(({ room }, i) => room.classList.toggle('entered', i <= opened))

  const goal = () => {
    const p = perch(here)
    if (here === 0 && visit) {
      // In the corridor beside that room's door, so it never stands on a button or a note.
      const w = page($('.way', stops[0].room)!)
      const u = page(visit)
      if (w.w > w.h) return { at: { x: u.x + u.w * 0.3, y: w.b - 4 }, tall: p.tall, door: undefined }
    }
    return p
  }

  const set = (from: Point, to: Point, wait = 0, then?: () => void, walk = false) => {
    const far = Math.hypot(to.x - from.x, to.y - from.y)
    bubble.classList.remove('on')
    if (still.matches || far < 3) {
      pos = to
      move = null
      landed = performance.now()
      then?.()
      return
    }
    const hop = walk || far < tall * 2.2
    const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }
    const hops = Math.max(1, Math.round(far / (tall * 0.75)))
    move = {
      kind: hop ? 'hop' : 'fly',
      from,
      to,
      via: mid,
      then,
      start: performance.now() + wait,
      hops,
      time: hop ? hops * (walk ? 170 : 300) : clamp(420 + far * 0.6, 650, 1300),
      lift: hop ? tall * 0.22 : clamp(far * 0.18, tall * 0.5, tall * 1.3),
    }
  }

  /** Has the story reached this room? A room with a door counts once the door is well in view. */
  const reached = (i: number) => {
    const p = perch(i)
    return p.door ? p.door.y < scrollY + innerHeight * 0.78 : p.at.y < scrollY + innerHeight * 0.95
  }

  const aim = () => {
    if (held || faint) return
    let next = 0
    stops.forEach((_, i) => {
      if (i && reached(i)) next = i
    })
    // It stays in the hallway for as long as the hallway can be seen.
    const hallway = stops.findIndex((s) => lodger && s.room.contains(lodger))
    const corridor = lodger?.parentElement?.getBoundingClientRect()
    if (hallway >= 0 && corridor && corridor.top < innerHeight * 0.6 && corridor.bottom > innerHeight * 0.5) next = hallway
    if (next === here) return
    // Going back up, it sees the door shut behind it before it leaves.
    const forward = next > here
    // The hallway is walked: in from its door, and out of the far end.
    const entering = next === hallway
    const leaving = here === hallway
    const shutting = !forward && opened >= here && stops[here].room.matches('.owl-door')
    here = next
    visit = null
    const g = goal()
    // After a long jump, come in from just off the screen instead of crossing the whole page.
    const from = { x: pos.x, y: pos.y - (move ? aloft : 0) }
    if (from.y < scrollY - innerHeight * 0.5) from.y = scrollY - tall
    if (from.y > scrollY + innerHeight * 1.5) from.y = scrollY + innerHeight + tall
    if (forward && g.door && !still.matches) {
      // Down to the shut door, open it, then through.
      opened = next - 1
      set(from, { x: g.door.x, y: g.door.y - 6 }, 0, () => {
        opened = next
        set({ ...pos }, goal().at, 550, undefined, entering)
      }, leaving)
    } else if (!forward && entering && !still.matches) {
      // Back up from the room below: in at the far end, then up the hallway.
      opened = next
      set(from, { x: g.at.x, y: page(lodger!.parentElement!).b - 8 }, shutting ? 520 : 0, () => set({ ...pos }, goal().at, 0, undefined, true))
    } else {
      opened = next
      set(from, g.at, shutting ? 520 : 0, undefined, leaving)
    }
    doors()
  }

  // Everything slow happens before it is seen: the fonts settle, so the rooms stop moving,
  // and the shaders for the owl and its treats are built, so no step of the walk is skipped.
  canvas.style.visibility = 'hidden'
  const extras = [tongue, ...treats.map((t) => t.thing)]
  for (const x of extras) x.visible = true
  const compiled = renderer.compileAsync(scene, camera)
  for (const x of extras) x.visible = false
  await Promise.all([compiled, document.fonts.ready])
  renderer.render(scene, camera)

  // It walks in from the street.
  const street = $('.gap-street')
  const start = goal()
  tall = start.tall
  pos = { x: street ? page(street).r + 8 : innerWidth + tall, y: start.at.y }
  set(pos, start.at)
  addEventListener('scroll', aim, { passive: true })
  aim()

  // While it stands still it follows its floor every frame. Only a new width moves the rooms
  // enough to start over; a phone's address bar sliding away must not cut a flight short.
  let wide = innerWidth
  addEventListener('resize', () => {
    if (innerWidth === wide) return
    wide = innerWidth
    resize()
    move = null
    opened = here
    pos = goal().at
  })

  for (const b of $$<HTMLButtonElement>('.building .act')) {
    b.addEventListener('click', () => {
      const where = { sell: 'godown', close: 'workspace', word: 'tracker', ask: 'tracker' }[b.dataset.act!]
      visit = $(`.building [data-unit=${where}]`)
      if (here === 0 && visit) set({ ...pos }, goal().at)
    })
  }
  // Point at a room and the owl walks along the hallway to its door.
  for (const room of $$('.suite li')) {
    const call = () => {
      if (lodger === room) return
      lodger = room
      if (stops[here].room.contains(room)) set({ ...pos }, goal().at, 0, undefined, true)
    }
    room.addEventListener('pointerenter', call)
    room.addEventListener('focusin', call)
  }
  $('#main')!.addEventListener('click', (e) => {
    if ((e.target as Element).closest('button')) cheer = performance.now() + 1500
  })

  /** Which room it is standing in, as far as its acts go. */
  const roomName = (): Scene => {
    const room = stops[here].room
    const name = location.pathname.split('/').pop()!.replace(/\.html$/, '')
    if (!home) return name in PAGES && name !== '404' ? (name as Scene) : 'lost'
    // on the home page: the room of the plan, or the one pointed at in the hallway
    const within = lodger && room.contains(lodger) ? /\bin-(\w+)/.exec(lodger.className)?.[1] : room.closest<HTMLElement>('[data-in]')?.dataset.in
    return ['accounts', 'tracker', 'workspace', 'zi'].includes(within ?? '') ? (within as Scene) : 'hall'
  }
  /* ---- picking it up ---- */

  const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)]
  const speakNow = (text: string, ms = 3200) => {
    chat = { text, until: performance.now() + ms }
    heard.textContent = text
  }
  let press: { id: number; x: number; y: number } | null = null
  let dragged = false // a drag ends in a click too, which must not count

  pet.addEventListener('pointerdown', (e) => {
    if (e.button || faint) return
    press = { id: e.pointerId, x: e.clientX, y: e.clientY }
    dragged = false
    pet.setPointerCapture(e.pointerId)
  })
  pet.addEventListener('pointermove', (e) => {
    if (!press || e.pointerId !== press.id) return
    if (!held) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < 6) return
      dragged = true
      held = { x: e.clientX, y: e.clientY, vx: 0, shake: 0, line: performance.now() + 2600, shaken: false }
      move = null
      doing = null
      sulk = null
      cross = 0
      owed = false
      treat = null
      document.documentElement.classList.add('owl-held')
      speakNow(pick(GRAB[Math.min(GRAB.length - 1, grabs++)]))
      if (!still.matches) sparkle(document.body, pos.x, pos.y - tall * 0.8, '#!')
      return
    }
    const dx = e.clientX - held.x
    // waving it about: quick changes of direction add up
    if (dx * held.vx < 0 && Math.abs(dx) > 6) held.shake += 1
    held.vx = dx
    held.x = e.clientX
    held.y = e.clientY
  })
  const drop = (e: PointerEvent) => {
    if (!press || e.pointerId !== press.id) return
    press = null
    if (!held) return
    sulk = { shaken: held.shaken }
    held = null
    chat = null
    document.documentElement.classList.remove('owl-held')
    // The page may have been scrolled meanwhile: find its room again, and go back to it.
    aim()
    if (!move) set({ ...pos }, goal().at, 120)
  }
  pet.addEventListener('pointerup', drop)
  pet.addEventListener('pointercancel', drop)
  pet.addEventListener('lostpointercapture', drop)

  /** Too much: it slips from your grip, drops to its floor and is out. */
  const collapse = () => {
    press = null
    held = null
    faint = { at: 0 }
    document.documentElement.classList.remove('owl-held')
    speakNow(pick(FAINTING), 2600)
    const from = { ...pos }
    const to = goal().at
    if (still.matches) {
      pos = to
      return
    }
    const far = Math.hypot(to.x - from.x, to.y - from.y)
    move = { kind: 'fall', from, to, via: from, start: performance.now(), time: clamp(350 + far * 0.7, 450, 1100), hops: 1, lift: 0 }
  }

  pet.addEventListener('click', () => {
    if (dragged) {
      dragged = false
      return
    }
    if (faint) return speakNow('…zzz… five more minutes…', 1800)
    const now = performance.now()
    // no making up before it is ready
    if (treat) return speakNow('Mine. …Fine, you can watch.')
    if (owed) {
      speakNow(pick(NOT_YET))
      if (!move) doing = { act: { move: 'shy', face: 'grumpy', say: '', bits: '' }, start: now }
      return
    }
    const act = nextAct(roomName(), isDark())
    chat = { text: act.say, until: now + 4200 }
    heard.textContent = act.say
    if (move) return
    doing = { act, start: now }
    if (!still.matches) sparkle(document.body, pos.x, pos.y - tall * 0.7, act.bits)
  })

  /* ---- being alive ---- */

  const pointer = { x: innerWidth / 2, y: innerHeight / 2, at: -1e5 }
  addEventListener('pointermove', (e) => Object.assign(pointer, { x: e.clientX, y: e.clientY, at: performance.now() }), { passive: true })

  const lean = spring(90, 11)
  const nod = spring(90, 12)
  const face = spring(55, 11)
  const squash = spring(320, 16)
  const flare = spring(160, 18)
  const lookX = spring(260, 28)
  const lookY = spring(260, 28)
  const idle = { next: 2500, tilt: 0, turn: 0, gazeX: 0, gazeY: 0, gazeAt: 800, ruffle: 0, blink: 1800 }
  const spin = new THREE.Quaternion()
  const more = new THREE.Quaternion()
  let beat = 0
  let last = performance.now()

  renderer.setAnimationLoop(() => {
    const now = performance.now()
    const dt = Math.min(0.033, (now - last) / 1000)
    last = now
    const calmly = still.matches

    // held: it hangs from the pointer, wherever the page has got to
    if (held) {
      pos = { x: held.x + scrollX, y: held.y + scrollY + tall * 0.78 }
      held.shake = Math.max(0, held.shake - dt * 1.5)
      held.vx *= Math.exp(-8 * dt)
      if (held.shake > 1.5 && held.shaken) collapse()
      else if (held.shake > 1.5) {
        held.shaken = true
        held.shake = 0
        held.line = now + 3000
        speakNow(pick(SHAKEN))
        if (!calmly) sparkle(document.body, pos.x, pos.y - tall * 0.8, '!?✦')
      } else if (held && now > held.line) {
        held.line = now + 2800
        speakNow(pick(HELD))
        if (!calmly) sparkle(document.body, pos.x, pos.y - tall * 0.8, '#')
      }
    } else if (sulk && !move) {
      const act = nextSulk(sulk.shaken)
      sulk = null
      doing = { act, start: now }
      cross = now + CROSS
      owed = true
      mutter = now + 3800
      speakNow(act.say, 3600)
      if (!calmly) sparkle(document.body, pos.x, pos.y - tall * 0.7, act.bits)
    }

    // the sulk: a mutter, and after five seconds, something nice
    if (owed && !move && !held) {
      if (now > cross) {
        owed = false
        doing = null
        treat = { start: now, said: -1, what: nextTreat() }
      } else if (now > mutter) {
        mutter = now + 4500
        speakNow(pick(MUTTER), 2400)
      }
    }
    // out cold for five seconds, then up again as if nothing had happened
    let down = 0 // 0 standing, 1 flat on its side
    for (const s of stars) s.style.opacity = '0'
    if (faint && !move) {
      if (!faint.at) {
        faint.at = now
        squash(0, 0)
        landed = now
      }
      const t = (now - faint.at) / 1000
      down = t < 5 ? 1 : Math.max(0, 1 - (t - 5) / 0.6)
      if (t < 5) {
        stars.forEach((s, i) => {
          const a = (calmly ? 0 : now / 320) + (i * Math.PI) / 2
          s.style.opacity = '1'
          s.style.transform = `translate(${pos.x - tall * 0.34 + Math.cos(a) * tall * 0.34 - 8}px, ${pos.y - tall * 0.95 + Math.sin(a) * tall * 0.13}px) scale(${1 + Math.sin(a) * 0.25})`
        })
      } else if (t > 5.6) {
        faint = null
        grabs = 0
        sulk = null
        cross = 0
        owed = false
        treat = null
        const say = woke()
        doing = { act: { move: 'bounce', face: 'smile', say, bits: '♥' }, start: now }
        speakNow(say, 3600)
        if (!calmly) sparkle(document.body, pos.x, pos.y - tall * 0.7, '♥✦')
        aim() // the page may have moved on while it slept
      }
    }

    // It comes out (0.9 s), is enjoyed three times (1.5 s each), and is then finished.
    let joy: Look | null = null
    for (const t of treats) t.thing.visible = false
    tongue.visible = false
    if (treat) {
      const { what } = treat
      const t = (now - treat.start) / 1000
      const step = t < 0.9 ? 0 : t < 5.4 ? 1 + Math.floor((t - 0.9) / 1.5) : t < 8 ? 4 : 5
      if (step === 5) {
        treat = null
        doing = { act: { move: 'bounce', face: 'love', say: '', bits: what.bits }, start: now }
        if (!calmly) sparkle(document.body, pos.x, pos.y - tall * 0.7, '♥♥✦')
      } else {
        if (step !== treat.said) {
          treat.said = step
          speakNow(what.says[step], step === 4 ? 3000 : 1600)
          if (step > 1 && !calmly) sparkle(document.body, pos.x, pos.y - tall * 0.7, what.bits)
        }
        const into = step >= 1 && step <= 3 ? (t - 0.9) % 1.5 : 0
        const reach = calmly ? 0 : Math.sin(Math.min(1, into / 1.1) * Math.PI)
        const out = Math.min(1, t / 0.9)
        const pull = calmly ? 1 : 1 - (1 - out) ** 3 + Math.sin(out * Math.PI) * 0.12
        const gone = Math.min(1, Math.max(0, (t - 5.4) / 0.8))
        joy = what.play({ pull, reach, step, gone, t, lips })
        if (step === 0) joy.face = 'grumpy'
        what.thing.visible = gone < 1
        tongue.visible = !!joy.tongue
        tongue.position.set(0.015, lips.y - 0.035 - 0.03 * reach + Math.sin(into * 22) * 0.012, lips.z + 0.005)
      }
    }

    /* the journey */
    let height = 0 // above the floor, in pixels
    let air = 0 // how far the wings are out
    let tilt = 0
    let heading = 0
    let pitch = 0
    let press = 0
    let step = 0
    let flapping = 0
    if (move) {
      const u = clamp((now - move.start) / move.time)
      const dx = move.to.x - move.from.x
      const dir = Math.sign(dx)
      if (move.kind === 'fall') {
        // gathers speed on the way down, going round as it goes
        pos = { x: move.from.x + dx * u, y: move.from.y + (move.to.y - move.from.y) * u * u }
        air = 0.5
        flapping = 1 - u
        tilt = u * u * 1.45
      } else if (move.kind === 'hop') {
        const n = Math.min(move.hops - 1, Math.floor(u * move.hops))
        const t = u * move.hops - n
        const rise = clamp((t - 0.22) / 0.66) // crouch, leap, touch down
        const k = (n + smooth(rise)) / move.hops
        pos = { x: move.from.x + dx * k, y: move.from.y + (move.to.y - move.from.y) * k }
        height = Math.sin(rise * Math.PI) * move.lift
        press = t < 0.22 ? Math.sin((t / 0.22) * Math.PI) * 0.12 : t > 0.88 ? 0.1 : -Math.sin(rise * Math.PI) * 0.06
        tilt = (n % 2 ? 1 : -1) * 0.09 * Math.sin(rise * Math.PI)
        heading = dir * 0.55
        air = Math.sin(rise * Math.PI) * 0.35
        step = (n % 2 ? 1 : -1) * Math.sin(rise * Math.PI)
      } else {
        const wind = 0.16 // gathering itself before take-off
        if (u < wind) {
          const t = u / wind
          press = Math.sin(t * Math.PI * 0.75) * 0.2
          heading = dir * 0.5 * t
          air = t * 0.2
        } else {
          const t = (u - wind) / (1 - wind)
          const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
          const q = (a: number, b: number, c: number) => (1 - e) ** 2 * a + 2 * (1 - e) * e * b + e * e * c
          pos = { x: q(move.from.x, move.via.x, move.to.x), y: q(move.from.y, move.via.y, move.to.y) }
          height = Math.sin(t * Math.PI) ** 0.8 * move.lift
          const braking = clamp((t - 0.72) / 0.28)
          air = 1
          // hard strokes to climb, a glide in the middle, wide wings to brake
          flapping = t < 0.45 ? 1 : braking ? 0.7 : 0.22
          press = -0.1 * Math.sin(clamp(t / 0.3) * Math.PI)
          heading = dir * 0.6 * (1 - braking)
          tilt = -clamp(dx / 500, -1, 1) * 0.28 * Math.sin(t * Math.PI) * (1 - braking)
          pitch = 0.16 * Math.sin(clamp(t / 0.7) * Math.PI) - 0.22 * Math.sin(braking * Math.PI)
        }
      }
      if (u === 1) {
        const { to, then } = move
        pos = to
        move = null
        landed = now
        squash(0, 0)
        then?.()
      }
    } else if (!held) {
      pos = goal().at
    }
    tall += (goal().tall - tall) * Math.min(1, dt * 5)

    /* standing still is never quite still */
    if (!move && !calmly && now > idle.next) {
      const what = Math.random()
      idle.tilt = what < 0.3 ? rand(-0.16, 0.16) : 0
      idle.turn = what > 0.3 && what < 0.62 ? rand(-0.45, 0.45) : 0
      if (what > 0.86) idle.ruffle = now + 620
      idle.next = now + rand(1500, 3800)
    }
    const watching = now - pointer.at < 2500
    if (now > idle.gazeAt) {
      idle.gazeX = rand(-1, 1)
      idle.gazeY = rand(-0.5, 0.5)
      idle.gazeAt = now + rand(600, 2400)
    }
    const screenX = pos.x - scrollX
    const screenY = pos.y - scrollY - height - tall * 0.6
    const towardX = clamp((pointer.x - screenX) / 320, -1, 1)
    const towardY = clamp((screenY - pointer.y) / 320, -1, 1)
    const gx = move ? clamp((move.to.x - pos.x) / 200, -1, 1) : watching ? towardX : idle.gazeX
    const gy = move ? 0 : watching ? towardY : idle.gazeY

    if (now < cheer && !move && !calmly) {
      const t = ((cheer - now) % 500) / 500
      height = Math.sin(t * Math.PI) * tall * 0.16
      air = 0.6
      flapping = 1
    }
    if (now < idle.ruffle && !move) {
      air = 0.3
      flapping = 1
    }

    // pressed: it shows off, unless the story moves it on first
    if (doing && (move || now - doing.start > LASTS[doing.act.move])) doing = null
    const act = doing && !calmly ? pose(doing.act.move, (now - doing.start) / LASTS[doing.act.move]) : null
    if (act) {
      height = act.rise * tall
      air = act.air
      flapping = act.flapping
      press = act.press
      step = act.step
    }

    // kicking and flapping in your grip
    if (held && !calmly) {
      step = Math.sin(now / 55)
      air = 0.8
      flapping = 1
    }

    if (joy && !move) {
      press = joy.press ?? 0
      height = (joy.rise ?? 0) * tall
    }

    const breath = calmly ? 0 : Math.sin(now / 620)
    // a landing is a push into the floor that the spring then shakes off
    const since = now - landed
    const s = calmly ? 0 : squash(press + (since < 90 ? 0.22 : 0), dt)
    const wide = 1 + s * 0.55 - breath * 0.006
    const high = 1 - s + breath * 0.014
    body.scale.set(wide, high, wide)
    body.rotation.set(
      0.16 + nod(pitch - gy * 0.05, dt),
      face(move ? heading : (watching ? towardX * 0.42 : idle.turn) + 0, dt),
      lean(move ? tilt : idle.tilt + breath * 0.008, dt),
    )
    body.position.set(0, 0, 0)
    if (move?.kind === 'fall' || down) {
      // over on to its side, resting on the floor, not through it
      const lie = move ? tilt : down * 1.45
      body.rotation.set(0.16, 0, lie)
      body.position.set(0.45 * Math.sin(lie), 0.42 * Math.sin(lie), 0)
      if (down) body.scale.set(1, 1 + breath * 0.03, 1)
    }
    if (joy) {
      body.rotation.y *= 0.25 // face front, so the treat is in view
      body.rotation.x += joy.lean ?? 0
      body.rotation.z += calmly ? 0 : Math.sin(now / 260) * 0.035
      body.scale.multiplyScalar(1 + (joy.swell ?? 0))
    }
    if (held && !calmly) {
      // it swings behind the pointer, from the scruff of its neck
      const swing = clamp(held.vx / 40, -0.9, 0.9) + Math.sin(now / 90) * 0.06
      body.rotation.z += swing
      body.position.set(0.8 * Math.sin(swing), 0.8 * (1 - Math.cos(swing)), 0)
    }
    if (act) {
      body.scale.multiplyScalar(1 + act.swell)
      body.rotation.y += act.turn
      body.rotation.z += act.tilt
      body.rotation.x += act.flip + act.lean
      // head over heels about its middle, not its feet
      body.position.set(act.shift, 0.5 * (1 - Math.cos(act.flip)), -0.5 * Math.sin(act.flip))
    }

    /* wings: the stroke down is quicker than the lift */
    beat += dt * (flapping > 0.5 ? 34 : 15)
    const stroke = Math.sin(beat + Math.sin(beat) * 0.6)
    const spread = calmly ? 0 : flare(air, dt)
    wings.forEach((w, i) => {
      if (!w) return
      const wave = i && treat ? 0.55 : i && act ? act.wave * 1.5 : 0
      const out = w.side * (spread * 0.75 + stroke * flapping * 0.55 + Math.max(0, breath) * 0.025 + wave)
      spin.setFromAxisAngle(w.z, out)
      more.setFromAxisAngle(w.x, -spread * 0.25 * Math.max(0, stroke))
      w.node.quaternion.copy(w.turn).premultiply(more).premultiply(spin)
    })
    feet.forEach((f, i) => {
      if (!f) return
      const up = Math.max(0, (i ? -1 : 1) * step) * 0.16 + (move?.kind === 'fly' && height > 4 ? 0.1 : 0)
      f.node.position.copy(f.at).addScaledVector(f.y, up / f.scale)
    })

    /* eyes: they move first and fast, the body follows */
    const ex = lookX(calmly ? 0 : act && (act.gx || act.gy) ? act.gx : gx, dt)
    const ey = lookY(calmly ? 0 : act && (act.gx || act.gy) ? act.gy : gy, dt)
    for (const g of gazers) g?.node.position.copy(g.at).addScaledVector(g.x, (ex * 0.045) / g.scale).addScaledVector(g.y, (ey * 0.03) / g.scale)

    if (now > idle.blink + 190) idle.blink = now + (Math.random() < 0.18 ? 120 : rand(2200, 5200))
    const lidding = (now - idle.blink) / 190
    const blink = !calmly && lidding > 0 && lidding < 1 ? Math.sin(lidding * Math.PI) : 0
    // smiling whenever it is at rest, eyes open on the move, and whatever an act calls for
    const mood: Face = faint ? (move ? 'wide' : down === 1 ? 'shut' : 'sleepy') : held ? (held.shaken && held.shake > 0.5 ? 'wide' : 'angry') : sulk ? 'grumpy' : (joy?.face ?? doing?.act.face ?? (owed ? 'grumpy' : !move || now < move.start ? 'smile' : 'open'))
    rig.look(mood, blink)

    aloft = height
    doors()

    /* put it on the page */
    const unit = tall / size
    const box = size * 2.4
    canvas.style.transform = `translate(${pos.x - box / 2}px, ${pos.y - height - box * 0.75}px) scale(${unit})`
    canvas.style.transformOrigin = '50% 75%'
    canvas.style.visibility = ''
    const shrink = 1 - clamp(height / (tall * 2)) * 0.55
    shadow.style.width = `${tall * 0.95}px`
    shadow.style.height = `${tall * 0.24}px`
    shadow.style.transform = `translate(${pos.x - tall * 0.475}px, ${pos.y - tall * 0.13}px) scale(${shrink})`
    shadow.style.opacity = held ? '0' : String(shrink)
    pet.style.width = `${tall * 0.8}px`
    pet.style.height = `${tall}px`
    pet.style.transform = `translate(${pos.x - tall * 0.4}px, ${pos.y - height - tall}px)`
    if (pos.y > scrollY - size && pos.y - height - size * 2 < scrollY + innerHeight) renderer.render(scene, camera)

    /* a word once it has arrived */
    if (chat && ((move && !held && !faint) || now > chat.until)) chat = null
    const speak = (!move || !!held || !!faint) && (!!chat || (!held && !faint && !owed && !treat && since > 250 && since < 7000))
    if (speak) {
      const words = chat?.text ?? stops[here].say
      if (bubble.textContent !== words) bubble.textContent = words
      const wideB = bubble.offsetWidth
      let x = pos.x + tall * 0.55
      if (x + wideB > innerWidth - 24) x = pos.x - tall * 0.55 - wideB
      bubble.style.transform = `translate(${clamp(x, 8, innerWidth - wideB - 8)}px, ${pos.y - tall * 0.78}px)`
    }
    // No room for a note in the hallway: it would lie over the rooms.
    // Asked for, a word is always given.
    bubble.classList.toggle('on', speak && (!!chat || (!visit && !(lodger && stops[here].room.contains(lodger)))))
  })
}
