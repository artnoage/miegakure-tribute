import { Motion } from './play.js'
import { clamp, damp, mix, smooth, section, groundHeight, HALF_PI, radius } from './world.js'

// The boat is constrained to x=0. Z and W are two perpendicular channels
// through the same lake. A reef occupies a cell in both directions.
export const cell = 2.16
export const launch = { z: 1, w: 0 }
export const shrine = { z: -1, w: 0 }
export const bell = { x: 4.42, z: -1.72, w: 0 }
export const reefs = [
  [0, 0],
  [-1, -2],
  [-2, -1],
  [2, -1],
  [-1, 2],
].map(([z, w]) => ({ z, w }))
export const koi = [
  { z: 1, w: 2, bit: 1, name: 'gold', color: '#ffb33f', side: -1 },
  { z: 1, w: -1, bit: 2, name: 'jade', color: '#59f5df', side: 1 },
]
export const same = (a, b) => a.z === b.z && a.w === b.w
export const shore = (at) => (same(at, launch) ? -1 : same(at, shrine) ? 1 : 0)
export const channel = (axis) => (axis ? 'w' : 'z')
export function slide(at, axis, dir) {
  const d = channel(axis)
  let stop = at
  for (let i = 1; i <= 4; i++) {
    const next = { z: at.z, w: at.w }
    next[d] += i * dir
    if (Math.abs(next[d]) > 2 || reefs.some((r) => same(next, r))) break
    stop = next
  }
  if (stop === at) return null
  return { stop, axis, dir, catchBit: koi.find((k) => same(k, stop))?.bit ?? 0 }
}

// Search from the actual stop, including each collected fish in the
// state. Reversing a slide need not take you back to your starting pool.
export function crossings(at, fish, axis = 0) {
  const queue = [{ at, fish, path: [] }],
    visited = new Set()
  for (const step of queue) {
    const key = [step.at.z, step.at.w, step.fish].join()
    if (visited.has(key)) continue
    visited.add(key)
    if (step.fish === 3 && same(step.at, shrine)) return step.path
    const first = step.path.at(-1)?.axis ?? axis
    for (const a of [first, 1 - first]) {
      for (const dir of [1, -1]) {
        const move = slide(step.at, a, dir)
        if (move) queue.push({ at: move.stop, fish: step.fish | move.catchBit, path: [...step.path, move] })
      }
    }
  }
  return null
}

const spawn = { x: -4.27, z: cell, w: 0, y: 0 }
export const banks = [
  { id: 'iris', style: 'blue', x1: -6.16, x2: -2.86, z1: -2.2, z2: 3.64, w1: -1.37, w2: 1.37, y: 0 },
  { id: 'temple', style: 'green', x1: 2.86, x2: 6.16, z1: -3.67, z2: 1.66, w1: -1.37, w2: 1.37, y: 0 },
]
const pierRadius = 0.82
const piers = [-1, 1].map((side) => ({
  id: side === 1 ? 'arrival' : 'departure',
  style: 'pier',
  x1: side === 1 ? 1.08 : -2.86,
  x2: side === 1 ? 2.86 : -1.08,
  z1: -side * cell - pierRadius,
  z2: -side * cell + pierRadius,
  w1: -pierRadius,
  w2: pierRadius,
  y: 0,
}))
export const ferryGround = [...banks, ...piers]
export const wisteria = { x: -4.97, z: -0.81, w: 0, r: 0.37 }
const obstacles = [
  wisteria,
  { x: 5.76, z: 0.87, w: 0, r: 0.27 },
  ...[-1, 1].flatMap((a) =>
    [-1, 1].map((b) => ({ x: bell.x + a * 1.04, z: bell.z + b * 1.04, w: 0, r: 0.136 })),
  ),
]
const top = groundHeight(ferryGround, ferryGround, [], obstacles)

export class FerryPlay extends Motion {
  constructor(audio) {
    super(audio, spawn, ferryGround, top)
  }
  reset() {
    super.reset()
    this.boat = launch
    this.aboard = false
    this.fish = 0
    this.trip = null
    this.dock = null
    this.message = ''
    this.warned = false
    this.face = 0.136
    this.arrived = 10
    this.sails = 0
  }
  get busy() {
    return !!(this.turn || this.trip || this.dock)
  }
  get side() {
    return shore(this.boat)
  }
  get pierInView() {
    const fixed = channel(1 - this.axis)
    return Math.abs(this.p[fixed] - this.boat[fixed] * cell) <= pierRadius - radius
  }
  get position() {
    const { boat, trip } = this
    if (!trip) return { z: boat.z * cell, w: boat.w * cell }
    const f = smooth(trip.t)
    return { z: mix(boat.z, trip.stop.z, f) * cell, w: mix(boat.w, trip.stop.w, f) * cell }
  }
  snapshot() {
    const { aboard, boat, fish, sails } = this
    return { ...super.snapshot(), aboard, boat, fish, sails }
  }
  undo() {
    super.undo()
    this.message = ''
    this.arrived = 10
  }
  go(x, u) {
    if (this.busy || this.won) return false
    if (this.aboard) {
      if (x === 0) return this.sail(Math.sign(u - this.position[channel(this.axis)]))
      if (Math.sign(x) !== this.side) return false
      this.docking(false, { x: Math.abs(x) < 1.76 ? this.side * 2.7 : x, u })
      return true
    }
    if (x === 0 && this.side) {
      if (!this.pierInView) return false
      if (Math.abs(this.p.x) < 1.46) {
        this.docking(true)
        return true
      }
      return super.go(1.34 * this.side, this.position[channel(this.axis)])
    }
    return super.go(x, u)
  }
  sail(dir) {
    if (!this.aboard || this.busy || this.won || !dir) return false
    const move = slide(this.boat, this.axis, Math.sign(dir))
    if (!move) return false
    this.save()
    const d = channel(this.axis)
    const distance = Math.abs(move.stop[d] - this.boat[d])
    this.trip = { ...move, t: 0, seconds: 0.49 + 0.23 * distance }
    this.face = dir > 0 ? 0 : Math.PI
    this.audio.sail(this.trip.seconds)
    return true
  }
  // A key press is one decision. Holding a key cannot accidentally
  // launch a second crossing when the first ends or when boarding.
  steer(dx, du) {
    if (!this.aboard || this.busy || this.won) return
    if (du) {
      if (!this.sail(du)) this.message = 'The channel ends here. Try turning in 4D.'
    } else if (dx && dx === this.side) this.docking(false)
    else if (dx) this.message = 'Sail along the lit channel or turn in 4D.'
  }
  docking(enter, goal) {
    this.save()
    this.path = []
    this.point = null
    const to = enter ? { x: 0, ...this.position, y: 0 } : { x: this.side * 1.58, ...this.position, y: 0 }
    this.dock = { enter, from: { ...this.p }, to, goal, t: 0 }
    this.face = Math.sign(to.x - this.p.x) * HALF_PI
    this.audio.step(true)
  }
  advance(dt, quick) {
    const trip = this.trip
    trip.t = clamp(trip.t + dt / (quick ? 0.22 : trip.seconds))
    Object.assign(this.p, this.position)
    if (trip.t < 1) return
    const d = channel(this.axis),
      other = channel(1 - this.axis)
    const missed = koi.find(
      (k) =>
        !(this.fish & k.bit) &&
        k[other] === this.boat[other] &&
        (k[d] - this.boat[d]) * (k[d] - trip.stop[d]) < 0,
    )
    this.sails++
    this.arrived = 0
    this.boat = trip.stop
    this.trip = null
    this.face = 0.04
    if (trip.catchBit && !(this.fish & trip.catchBit)) {
      this.fish |= trip.catchBit
      this.audio.acquire()
      this.message =
        this.fish === 3
          ? 'Both koi are with you. Find the bell.'
          : 'A ' + (trip.catchBit === 1 ? 'gold' : 'jade') + ' koi joined you.'
    } else if (missed) this.message = 'You sailed past a koi. Find a way to stop beside it.'
    else if (this.side === 1 && this.fish === 3) this.message = 'Step ashore and walk to the bell.'
  }
  update(dt, dx, du, quick) {
    const p = this.p
    this.arrived += dt
    this.moving = false
    if (this.turn) this.updateTurn(dt, dx, quick)
    else if (this.trip) this.advance(dt, quick)
    else if (this.dock) {
      const dock = this.dock
      dock.t = clamp(dock.t + dt / (quick ? 0.2 : 0.51))
      for (const d of ['x', 'z', 'w']) p[d] = mix(dock.from[d], dock.to[d], dock.t)
      this.moving = true
      if (dock.enter) this.cut = section(p, this.axis * HALF_PI)
      if (dock.t >= 1) {
        this.dock = null
        this.aboard = dock.enter
        this.face = dock.enter ? 0.04 : this.face
        if (dock.goal) this.go(dock.goal.x, dock.goal.u)
      }
    } else if (!this.aboard && !this.won) {
      this.walkFrame(dt, dx, du)
      if (this.moving && Math.abs(p.x) < 1.46 && Math.sign(p.x) === this.side) this.docking(true)
      else if (Math.hypot(p.x - bell.x, p.z - bell.z, p.w) < 0.84) {
        if (this.fish === 3) {
          this.won = 0.001
          this.doorway = { ...p }
          this.face = 0.02
          this.path = []
          this.point = null
          if (this.axis) this.rotate(false, true)
          this.audio.bell()
        } else if (!this.warned) {
          this.warned = true
          this.message = 'The bell is waiting for both koi.'
        }
      } else this.warned = false
    }
    if (this.won) {
      this.won += dt
      const t = smooth(clamp(this.won / 0.98))
      p.x = mix(this.doorway.x, bell.x, t)
      p.w = mix(this.doorway.w, 0, t)
      if (!this.axis) p.z = mix(this.doorway.z, bell.z + 1.9, smooth(clamp((this.won - 1.28) / 1.04)))
      if (this.turn || this.won < 1.38) this.cut = section(p, this.amount * HALF_PI)
      this.moving = this.won >= 1.28 && this.won < 2.32
    }
    const platform = Math.max(Math.abs(p.x - bell.x), Math.abs(p.z - bell.z), Math.abs(p.w))
    const barefoot = 0.042 + 0.098 * smooth(clamp((1.29 - platform) * 3))
    const bob = this.aboard ? 0.034 * Math.sin(this.arrived * 2.7) : 0
    this.y = damp(this.y, p.y + (this.aboard ? 0.105 : barefoot) + bob, dt, 27)
  }
  hint(detail = false) {
    if (this.turn) return 'A turn changes which channel you see. The ferry stays put.'
    if (this.dock) return 'Let the hare reach the end of the pier.'
    if (this.trip) return 'The ferry stops at the last open pool before a reef or the shore.'
    if (!this.aboard) {
      if (this.side === 1 && this.fish === 3) {
        if (Math.abs(this.p[channel(1 - this.axis)] - bell[channel(1 - this.axis)]) >= 0.84)
          return 'Turn in 4D to find a way under the bell.'
        return 'Walk under the bronze bell to ring it.'
      }
      if (!this.pierInView) {
        if (!this.axis)
          return 'The pier is out of this slice. Turn, walk to the middle of the bank and turn back.'
        return this.side < 0
          ? 'Turn, then walk to the wooden pier beside the stone path.'
          : 'Turn, then walk toward the bell to find the temple pier.'
      }
      return detail
        ? 'Select the white paper boat, or walk to the end of the wooden pier.'
        : 'Board the paper ferry and look for the koi on the lake chart.'
    }
    const [move] = crossings(this.boat, this.fish, this.axis)
    if (!move) return 'Step onto the temple pier and walk up to the bronze bell.'
    if (detail) {
      if (move.axis !== this.axis) return 'Turn in 4D here. Ask again for the next crossing.'
      const arrow = move.axis ? (move.dir > 0 ? 'bottom' : 'top') : move.dir > 0 ? 'right' : 'left'
      return 'On the chart, select the lit stop toward the ' + arrow + '.'
    }
    if (this.fish === 3) return 'The bell is marked on the chart. Stop at its pier to step ashore.'
    if (!this.sails && !this.axis)
      return 'The boat glides to the last open pool. Turn in 4D to find a channel with koi.'
    if (this.fish === 1)
      return 'If you keep passing the jade koi, try approaching it from the other direction in 4D.'
    return 'Stop on a koi’s pool to bring it along. The reefs and the shore are your brakes.'
  }
}
