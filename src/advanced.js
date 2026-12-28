import { Motion } from './play.js'
import { clamp, damp, mix, smooth, HALF_PI, groundHeight, radius, section } from './world.js'

// One undo per click, keyboard walk, or continuous adjustment. Keep the
// actual position and the slice together, including midway across a span.
export class Steering extends Motion {
  reset() {
    super.reset()
    this.steering = null
    this.afterSlide = null
    this.manual = this.adjusting = false
    this.message = ''
    this.y = 0.06
  }
  get busy() {
    return !!this.turn || this.steering !== null
  }
  stop() {
    this.afterSlide = null
    this.point = null
    this.path = []
    this.manual = false
  }
  choosePath(path) {
    if (!path.length) return false
    this.save()
    this.manual = false
    this.path = path
    this.point = path.at(-1)
    return true
  }
  beginWalk(dx, du) {
    if ((dx || du) && !this.manual) this.save()
    this.manual = !!(dx || du)
  }
  steer(value, continuing = false) {
    if (this.turn || this.won) return
    const [min, max] = this.limits()
    const to = clamp(value, min, max)
    if (Math.abs(to - value) > 0.001) this.message = this.blocked()
    if (Math.abs(to - this.value) < 1e-6 && this.steering === null) return
    this.stop()
    if (!this.adjusting && this.steering === null) {
      this.save()
      this.turns++
    }
    this.adjusting = continuing
    this.steering = to
  }
  release() {
    this.adjusting = false
  }
  advance(dt, speed) {
    const delta = this.steering - this.value
    const done = Math.abs(delta) <= dt * speed
    this.setSlice(done ? this.steering : this.value + Math.sign(delta) * speed * dt)
    if (done) this.steering = null
  }
  finish() {
    this.stop()
    this.steering = null
    this.adjusting = false
    this.won = 0.001
    this.doorway = { ...this.p }
    this.face = -0.21
    this.audio.finish()
  }
  undo() {
    if (this.busy || this.won || !this.history.length) return
    this.manual = this.adjusting = false
    this.message = ''
    super.undo()
  }
}

const bed = (id, x1, x2, z1, z2, w1, w2, style) => ({ id, x1, x2, z1, z2, w1, w2, y: 0, style })
const bank = (name, x1, x2, z1, z2, style = 'green') =>
  bed(name, x1, x2, z1, z2, -3 - radius, 3 + radius, style)
const home = { x: 0, z: 2.45, w: 0, y: 0 }
export const millGoal = { x: 0, z: -1.91, w: 0 }
export const kites = [
  { x: -4.56, z: 0, w: 0, bit: 1 },
  { x: 4.56, z: 0, w: 0, bit: 2 },
]
const tower = bed('tower', -0.586, 0.586, -3.93, -2.81, -4, 4)
export const millTrees = [
  [-5.47, -2.66, 0.82],
  [5.48, -2.66, 0.867],
  [-5.59, 2.77, 0.4],
  [1.084, 3.72, 0.361],
  [-1.46, -3.61, 0.51],
]
const trunks = millTrees.map(([x, z]) => bed('trunk', x - 0.115, x + 0.115, z - 0.115, z + 0.115, -4, 4))
const obstacles = [tower, ...trunks]
export const millBeds = [
  bank('terrace', -1.95, 1.95, 0.95, 4 + radius),
  bank('mill', -1.95, 1.95, -4 - radius, -0.95),
]
for (const s of [-1, 1]) {
  const x = s * 4.56,
    id = s < 0 ? 'crane' : 'carp'
  millBeds.push(
    bank(id + 'South', x - 1.41, x + 1.41, 0.7, 3.25, 'blue'),
    bank(id + 'North', x - 1.41, x + 1.41, -3.25, -0.7, 'rose'),
    bed(id + 'Walk', x - 0.8, x + 0.8, -0.7, 0.7, -0.82, 0.82, 'plank'),
  )
  for (const end of [-1, 1]) {
    const z = 2.04 * end,
      w = s * end * 2.7
    millBeds.push(
      bed(
        id + (end < 0 ? 'Return' : 'Reach'),
        2.55 * s - 0.601,
        2.55 * s + 0.601,
        z - 0.8,
        z + 0.8,
        Math.max(-3 - radius, w - 0.72),
        Math.min(3 + radius, w + 0.72),
        'plank',
      ),
    )
  }
}
const millHeight = groundHeight(millBeds, millBeds, obstacles)

// Along the unseen direction the union of floor solids changes only at a
// face, or one foot radius away. Find the contiguous interval underfoot.
// A large slider jump cannot skip a stretch of water or a tree trunk.
const boundaries = ['w', 'z'].map((axis, i) => {
  const limit = i ? 4 : 3
  const ends = [...millBeds, ...obstacles].flatMap((b) => [b[axis + '1'], b[axis + '2']])
  return [
    ...new Set(
      ends
        .flatMap((x) => [x - radius, x, x + radius])
        .filter((x) => Math.abs(x) < limit)
        .concat([-limit, limit]),
    ),
  ].sort((a, b) => a - b)
})
export class MillPlay extends Steering {
  constructor(audio) {
    super(audio, home, millBeds, millHeight)
    this.layout = { beds: millBeds }
  }
  reset() {
    super.reset()
    this.bits = 0
    this.face = -0.36
  }
  get value() {
    return this.axis ? this.p.z : this.p.w
  }
  limits() {
    const { x, z, w } = this.p
    const stops = boundaries[this.axis]
    const can = (t) => this.height(x, this.axis ? t : z, this.axis ? w : t) !== null
    const far = (dir) => {
      let a = this.value
      for (const b of dir > 0 ? stops : [...stops].reverse()) {
        if ((b - a) * dir <= 0) continue
        if (!can((a + b) / 2)) break
        if (!can(b)) return b - dir * 1e-7
        a = b
      }
      return a
    }
    return [far(-1), far(1)]
  }
  blocked() {
    return this.axis
      ? 'The path ends here. Walk or turn to find another way.'
      : 'Step fully onto a bank to slide farther.'
  }
  setSlice(value) {
    this.p[this.axis ? 'z' : 'w'] = value
    this.cut = section(this.p, this.axis * HALF_PI)
  }
  snapshot() {
    return { ...super.snapshot(), bits: this.bits }
  }
  get slidingSeason() {
    return this.steering !== null && !this.axis
  }
  go(x, u) {
    // All six banks stay in place while W changes. Remember a quick tap
    // on one and route it in the chosen season, once the slide finishes.
    if (this.slidingSeason) {
      this.afterSlide = [x, u]
      return true
    }
    if (!super.go(x, u)) return false
    return this.choosePath(this.path)
  }
  update(dt, dx, du, quick) {
    const p = this.p
    this.moving = false
    if (this.turn) this.updateTurn(dt, dx, quick)
    else if (!this.won) {
      if (this.steering !== null) {
        this.advance(dt, quick ? 15 : 5.7)
        if (this.afterSlide && !this.busy) {
          const dest = this.afterSlide
          this.afterSlide = null
          if (!this.go(...dest)) this.message = 'Slide to find a connecting bridge.'
        }
      } else {
        this.beginWalk(dx, du)
        this.walkFrame(dt, dx, du)
      }
      for (const q of kites)
        if (!(this.bits & q.bit) && Math.hypot(p.x - q.x, p.z) < 0.65 && Math.abs(p.w) <= 0.6551) {
          this.bits |= q.bit
          this.audio.acquire()
          this.message =
            this.bits === 3
              ? 'Both kites are free. Find the mill in summer.'
              : q.bit === 1
                ? 'The crane takes flight.'
                : 'The carp takes flight.'
        }
      if (this.bits === 3 && Math.hypot(p.x, p.z - millGoal.z) < 0.642 && Math.abs(p.w) <= 0.62) {
        this.finish()
        if (this.axis) this.rotate(false, true)
      }
    }
    if (this.won) {
      this.won += dt
      const t = smooth(clamp(this.won / (quick ? 0.22 : 1.04)))
      for (const a of ['x', 'z', 'w']) p[a] = mix(this.doorway[a], millGoal[a], t)
      if (this.won < 1.45) this.cut = section(p, this.amount * HALF_PI)
    }
    this.y = damp(this.y, 0.068, dt, 20)
  }
  hint(detail = false) {
    if (this.turn) return 'After the turn, the slider moves you along the hidden axis.'
    if (this.axis) return 'You can walk through the seasons now. Turn again for the garden view.'
    const { x, z, w } = this.p,
      side = Math.sign(x),
      front = z > 0
    if (Math.abs(x) > 1.78 && Math.abs(x) < 3.32)
      return 'Finish crossing the wooden bridge before changing seasons.'
    if (Math.abs(x) < 1.95) {
      if (this.bits === 3 && !front) return 'Choose summer and stand on the gold disc in front of the mill.'
      if (!detail && !this.bits)
        return 'Each season has its own bridges. Slide from spring to autumn and watch the banks.'
      const target = this.bits === 1 ? 1 : -1
      const sign = target * (front ? 1 : -1)
      return (
        (sign * w < 2.39 ? 'Slide to ' + (sign < 0 ? 'spring' : 'autumn') + '. ' : '') +
        'Take the bridge to the ' +
        (target < 0 ? 'crane' : 'carp') +
        ' bank.'
      )
    }
    if (!(this.bits & (side < 0 ? 1 : 2)))
      return 'Choose summer on this bank. Walk to the kite over the short bridge.'
    if (front || Math.abs(z) < 0.87) return 'Cross the summer bridge to the bank nearest the mill.'
    if (!detail) return 'The paths to the mill and to the start appear in opposite seasons.'
    return 'Choose ' + (side > 0 ? 'spring' : 'autumn') + ' and cross to the mill.'
  }
}
