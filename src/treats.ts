/**
 * What cheers the owl up after it has been picked up. One is chosen at a time, and all
 * run the same way: it comes out, the owl enjoys it three times, and then it is finished.
 * Sizes are in owl heights.
 */
import * as THREE from 'three'
import type { Face } from './cute.ts'

export interface Moment {
  /** 0 to 1 as it comes out from behind the owl. */
  pull: number
  /** 0, up to 1 and back, once for each of the three turns. */
  reach: number
  /** 0 before the turns, then 1, 2, 3, and 4 for the finish. */
  step: number
  /** 0 to 1 while it goes, at the finish. */
  gone: number
  /** Seconds since it began. */
  t: number
  /** Where the beak is. */
  lips: { y: number; z: number }
}
export interface Look {
  face: Face
  /** The owl itself: off the floor, squashed, puffed up, leaning forward. */
  rise?: number
  press?: number
  swell?: number
  lean?: number
  tongue?: boolean
}
export interface Treat {
  /** Said as it comes out, at each turn, and when it is finished. */
  says: [string, string, string, string, string]
  bits: string
  thing: any
  play: (m: Moment) => Look
}

function paint(geometry: any, color: string, x = 0, y = 0, z = 0, roughness = 0.55) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide }))
  mesh.position.set(x, y, z)
  return mesh
}
const ball = (r: number, color: string, x = 0, y = 0, z = 0, roughness = 0.55) => paint(new THREE.SphereGeometry(r, 20, 14), color, x, y, z, roughness)
const tube = (top: number, bottom: number, h: number, color: string, x = 0, y = 0, z = 0) => paint(new THREE.CylinderGeometry(top, bottom, h, 24), color, x, y, z)
const group = (...parts: any[]) => {
  const g = new THREE.Group()
  g.add(...parts)
  return g
}
/** Round the owl from behind its back to the front, ending at `to`. */
const bring = (thing: any, m: Moment, to: [number, number, number], size = 1) => {
  const k = m.pull
  thing.position.set(0.62 + (to[0] - 0.62) * k, 0.18 + (to[1] - 0.18) * k, -0.3 + (to[2] + 0.3) * k)
  thing.rotation.set(0, 0, (1 - k) * 1.6)
  thing.scale.setScalar(Math.max(0.001, k * size))
}

function iceCream(): Treat {
  const cone = paint(new THREE.ConeGeometry(0.085, 0.24, 24), '#d39a52', 0, -0.02)
  cone.rotation.x = Math.PI
  const scoops = group(ball(0.103, '#f08aa6', 0, 0.045), ball(0.08, '#ffc23e', 0, 0.155), ball(0.028, '#c22a3c', 0.008, 0.245, 0, 0.25))
  for (let i = 0; i < 9; i++) scoops.add(ball(0.026, '#f08aa6', Math.cos((i * Math.PI) / 4.5) * 0.085, 0.002, Math.sin((i * Math.PI) / 4.5) * 0.085))
  scoops.position.y = 0.11
  const thing = group(cone, scoops)
  return {
    says: ['Luckily, I packed this.', '*lick*… oh.', '*lick*… mango. My favourite.', '*lick*… what was I cross about?', 'All better! Friends again?'],
    bits: '♥',
    thing,
    play(m) {
      bring(thing, m, [0.22 - 0.17 * m.reach, 0.24 + 0.1 * m.reach, m.lips.z + 0.03], 1 - m.gone)
      thing.rotation.z += -0.22 + 0.14 * m.reach
      scoops.scale.setScalar(1 - Math.min(3, Math.max(0, (m.t - 1.4) / 1.5)) * 0.17)
      return { face: m.step === 1 && m.reach < 0.45 ? 'open' : 'smile', press: m.reach * 0.07, lean: m.reach * 0.14, tongue: m.reach > 0.55 }
    },
  }
}

function balloon(): Treat {
  const heart = group(ball(0.11, '#e8455f', -0.072, 0.03, 0, 0.2), ball(0.11, '#e8455f', 0.072, 0.03, 0, 0.2))
  const point = paint(new THREE.ConeGeometry(0.148, 0.2, 24), '#e8455f', 0, -0.075, 0, 0.2)
  point.rotation.x = Math.PI
  point.scale.z = 0.62
  heart.add(point)
  heart.position.y = 0.56
  const string = tube(0.005, 0.005, 0.4, '#8a7a60', 0, 0.2)
  const thing = group(heart, string)
  return {
    says: ['Is that… for me?', 'Ooh, it floats!', 'Look, I’m floating too!', 'Higher! Hee hee!', 'Bye, balloon. I’m happy now.'],
    bits: '♥✦',
    thing,
    play(m) {
      const up = m.gone * m.gone
      bring(thing, m, [0.4, 0.3 + m.reach * 0.12 + up * 0.9, m.lips.z - 0.05], 1 - up * 0.7)
      thing.rotation.z += -0.12 + Math.sin(m.t * 3) * 0.1
      // it tugs the owl off its feet, a little further each time
      return { face: m.step >= 2 ? 'smile' : 'wide', rise: m.reach * (0.1 + 0.12 * Math.min(3, m.step)) }
    },
  }
}

function flower(): Treat {
  const petals = group(ball(0.045, '#ffc23e', 0, 0, 0.02))
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    const petal = ball(0.05, i % 2 ? '#f6a5c0' : '#f08aa6', Math.cos(a) * 0.082, Math.sin(a) * 0.082)
    petal.scale.set(1.15, 0.75, 0.35)
    petal.rotation.z = a
    petals.add(petal)
  }
  petals.position.y = 0.17
  const leaf = ball(0.055, '#5f9c66', 0.045, 0.01)
  leaf.scale.set(1, 0.45, 0.25)
  leaf.rotation.z = 0.5
  const thing = group(petals, tube(0.012, 0.012, 0.3, '#4f8a55'), leaf)
  return {
    says: ['A flower? You shouldn’t have.', '*sniff*… lovely.', '*sniiiff*… like a garden.', 'Ah… ah… ACHOO!', 'I’m keeping this forever.'],
    bits: '✿♥',
    thing,
    play(m) {
      bring(thing, m, [0.2 - 0.14 * m.reach, 0.3 + 0.07 * m.reach, m.lips.z + 0.05], 1 - m.gone)
      thing.rotation.z += -0.2
      // the third sniff is one too many
      const sneeze = m.step === 3 ? Math.max(0, m.reach - 0.6) / 0.4 : 0
      petals.rotation.z = m.t * 0.6 + sneeze * 3
      return { face: sneeze ? 'shut' : m.reach > 0.4 ? 'shut' : 'smile', lean: m.reach * 0.1 - sneeze * 0.45, rise: sneeze * 0.18 }
    },
  }
}

function cupcake(): Treat {
  const icing = group(ball(0.1, '#f6a5c0'), ball(0.07, '#f6a5c0', 0, 0.065), ball(0.04, '#f6a5c0', 0, 0.115), ball(0.03, '#c22a3c', 0, 0.16, 0, 0.25))
  const sprinkles = ['#ffc23e', '#5fb0d9', '#ffffff', '#7ac46f']
  for (let i = 0; i < 12; i++) icing.add(ball(0.012, sprinkles[i % 4], Math.cos(i * 2.4) * 0.085, 0.02 + (i % 3) * 0.022, Math.sin(i * 2.4) * 0.085))
  icing.position.y = 0.07
  const thing = group(tube(0.1, 0.074, 0.11, '#7a5536'), icing)
  return {
    says: ['Emergency cupcake!', '*nom*', '*nom nom*… sprinkles!', '*NOM*. No regrets.', 'Crumbs and all: forgiven.'],
    bits: '✦♥',
    thing,
    play(m) {
      const eaten = Math.min(3, Math.max(0, (m.t - 1.5) / 1.5))
      bring(thing, m, [0.22 - 0.2 * m.reach, 0.25 + 0.2 * m.reach, m.lips.z + 0.06], (1 - eaten * 0.2) * (1 - m.gone))
      const chew = m.reach > 0.6 ? Math.abs(Math.sin(m.t * 18)) : 0
      return { face: m.reach > 0.5 ? 'shut' : 'smile', press: chew * 0.09, lean: m.reach * 0.12, swell: eaten * 0.035 * (1 - m.gone) }
    },
  }
}

function teddy(): Treat {
  const fur = '#a9713f'
  const thing = group(
    ball(0.095, fur), ball(0.085, fur, 0, 0.14), ball(0.035, fur, -0.065, 0.215), ball(0.035, fur, 0.065, 0.215),
    ball(0.038, '#ecd3ac', 0, 0.12, 0.072), ball(0.011, '#2c1d12', 0, 0.132, 0.11), ball(0.011, '#2c1d12', -0.033, 0.165, 0.074), ball(0.011, '#2c1d12', 0.033, 0.165, 0.074),
    ball(0.038, fur, -0.095, 0.02, 0.03), ball(0.038, fur, 0.095, 0.02, 0.03), ball(0.044, fur, -0.058, -0.085, 0.045), ball(0.044, fur, 0.058, -0.085, 0.045),
  )
  return {
    says: ['Mr. Buttons! You found him!', '*squeeze*', '*squeeeze*… so soft.', 'One more. For science.', 'Okay. I’m happy. So is he.'],
    bits: '♥',
    thing,
    play(m) {
      const k = m.reach
      bring(thing, m, [0.2 - 0.18 * k, 0.24 + 0.05 * k, m.lips.z + 0.02], 1 - m.gone)
      thing.scale.x *= 1 - k * 0.14 // squashed in the hug
      thing.rotation.z += Math.sin(m.t * 4) * 0.08
      return { face: k > 0.35 ? 'love' : 'smile', swell: k * 0.09, press: k * 0.06 }
    },
  }
}

function present(): Treat {
  const lid = group(paint(new THREE.BoxGeometry(0.23, 0.05, 0.23), '#ffc23e'), ball(0.032, '#e8455f', -0.028, 0.045), ball(0.032, '#e8455f', 0.028, 0.045))
  const box = group(paint(new THREE.BoxGeometry(0.2, 0.17, 0.2), '#5f7fd0'), paint(new THREE.BoxGeometry(0.045, 0.174, 0.204), '#ffc23e'))
  const points = Array.from({ length: 10 }, (_, i) => new THREE.Vector2(Math.sin((i * Math.PI) / 5), Math.cos((i * Math.PI) / 5)).multiplyScalar(i % 2 ? 0.058 : 0.135))
  const star = paint(new THREE.ExtrudeGeometry(new THREE.Shape(points), { depth: 0.035, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }), '#ffd23e', 0, 0, 0, 0.3)
  const thing = group(box, lid, star)
  return {
    says: ['A present? NOW?', '*shake shake*… hmm.', 'It rattles. Good sign.', 'Opening it…!', 'A star! Best day ever.'],
    bits: '✦★♥',
    thing,
    play(m) {
      bring(thing, m, [0.3, 0.14, m.lips.z + 0.02], 1 - m.gone * 0.999)
      const shaking = m.step === 1 || m.step === 2 ? m.reach : 0
      thing.rotation.z += Math.sin(m.t * 30) * 0.18 * shaking
      // on the third turn the lid flies off and the star comes up
      const open = m.step === 4 ? 1 : m.step === 3 ? Math.min(1, m.reach * 1.6 + (m.t > 4.65 ? 1 : 0)) : 0
      lid.position.set(open * 0.19, 0.11 + open * 0.2 - open * open * 0.24, 0)
      lid.rotation.z = -open * 2
      star.visible = open > 0.05
      star.position.y = 0.04 + open * 0.3
      star.rotation.y = Math.sin(m.t * 3) * 0.6
      star.scale.setScalar(Math.max(0.001, open))
      return { face: open > 0.3 ? 'love' : shaking ? 'squint' : 'wide', rise: open * m.reach * 0.3 }
    },
  }
}

export const makeTreats = (): Treat[] => [iceCream(), balloon(), flower(), cupcake(), teddy(), present()]

/** The tongue, for licking. */
export function tongueOf() {
  const tongue = ball(0.04, '#e8647c')
  tongue.scale.set(0.75, 1.15, 0.6)
  return tongue
}
