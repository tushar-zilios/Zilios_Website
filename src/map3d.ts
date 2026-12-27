/**
 * The floor plan in 3D, opened from the bar. Turn it, point at a room and its door opens,
 * the owl walks over and the room wakes up; press to fly in and go there.
 * The model is made in Blender by brand/floorplan.py, which names the parts that move.
 */
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { $, el, still } from './dom.ts'
import { isDark, setDark } from './theme.ts'
import { LASTS, nextAct, pose, rigOf, sparkle, type Act } from './cute.ts'
import './styles/map3d.css'
import './styles/owl.css'

type Room = 'hall' | 'accounts' | 'tracker' | 'workspace' | 'zi'

interface About {
  name: string
  line: string
  has: string[]
  /** Middle of the room on the floor, and where the owl stands for it. */
  at: [x: number, z: number]
  owl: [x: number, z: number]
  /** Which way its door swings. */
  swing: number
}

const ROOMS: Record<Room, About> = {
  hall: { name: 'Home', line: 'One business through one working day.', has: ['Follow the day from 9:00', 'Try the demos', 'Book a walkthrough'], at: [-4.1, 0], owl: [-3, 0.1], swing: 0 },
  accounts: { name: 'Accounts', line: 'Enter it once, and the books keep themselves.', has: ['Invoices and bills', 'GST and TDS working', 'Stock and bank matching'], at: [0.1, -2], owl: [-0.4, 0], swing: 1 },
  tracker: { name: 'Tracker', line: 'Who does what, and by when.', has: ['Tasks in five views', 'Sprints and epics', 'Projects and their money'], at: [4.2, -2], owl: [4.6, 0], swing: 1 },
  workspace: { name: 'Workspace', line: 'Talk where the work is.', has: ['Calendar, chat and calls', 'Your own mailbox', 'Drive, documents and whiteboard'], at: [0.1, 2], owl: [0.8, 0], swing: -1 },
  zi: { name: 'ZI', line: 'One assistant for the whole platform.', has: ['Reads bills from a photo', 'Runs your task list', 'Drafts mail and slides'], at: [4.2, 2], owl: [4.6, 0], swing: -1 },
}
const KEYS = Object.keys(ROOMS) as Room[]
const MOVING = /^(door|spin|bob|float|blink|look|type)_/

let dialog: HTMLDialogElement | null = null
let start: () => void = () => {}

/** Where a room leads: read from the bar, so it stays right however the site is served. */
const address = (room: Room) =>
  (room === 'hall' ? $<HTMLAnchorElement>('.brand') : $<HTMLAnchorElement>(`#menu a.in-${room}`))!.href

export function openMap(): void {
  dialog ??= build()
  if (dialog.open) return
  dialog.showModal()
  start()
}

const button = (cls: string, text: string) => {
  const b = el('button', cls, text)
  b.type = 'button'
  return b
}

function build(): HTMLDialogElement {
  const box = el('dialog', 'map')
  box.setAttribute('aria-label', 'Floor plan in 3D')
  box.innerHTML = `<div class="map-bar"><p><b>Look around</b><span>Point at a room to wake it. Press it to go in.</span></p><button type="button" class="map-close">Close</button></div>
    <div class="map-stage"><canvas></canvas><nav class="map-labels" aria-label="Rooms"></nav>
    <div class="map-card" inert><div class="map-card-in"><b></b><p></p><ul></ul></div><a class="map-open"></a></div>
    <p class="map-say" role="status"></p>
    <div class="map-tools" role="toolbar" aria-label="Look at"></div>
    <div class="map-load"><svg viewBox="0 0 160 100" aria-hidden="true">${[[4, 4, 44, 92], [52, 4, 50, 42], [106, 4, 50, 42], [52, 54, 50, 42], [106, 54, 50, 42]]
      .map(([x, y, w, h], i) => `<rect class="in-${KEYS[i]}" x="${x}" y="${y}" width="${w}" height="${h}" pathLength="1"/>`)
      .join('')}</svg><p class="map-wait" role="status">Drawing the building…</p><span class="map-progress" aria-hidden="true"><i></i></span></div></div>`
  document.body.append(box)

  const stage = $('.map-stage', box)!
  const canvas = $<HTMLCanvasElement>('canvas', box)!
  const wait = $('.map-wait', box)!
  const loading = $('.map-load', box)!
  const bar = $<HTMLElement>('.map-progress i', box)!
  /** How much of the model has arrived, when it opened, and when the building began to rise. */
  let got = 0
  let ready = false
  let shownFirst = false
  let entered = false
  let opened = 0
  let intro: number | null = null
  const card = $('.map-card', box)!
  const open = $<HTMLAnchorElement>('.map-open', card)!

  const go = (room: Room) => {
    const to = new URL(address(room))
    // Already there: just shut the plan and go to the top.
    if (to.pathname === location.pathname) {
      box.close()
      scrollTo({ top: 0, behavior: still.matches ? 'auto' : 'smooth' })
    } else location.assign(to)
  }

  let hovered: Room | null = null
  let picked: Room | null = null
  /** The room that is awake: the one pointed at, else the one flown to. */
  const active = () => hovered ?? picked
  let enter: (room: Room) => void = go
  let fly: (room: Room | null) => void = () => {}
  let touring = 0

  const chips = new Map<Room, HTMLButtonElement>()
  const labels = new Map<Room, HTMLAnchorElement>()
  let leaving = 0
  /** In or out. Leaving waits a moment, so crossing a wall between rooms doesn't blink it. */
  const reveal = (on: boolean) => {
    clearTimeout(leaving)
    const set = () => {
      card.classList.toggle('show', on)
      card.inert = !on
    }
    if (on) set()
    else leaving = window.setTimeout(set, 220)
  }
  /** The card grows or shrinks to the next room's words instead of jumping. */
  const resize = (fill: () => void) => {
    const from = card.offsetHeight
    fill()
    if (still.matches || !card.classList.contains('show')) return
    const to = card.offsetHeight
    if (from !== to) card.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: 320, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' })
    // the new words rise into place, one line after another
    ;[...$('.map-card-in', card)!.querySelectorAll('b, p, li')].forEach((line, i) =>
      line.animate([{ opacity: 0, translate: '0 7px' }, { opacity: 1, translate: '0 0' }], { duration: 300, delay: i * 35, easing: 'ease-out', fill: 'backwards' }),
    )
  }
  const show = () => {
    const room = active()
    for (const [name, a] of labels) a.classList.toggle('on', name === room)
    for (const [name, b] of chips) b.setAttribute('aria-pressed', String(name === picked))
    if (room && card.dataset.room !== room) {
      const about = ROOMS[room]
      resize(() => {
        card.dataset.room = room
        $('b', card)!.textContent = about.name
        $('p', card)!.textContent = about.line
        $('ul', card)!.replaceChildren(...about.has.map((h) => el('li', '', h)))
        open.textContent = room === 'hall' ? 'Go to the home page' : `Open ${about.name}`
        open.href = address(room)
      })
    }
    reveal(!!room)
  }
  const point = (room: Room | null) => {
    hovered = room
    canvas.style.cursor = room ? 'pointer' : 'grab'
    show()
  }
  const stopTour = () => {
    clearInterval(touring)
    touring = 0
    tour.setAttribute('aria-pressed', 'false')
  }
  const pick = (room: Room | null) => {
    picked = room
    hovered = null
    fly(room)
    show()
    // On a phone the row of rooms scrolls: keep the chosen one in sight.
    const chip = room && chips.get(room)
    if (chip) tools.scrollTo({ left: chip.offsetLeft - (tools.clientWidth - chip.offsetWidth) / 2, behavior: still.matches ? 'auto' : 'smooth' })
  }
  open.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    go(card.dataset.room as Room)
  })

  // The names are real links, so the plan also works from a keyboard, or with no 3D at all.
  for (const room of KEYS) {
    const a = el('a', `map-label`, ROOMS[room].name)
    a.href = address(room)
    a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault()
      enter(room)
    })
    a.addEventListener('pointerenter', () => point(room))
    a.addEventListener('pointerleave', () => point(null))
    a.addEventListener('focus', () => point(room))
    a.addEventListener('blur', () => point(null))
    $('.map-labels', box)!.append(a)
    labels.set(room, a)
  }

  const tools = $('.map-tools', box)!
  const whole = button('', 'Whole building')
  whole.addEventListener('click', () => {
    stopTour()
    pick(null)
  })
  tools.append(whole)
  for (const room of KEYS) {
    const b = button('', ROOMS[room].name)
    b.addEventListener('click', () => {
      stopTour()
      pick(room)
    })
    tools.append(b)
    chips.set(room, b)
  }
  const tour = button('map-extra', 'Take the tour')
  tour.setAttribute('aria-pressed', 'false')
  tour.addEventListener('click', () => {
    if (touring) return stopTour()
    let i = 0
    pick(KEYS[0])
    touring = window.setInterval(() => pick(KEYS[++i % KEYS.length]), 3200)
    tour.setAttribute('aria-pressed', 'true')
  })
  const night = button('map-extra', 'Night')
  night.setAttribute('aria-pressed', 'false')
  tools.append(tour, night)

  $('.map-close', box)!.addEventListener('click', () => box.close())
  // A press on the dimmed page around it closes it. It has to start out there too,
  // so turning the building and letting go outside doesn't.
  const outside = (e: MouseEvent) => {
    const r = box.getBoundingClientRect()
    return e.target === box && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
  }
  let began = false
  box.addEventListener('pointerdown', (e) => (began = outside(e)))
  box.addEventListener('click', (e) => {
    if (began && outside(e)) box.close()
    began = false
  })
  box.addEventListener('close', () => {
    stopTour()
    hovered = null
    pick(null)
  })

  let renderer: any
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  } catch {
    box.classList.add('flat')
    wait.textContent = ''
    return box
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  const scene = new THREE.Scene()
  // A soft studio around the building, so metal, screens and skin catch some light.
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
  const sun = new THREE.DirectionalLight('#fff3df', 1.9)
  sun.position.set(-6, 11, 5)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(2048)
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 })
  sun.shadow.bias = -0.0005
  sun.shadow.normalBias = 0.02
  const sky = new THREE.HemisphereLight('#ffffff', '#b7ad9b', 1.7)
  scene.add(sun, sky)
  // One lamp over each room, lit after dark or when the room is awake.
  const lamps = new Map(
    KEYS.map((room) => {
      const light = new THREE.PointLight('#ffc978', 0, 6, 1.6)
      light.position.set(ROOMS[room].at[0], 1.7, ROOMS[room].at[1])
      scene.add(light)
      return [room, light]
    }),
  )
  // Night is the dark theme: either switch turns both.
  let dark = isDark()
  const daylight = () => {
    dark = isDark()
    night.setAttribute('aria-pressed', String(dark))
    night.textContent = dark ? 'Day' : 'Night'
    stage.classList.toggle('night', dark)
  }
  night.addEventListener('click', () => setDark(!isDark()))
  document.addEventListener('zef:theme', daylight)
  daylight()
  /** Set the light at once, so the plan opens already in day or night. */
  const settle = () => {
    sun.intensity = dark ? 0.45 : 1.7
    sky.intensity = dark ? 0.75 : 1.25
    scene.environmentIntensity = dark ? 0.14 : 0.35
    for (const lamp of lamps.values()) lamp.intensity = dark ? 5 : 0
  }

  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 200)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.enableDamping = true
  controls.maxPolarAngle = 1.15
  controls.minPolarAngle = 0.15

  /* ---- the model ---- */

  const rooms = new Map<Room, any>()
  const floors = new Map<Room, any>()
  const doors = new Map<Room, any>()
  const moving: { node: any; kind: string; room: Room | null; y: number; turn: number; phase: number }[] = []
  let owl: any = null

  /** Hundreds of still blocks become one shape per colour, which draws far faster. */
  const merge = (group: any) => {
    group.updateWorldMatrix(true, true)
    const back = group.matrixWorld.clone().invert()
    const alike = new Map<any, { shapes: any[]; meshes: any[] }>()
    const walk = (node: any) => {
      for (const child of node.children) {
        if (MOVING.test(child.name) || child.name.startsWith('floor_')) continue
        if (child.isMesh) {
          const shape = child.geometry.clone().applyMatrix4(back.clone().multiply(child.matrixWorld))
          for (const extra of Object.keys(shape.attributes)) if (extra !== 'position' && extra !== 'normal') shape.deleteAttribute(extra)
          const set = alike.get(child.material) ?? { shapes: [], meshes: [] }
          set.shapes.push(shape)
          set.meshes.push(child)
          alike.set(child.material, set)
        }
        walk(child)
      }
    }
    walk(group)
    for (const [material, { shapes, meshes }] of alike) {
      const one = mergeGeometries(shapes)
      if (!one) continue
      for (const m of meshes) m.removeFromParent()
      const mesh = new THREE.Mesh(one, material)
      mesh.castShadow = mesh.receiveShadow = true
      group.add(mesh)
    }
  }

  const loader = new GLTFLoader()
  loader.load(
    `${import.meta.env.BASE_URL}map/floorplan.glb`,
    (gltf: any) => {
      const root = gltf.scene
      root.traverse((n: any) => {
        if (n.isMesh) n.castShadow = n.receiveShadow = true
        const kind = MOVING.exec(n.name)?.[1]
        if (!kind || kind === 'door') return
        let up = n.parent
        while (up && !up.name.startsWith('room_')) up = up.parent
        moving.push({ node: n, kind, room: up ? (up.name.slice(5) as Room) : null, y: n.position.y, turn: n.rotation.y, phase: moving.length * 1.7 })
      })
      scene.add(root)
      root.updateWorldMatrix(true, true)
      for (const name of KEYS) {
        const node = root.getObjectByName(`room_${name}`)
        if (!node) continue
        rooms.set(name, node)
        const floor = root.getObjectByName(`floor_${name}`)
        if (floor) {
          floor.material = floor.material.clone()
          floor.material.emissive = floor.material.color.clone()
          floor.material.emissiveIntensity = 0
          floors.set(name, floor)
        }
        const door = root.getObjectByName(`door_${name}`)
        if (door) doors.set(name, door)
        merge(node)
      }
      const shell = root.getObjectByName('building')
      if (shell) merge(shell)
      ready = true
    },
    (e: ProgressEvent) => {
      if (e.total) got = Math.min(1, e.loaded / e.total)
    },
    () => {
      box.classList.add('flat')
      wait.textContent = 'The 3D model did not load. The rooms are still here.'
    },
  )
  // The same owl that walks the page. It only adds to the model, so a failure is let go.
  loader.load(`${import.meta.env.BASE_URL}owl/owl-face.glb`, (gltf: any) => {
    const model = gltf.scene
    const bounds = new THREE.Box3().setFromObject(model, true)
    const size = bounds.getSize(new THREE.Vector3())
    const middle = bounds.getCenter(new THREE.Vector3())
    model.position.set(-middle.x, -bounds.min.y, -middle.z)
    model.traverse((n: any) => {
      n.castShadow = n.isMesh
    })
    rig = rigOf(model)
    rig.look('smile')
    owl = new THREE.Group()
    const sized = new THREE.Group()
    sized.scale.setScalar(0.95 / size.y)
    sized.add(model)
    owl.add(sized)
    owl.position.set(ROOMS.hall.owl[0], 0, ROOMS.hall.owl[1])
    scene.add(owl)
  })

  /* ---- coming in ---- */

  /** The drawing clears, the camera swoops down and the rooms come up one after another. */
  const enterScene = () => {
    entered = shownFirst = true
    loading.classList.add('done')
    wait.textContent = ''
    if (still.matches) return
    intro = performance.now()
    stage.classList.add('rising')
    rise(intro)
    camera.position.setFromSphericalCoords(far * 1.3, 0.16, turn - 0.7)
    controls.target.set(0, 0, 0)
    travel(view(picked), 1600)
  }
  /** Where each room has got to, on its way up. */
  const rise = (now: number) => {
    const since = intro === null ? Infinity : now - intro
    KEYS.forEach((name, i) => {
      const u = Math.min(1, Math.max(0, (since - 120 - i * 130) / 700))
      // past full height and back, like something set down
      const k = 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2
      rooms.get(name)?.scale.setScalar(1).setY(Math.max(0.001, k))
    })
    if (intro !== null && since > 1500) {
      intro = null
      stage.classList.remove('rising')
    }
  }
  /** While the model arrives. The first time it is held long enough to be seen. */
  const progress = (now: number) => {
    const least = shownFirst || still.matches ? 0 : 1300
    const elapsed = now - opened
    const time = least ? Math.min(1, elapsed / least) : 1
    bar.style.scale = `${Math.max(0.04, Math.min(time, ready ? 1 : Math.max(got * 0.9, 0.1)))} 1`
    if (ready && elapsed >= least) enterScene()
  }

  /* ---- pointing and pressing ---- */

  const ray = new THREE.Raycaster()
  const under = (e: PointerEvent): { room: Room | null; owl: boolean } => {
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera)
    let node = ray.intersectObjects(scene.children, true)[0]?.object
    while (node) {
      if (node === owl) return { room: null, owl: true }
      if (node.name.startsWith('room_')) return { room: node.name.slice(5) as Room, owl: false }
      node = node.parent
    }
    return { room: null, owl: false }
  }
  let doing: { act: Act; start: number } | null = null
  let rig: ReturnType<typeof rigOf> | null = null
  const say = $('.map-say', box)!
  let hush = 0
  let down: { x: number; y: number } | null = null
  canvas.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, y: e.clientY }
    stopTour()
  })
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || down) return
    const hit = under(e)
    point(hit.room)
    if (hit.owl) canvas.style.cursor = 'pointer'
  })
  canvas.addEventListener('pointerleave', () => {
    if (hovered) point(null)
  })
  canvas.addEventListener('pointerup', (e) => {
    const moved = down ? Math.hypot(e.clientX - down.x, e.clientY - down.y) : Infinity
    down = null
    // A drag turns the building; only a press that stayed put counts.
    if (moved >= 8) return
    const hit = under(e)
    if (hit.owl) {
      const here = active() ?? 'hall'
      const act = nextAct(here, dark)
      doing = { act, start: performance.now() }
      say.textContent = act.say
      say.classList.add('on')
      clearTimeout(hush)
      hush = window.setTimeout(() => say.classList.remove('on'), 4200)
      const r = canvas.getBoundingClientRect()
      if (!still.matches) sparkle(stage, e.clientX - r.left, e.clientY - r.top, act.bits)
    }
    else if (!hit.room) return
    // With no mouse to hover with, the first tap looks in and the second goes in.
    else if (e.pointerType !== 'mouse' && picked !== hit.room) pick(hit.room)
    else enter(hit.room)
  })

  /* ---- the camera ---- */

  let far = 20
  let framed = ''
  let turn = 0
  let flight: { start: number; time: number; from: [any, any]; to: [any, any]; then?: () => void } | null = null
  const view = (room: Room | null): [position: any, target: any] => {
    const tall = camera.aspect < 0.9
    const target = room ? new THREE.Vector3(ROOMS[room].at[0], 0, ROOMS[room].at[1]) : new THREE.Vector3()
    const distance = room ? far * (tall ? 0.56 : 0.52) : far
    const position = new THREE.Vector3().setFromSphericalCoords(distance, room ? 0.62 : tall ? 0.45 : 0.68, turn).add(target)
    return [position, target]
  }
  const travel = (to: [any, any], time: number, then?: () => void) => {
    if (still.matches) {
      camera.position.copy(to[0])
      controls.target.copy(to[1])
      controls.update()
      then?.()
      return
    }
    controls.enabled = false
    flight = { start: performance.now(), time, from: [camera.position.clone(), controls.target.clone()], to, then }
  }
  fly = (room) => travel(view(room), 750)
  enter = (room) => {
    stopTour()
    picked = room
    hovered = null
    show()
    // Right up to the room, then through to its page.
    const [position, target] = view(room)
    position.lerp(target, 0.35)
    travel([position, target], 800, () => go(room))
  }

  /** Far enough back that the whole building fits, whatever shape the screen is. */
  const frame = () => {
    const { width, height } = stage.getBoundingClientRect()
    if (!width || !height) return
    framed = `${width} ${height}`
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    // On a tall screen the building is turned so its long side runs down the screen.
    const tall = camera.aspect < 0.9
    const half = Math.tan((camera.fov * Math.PI) / 360)
    const [across, deep] = tall ? [8.6, 14.4] : [14.4, 9]
    far = Math.max(across / 2 / (half * camera.aspect), deep / 2 / half) * 1.04
    turn = tall ? -Math.PI / 2 : 0
    controls.minAzimuthAngle = turn - 1.3
    controls.maxAzimuthAngle = turn + 1.3
    controls.minDistance = far * 0.3
    controls.maxDistance = far * 1.35
    flight = null
    controls.enabled = true
    const [position, target] = view(picked)
    camera.position.copy(position)
    controls.target.copy(target)
    controls.update()
  }
  // Only a real change of size moves the camera: opening must not cut the swoop short.
  new ResizeObserver(() => {
    const { width, height } = stage.getBoundingClientRect()
    if (`${width} ${height}` !== framed) frame()
  }).observe(stage)

  /* ---- alive ---- */

  const spot = new THREE.Vector3()
  let heading = 0
  let last = performance.now()
  const draw = () => {
    const now = performance.now()
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const t = now / 1000
    const calm = still.matches
    const ease = (rate: number) => (calm ? 1 : 1 - Math.exp(-rate * dt))
    const room = active()

    if (!entered) progress(now)
    if (intro !== null) rise(now)

    if (flight) {
      const u = Math.min(1, (now - flight.start) / flight.time)
      const k = u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2
      camera.position.lerpVectors(flight.from[0], flight.to[0], k)
      controls.target.lerpVectors(flight.from[1], flight.to[1], k)
      if (u === 1) {
        const { then } = flight
        flight = null
        controls.enabled = true
        then?.()
      }
    }
    controls.update()

    for (const [name, door] of doors) door.rotation.y += ((name === room ? ROOMS[name].swing * (Math.PI / 2) : 0) - door.rotation.y) * ease(8)
    for (const [name, floor] of floors) floor.material.emissiveIntensity += ((name === room ? 0.22 : 0) - floor.material.emissiveIntensity) * ease(8)
    for (const [name, lamp] of lamps) lamp.intensity += ((name === room ? (dark ? 14 : 3) : dark ? 5 : 0) - lamp.intensity) * ease(6)
    sun.intensity += ((dark ? 0.45 : 1.7) - sun.intensity) * ease(4)
    sky.intensity += ((dark ? 0.75 : 1.25) - sky.intensity) * ease(4)
    scene.environmentIntensity += ((dark ? 0.14 : 0.35) - scene.environmentIntensity) * ease(4)

    if (!calm) {
      for (const m of moving) {
        // Everything idles; in the room that is awake it gets busy.
        const lively = m.room === room ? 1 : 0.22
        if (m.kind === 'spin') m.node.rotation.y += dt * (m.room === room ? 2.6 : 0.5) * (m.node.name.endsWith('2') ? -1 : 1)
        else if (m.kind === 'float') m.node.position.y = m.y + Math.sin(t * 2 + m.phase) * 0.14 * lively
        else if (m.kind === 'bob') m.node.position.y = m.y + Math.abs(Math.sin(t * 4 + m.phase)) * (m.room === room ? 0.09 : 0.012)
        else if (m.kind === 'look') m.node.rotation.y = m.turn + Math.sin(t * 0.7 + m.phase) * (m.room === room ? 0.55 : 0.2)
        else if (m.kind === 'type') m.node.position.y = m.y + Math.max(0, Math.sin(t * 13 + m.phase)) * (m.room === room ? 0.016 : 0.004)
        else m.node.scale.setScalar(m.room === room ? 1 + Math.max(0, Math.sin(t * 5 + m.phase)) * 0.18 : 1)
      }
    }

    if (owl) {
      const [x, z] = ROOMS[room ?? 'hall'].owl
      const dx = x - owl.position.x
      const dz = z - owl.position.z
      const left = Math.hypot(dx, dz)
      const step = calm ? left : Math.min(left, dt * 6)
      if (left > 0.001) {
        owl.position.x += (dx / left) * step
        owl.position.z += (dz / left) * step
      }
      const walking = left > 0.05
      if (doing && now - doing.start > LASTS[doing.act.move]) doing = null
      const act = doing && !calm ? pose(doing.act.move, (now - doing.start) / LASTS[doing.act.move]) : null
      rig!.look(doing?.act.face ?? 'smile')
      const beat = act ? Math.sin(t * 22) * act.flapping * 0.55 + act.air * 0.75 : 0
      rig!.flap([beat, beat + (act ? act.wave * 1.5 : 0)])
      owl.position.y = calm ? 0 : act ? act.rise * 0.95 : walking ? Math.abs(Math.sin(t * 13)) * 0.16 : Math.sin(t * 2) * 0.012
      if (intro !== null) owl.position.y += Math.max(0, 1 - Math.max(0, now - intro - 800) / 600) ** 2 * 5
      owl.visible = entered && (intro === null || now - intro > 800)
      // It looks where it is going; arrived, it turns to the door; otherwise to you.
      const toYou = Math.atan2(camera.position.x - owl.position.x, camera.position.z - owl.position.z)
      const facing = act ? toYou : walking ? Math.atan2(dx, dz) : room && room !== 'hall' ? (ROOMS[room].swing > 0 ? Math.PI * 0.8 : Math.PI * 0.2) : toYou
      heading += Math.atan2(Math.sin(facing - heading), Math.cos(facing - heading)) * ease(10)
      owl.rotation.set((act?.flip ?? 0) + (act?.lean ?? 0), heading + (act?.turn ?? 0), act?.tilt ?? 0, 'YXZ')
      // the sideways part of a movement moves the model, not where it stands
      owl.children[0].position.x = (act?.shift ?? 0) * 0.95
      owl.scale.setScalar(1 + (act?.swell ?? 0))
      // what it says hangs just over its head
      spot.set(owl.position.x, owl.position.y + 1.2, owl.position.z).project(camera)
      say.style.left = `${Math.min(80, Math.max(20, ((spot.x + 1) / 2) * 100))}%`
      say.style.top = `${Math.min(85, Math.max(14, ((1 - spot.y) / 2) * 100))}%`
    }

    for (const [name, a] of labels) {
      spot.set(ROOMS[name].at[0], 1.25, ROOMS[name].at[1]).project(camera)
      a.style.left = `${((spot.x + 1) / 2) * 100}%`
      a.style.top = `${((1 - spot.y) / 2) * 100}%`
      // In close, only the names still in the picture are of any use.
      a.style.visibility = spot.z > 1 || Math.abs(spot.x) > 0.96 || Math.abs(spot.y) > 0.9 ? 'hidden' : ''
    }
    renderer.render(scene, camera)
  }

  start = () => {
    frame()
    daylight()
    settle()
    last = opened = performance.now()
    entered = false
    intro = null
    stage.classList.remove('rising')
    for (const room of rooms.values()) room.scale.setScalar(1)
    loading.classList.toggle('done', ready && shownFirst)
    if (ready && shownFirst) enterScene()
    renderer.setAnimationLoop(draw)
  }
  box.addEventListener('close', () => renderer.setAnimationLoop(null))
  return box
}
