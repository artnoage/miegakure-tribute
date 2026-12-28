import { Steering } from './advanced.js'
import { clamp, damp, mix, smooth, section } from './world.js'

// The chart is a view along X. Each island is a ball in XZW, so its
// visible shore is a circle whose radius changes as the slice turns.
const t = 3.25,
  far = t * Math.sqrt(3),
  near = far - t
export const stars = [
  { name: 'Sun', x: -2.36, z: t, w: 0, color: 0xffc054 },
  { name: 'Moon', x: 2.36, z: -t, w: 0, color: 0xb6dfff },
  { name: 'Rose', x: 0, z: 0, w: -far, color: 0xff809c },
  { name: 'Mint', x: -2.29, z: -near, w: t, color: 0x68ffe8 },
  { name: 'Iris', x: 2.29, z: near, w: t, color: 0xe5a0ff },
]
export const shore = 1.81,
  foot = 1.395
const degrees = Math.PI / 180
export const threads = [
  [0, 1],
  [0, 2],
  [2, 1],
  [0, 3],
  [3, 1],
  [0, 4],
  [4, 1],
].map(([a, b], i) => {
  const p = stars[a],
    q = stars[b]
  const angle = Math.round(Math.atan((q.w - p.w) / (q.z - p.z)) / degrees) || 0
  return { a, b, angle, bit: 1 << i }
})
export const allLit = (1 << threads.length) - 1
const other = (e, v) => (e.a === v ? e.b : e.b === v ? e.a : null)
export const signedAngle = (a) =>
  (a < -0.05 ? '−' : a > 0.05 ? '+' : '') + Math.abs(Math.round(a * 10) / 10) + '°'

// A breadth-first search in (island, lit threads) space gives an optional
// next step even when reaching the goal requires unweaving a thread first.
export function weavePlan(at, bits) {
  const key = (a, b) => a * 128 + b
  const queue = [{ at, bits, steps: [] }]
  const seen = new Set([key(at, bits)])
  for (const s of queue) {
    if (s.bits === allLit && s.at === 0) return s.steps
    for (const e of threads) {
      const next = other(e, s.at)
      if (next === null) continue
      const mask = s.bits ^ e.bit,
        k = key(next, mask)
      if (seen.has(k)) continue
      seen.add(k)
      queue.push({ at: next, bits: mask, steps: [...s.steps, { e, next }] })
    }
  }
  return null
}
function project(cut) {
  return stars.map(({ x, z, w }, i) => {
    const d = cut.separation(z, w)
    return {
      i,
      x,
      u: cut.depth(z, w),
      d,
      r: Math.sqrt(Math.max(0, shore * shore - d * d)),
      walk: Math.sqrt(Math.max(0, foot * foot - d * d)),
    }
  })
}
export function nearestOnThread(a, b, x, u) {
  const dx = b.x - a.x,
    du = b.u - a.u
  const q = clamp(((x - a.x) * dx + (u - a.u) * du) / (dx * dx + du * du))
  return { x: a.x + q * dx, u: a.u + q * du }
}
const onThread = (a, b, x, u) => {
  const center = nearestOnThread(a, b, x, u)
  return Math.hypot(x - center.x, u - center.u) <= 0.45
}
const inDisc = (p, x, u) => Math.abs(p.d) <= foot + 1e-8 && Math.hypot(x - p.x, u - p.u) <= p.walk + 1e-8
const start = { x: stars[0].x, y: 0, z: stars[0].z, w: stars[0].w }
export class LoomPlay extends Steering {
  constructor(audio) {
    super(audio, start, [], null)
    this.height = (x, u) => this.floor(x, u)
  }
  reset() {
    super.reset()
    this.face = -0.53
    this.at = this.bits = 0
    this.setSlice(0)
    this.flash = null
  }
  snapshot() {
    return { ...super.snapshot(), angle: this.angle, at: this.at, bits: this.bits }
  }
  undo() {
    if (this.busy || this.won || !this.history.length) return
    super.undo()
    this.setSlice(this.angle)
    this.flash = null
  }
  setSlice(value) {
    this.angle = value
    this.amount = Math.abs(value) / 90
    this.cut = section(this.p, value * degrees)
    this.discs = project(this.cut)
    this.link =
      threads.find(
        (e) =>
          other(e, this.at) !== null &&
          Math.abs(e.angle - value) <= 5.75 &&
          Math.abs(this.discs[e.a].d) <= foot + 1e-8 &&
          Math.abs(this.discs[e.b].d) <= foot + 1e-8,
      ) ?? null
  }
  get value() {
    return this.angle
  }
  get depth() {
    return this.cut.depth(this.p.z, this.p.w)
  }
  get ashore() {
    return inDisc(this.discs[this.at], this.p.x, this.depth)
  }
  limits() {
    return this.ashore ? [-90, 90] : [this.angle, this.angle]
  }
  blocked() {
    return 'Reach an island before you turn. You can also undo.'
  }
  rotate() {
    if (!this.busy) this.steer(this.angle + (this.angle > 0 ? -90 : 90))
  }
  floor(x, u) {
    if (inDisc(this.discs[this.at], x, u)) return 0
    if (!this.link) return null
    const a = this.discs[this.link.a],
      b = this.discs[this.link.b]
    return inDisc(a, x, u) || inDisc(b, x, u) || onThread(a, b, x, u) ? 0 : null
  }
  flat() {
    return { x: this.p.x, y: 0, z: this.depth, w: 0 }
  }
  go(x, u) {
    if (this.busy || this.won || this.floor(x, u) === null) return false
    const goal = { x, u }
    if (!this.link) return this.choosePath([goal])

    // Both shores and the beam are convex. When a straight walk might cut
    // the corner between them, enter or leave the centerline inside the
    // shore. Every segment is then entirely within one of the three shapes.
    const a = this.discs[this.link.a],
      b = this.discs[this.link.b]
    const from = { x: this.p.x, u: this.depth }
    for (const d of [a, b]) {
      if (inDisc(d, from.x, from.u) && inDisc(d, x, u)) return this.choosePath([goal])
    }
    function approach(q) {
      if (onThread(a, b, q.x, q.u)) return []
      const [d, farBank] = inDisc(a, q.x, q.u) ? [a, b] : [b, a]
      const f = (0.84 * d.walk) / Math.hypot(b.x - a.x, b.u - a.u)
      return [{ x: mix(d.x, farBank.x, f), u: mix(d.u, farBank.u, f) }]
    }
    return this.choosePath([...approach(from), ...approach(goal), goal])
  }
  arrive(dest) {
    const { bit } = this.link
    this.bits ^= bit
    this.at = dest
    this.flash = { time: 0, lit: !!(this.bits & bit), i: dest }
    if (this.bits === allLit && this.at === 0) {
      this.finish()
    } else if (this.bits & bit) {
      this.audio.acquire()
    } else {
      this.audio.land(0)
      this.message = 'Crossing twice unweaves a thread.'
    }
  }
  update(dt, dx, du, quick) {
    const p = this.p
    this.moving = false
    if (this.flash) this.flash.time += dt
    if (this.won) {
      this.won += dt
      const f = smooth(clamp(this.won / (quick ? 0.22 : 1.55)))
      for (const a of ['x', 'z', 'w']) p[a] = mix(this.doorway[a], start[a], f)
      if (this.won < 1.702) this.setSlice(mix(this.exitAngle, 0, f))
    } else if (this.steering !== null) {
      this.advance(dt, quick ? 610 : 171)
    } else if (dx || du || this.path.length) {
      this.beginWalk(dx, du)
      const q = this.flat()
      this.walkFrame(dt, dx, du, q, 0, this.height)
      p.x = q.x
      p.z = this.cut.z0 + q.z * this.cut.c
      p.w = this.cut.w0 + q.z * this.cut.s
      if (this.link) {
        const next = other(this.link, this.at)
        if (inDisc(this.discs[next], q.x, q.z)) {
          this.exitAngle = this.angle
          this.arrive(next)
        }
      }
    } else this.manual = false
    this.y = damp(this.y, 0.073, dt, 20)
  }
  hint(detail = false) {
    if (!this.ashore) return 'The thread holds your angle steady. Walk to the island at the far end.'
    const step = weavePlan(this.at, this.bits)?.[0]
    if (!step) return 'All seven threads are glowing.'
    if (!detail)
      return this.bits
        ? 'Each crossing flips one thread. Light all seven and finish at the Sun. Choose a new angle on the chart.'
        : 'Drag the angle until two stars connect. Walk across the light. Crossing the same thread twice erases it.'
    const name = stars[step.next].name
    return (
      (this.link === step.e ? 'Use this bridge. ' : 'Turn to ' + signedAngle(step.e.angle) + '. ') +
      'Walk to ' +
      name +
      (this.bits & step.e.bit ? ' to undo this thread.' : ' to light the thread.')
    )
  }
}
