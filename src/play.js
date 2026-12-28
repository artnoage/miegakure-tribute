import {
  HALF_PI,
  walk,
  section,
  route,
  start,
  height,
  grounds,
  gate,
  links,
  stair,
  inside,
  sunReach,
  takesLight,
  reachesGate,
  mix,
  clamp,
  smooth,
  damp,
} from './world.js'

export function padAt(p) {
  return links.find(
    (l) =>
      Math.abs(p.x - l.x) < l.dx - 0.135 &&
      Math.abs(p.z - l.z) < l.dz - 0.088 &&
      (Math.abs(p.w) < 1.316 || Math.abs(p.w - l.side * 4) < 1.31),
  )
}

export class Motion {
  constructor(audio, spawn, beds, top) {
    this.spawn = spawn
    this.grounds = beds
    this.height = top
    this.audio = audio
    this.reset()
  }
  reset() {
    this.p = { ...this.spawn }
    this.path = []
    this.history = []
    this.axis = 0
    this.amount = 0
    this.turn = null
    this.held = false
    this.taken = 0
    this.won = 0
    this.doorway = null
    this.moving = false
    this.turns = 0
    this.distance = 0
    this.face = 0.041
    this.y = 0.094
    this.point = null
    this.cut = section(this.p, 0)
  }
  save() {
    this.history.push(this.snapshot())
  }
  snapshot() {
    return { p: { ...this.p }, axis: this.axis, turns: this.turns, taken: this.taken, face: this.face }
  }
  get busy() {
    return !!this.turn
  }
  rotate(hold = false, final = false) {
    if (this.busy || (this.won && !final)) return
    this.path = []
    this.point = null
    if (!final) this.save()
    this.held = hold
    this.turn = { start: this.axis, end: 1 - this.axis, t: 0, finish: final }
    this.audio.turn(!this.axis)
  }
  scrub(delta) {
    const t = this.turn
    if (!this.held || !t?.paused) return
    t.scrub = true
    t.t = clamp(t.t + delta * (t.end - t.start))
  }
  undo() {
    if (this.busy || this.won) return
    const saved = this.history.pop()
    if (!saved) return
    Object.assign(this, {
      ...saved,
      path: [],
      point: null,
      amount: saved.axis,
      moving: false,
      cut: section(saved.p, HALF_PI * saved.axis),
      y: saved.p.y + 0.08,
    })
    this.audio.button()
  }
  go(x, u) {
    if (this.busy || this.won) return false
    this.path = route(this.p, this.axis, x, u, this.height)
    this.point = this.path.at(-1)
    return !!this.point
  }
  updateTurn(dt, dx, quick) {
    const p = this.p
    const t = this.turn
    const seconds = quick ? 0.22 : t.finish ? 1.31 : 1.04
    if (this.held) {
      if (!t.scrub) t.t = Math.min(0.5, t.t + dt / seconds)
      if (t.t === 0.5) t.paused = true
      if (t.paused && dx) this.scrub(dx * dt * 0.69)
    } else t.t = Math.min(1, t.t + dt / seconds)
    const before = this.amount
    this.amount = mix(t.start, t.end, smooth(t.t))
    if (t.t >= 1 && !this.held) {
      this.axis = t.end
      this.amount = this.axis
      this.turn = null
      if (!t.finish) {
        this.turns++
        this.audio.land(this.axis)
      }
    }
    if (this.amount !== before) this.cut = section(p, this.amount * HALF_PI)
  }
  walkFrame(dt, dx, du, p = this.p, axis = this.axis, heightAt = this.height) {
    const U = axis ? 'w' : 'z'
    if (dx || du) {
      this.path = []
      this.point = null
      const norm = Math.hypot(dx, du)
      dx /= norm
      du /= norm
    }
    let remaining = dt * 3.06,
      covered = 0
    while (remaining > 1e-6 && (dx || du || this.path.length)) {
      let a = dx,
        b = du,
        d = remaining
      const next = this.path[0]
      if (next) {
        a = next.x - p.x
        b = next.u - p[U]
        const length = Math.hypot(a, b)
        if (length < 0.0001) {
          this.path.shift()
          continue
        }
        a /= length
        b /= length
        d = Math.min(length, remaining)
      }
      const advance = walk(p, axis, a * d, b * d, heightAt)
      if (advance > 0) {
        this.face = Math.atan2(a, b)
        this.moving = true
        this.distance += advance
        covered += advance
      }
      if (next) {
        if (advance < 0.00001) {
          this.path = []
          this.point = null
          break
        }
        if (Math.hypot(next.x - p.x, next.u - p[U]) < 0.0001) this.path.shift()
      }
      remaining -= d
    }
    if (!this.path.length) this.point = null
    if (covered && this.distance > 0.91) {
      this.audio.step((Math.abs(p.w) > 1.37 && Math.abs(p.w) < 2.73) || (p.y > 0 && p.y < gate.y))
      this.distance %= 0.91
    }
  }
}

export class Play extends Motion {
  constructor(audio) {
    super(audio, start, grounds, height)
  }
  update(dt, dx, du, quick) {
    const p = this.p
    if (this.taken) this.taken += dt
    if (this.won) this.won += dt
    this.moving = false
    if (this.turn) {
      this.updateTurn(dt, dx, quick)
    } else if (!this.won) {
      this.walkFrame(dt, dx, du)
      if (!this.taken && takesLight(p)) {
        this.taken = 0.001
        this.audio.acquire()
      }
      if (this.taken && reachesGate(p)) {
        this.won = 0.001
        this.doorway = { ...p }
        this.path = []
        this.point = null
        this.face = -0.15
        if (this.axis) this.rotate(false, true)
        this.audio.finish()
      }
    }
    if (this.won && this.doorway) {
      const f = smooth(clamp(this.won / 0.78))
      p.x = mix(this.doorway.x, gate.x, f)
      if (!this.axis) p.z = mix(this.doorway.z, gate.z + 1.54, smooth(clamp((this.won - 1.25) / 1.07)))
      p.w = mix(this.doorway.w, 0, f)
      if (this.busy || this.won < 0.9) this.cut = section(p, this.amount * HALF_PI)
      this.moving = this.won >= 1.25 && this.won < 2.32
    }
    const pad = padAt(p)
    this.y = damp(this.y, p.y + (pad ? 0.094 : 0.038), dt, 25)
  }
  hint(detail = false) {
    const { p, axis, taken } = this,
      w = Math.abs(p.w)
    if (this.turn) return 'Your feet stay still. The ground you see is changing.'
    const atStair = p.z >= stair.back && p.z <= stair.front
    if (!taken && p.w > 1.37 && p.x < stair.left) {
      if (axis && Math.abs(p.z - 0.75) < 0.56)
        return 'The sun is still in the cage. Take the bridge back to the green bank.'
      if (axis || w < 2.73) return 'Turn again to find the way back to the cage.'
      return 'The sun is still in the cage. Turn on the lower jade disc and go back across the bridge.'
    }
    if (!taken && p.x >= stair.left && (p.w > 1.37 || p.x > 3)) {
      if (w < 1.37)
        return axis
          ? 'Cross back to the golden bank. The gate needs the sun.'
          : 'Turn on the disc under the gate to go back for the sun.'
      if (w < 2.73)
        return axis
          ? 'Go toward the golden bank to find a way back to the cage.'
          : 'Turn again to see the bridge.'
      if (!axis && p.w < stair.farW) return 'Turn on a red step. You can go back down and look for the sun.'
      if (axis && !atStair) return 'Turn again to find the red steps back to the lower bank.'
      return 'Go back down the steps. The moon gate needs the sun.'
    }
    if (w > 1.37 && w < 2.73) {
      if (!axis) return 'You sliced through a bridge. Turn again to see where it leads.'
      return 'Walk to the far end of this bridge before you turn.'
    }
    if (!axis) {
      if (p.w < -2.72) {
        if (Math.hypot(p.x, p.z + 0.75) < 0.43)
          return 'Turn here and follow the bridge back to the green bank.'
        return detail
          ? 'Stand on the jade disc at the other end of the stone path and turn.'
          : 'The bamboo grove runs behind the cage in the fourth direction. Find the second disc.'
      }
      if (p.w > 2.72) {
        if (p.x > 3.5) return 'Turn on the high disc to see a bridge leading back to the gate.'
        if (p.w >= stair.farW) return 'The whole staircase is visible here. Climb to the high bank.'
        return detail
          ? 'Stand on the first red step and turn. Walk around the gap along the near edge.'
          : 'The steps seem broken here. What would you see if you turned on a step?'
      }
      if (inside(p)) {
        if (!taken && w >= sunReach)
          return 'The sun is just outside this slice. Turn, walk to the middle of a jade disc, then turn again.'
        if (!taken) return 'Step into the light between the two discs.'
        if (Math.hypot(p.x, p.z - 0.75) < 0.44) return 'Turn here to see the way to the golden bank.'
        return detail
          ? 'Follow the compass’s Z arrow from the middle of the cage. Turn on that disc.'
          : 'The cage has two openings. Look for a way to the golden bank.'
      }
      if (p.x > 2.9)
        return w < 0.73 ? 'Walk through the glowing moon gate.' : 'Turn and walk into the middle of the gate.'
      return detail
        ? 'Stand on the jade disc beside the maple tree and turn. Cross the wooden bridge.'
        : 'Turning trades depth for a fourth direction. The jade discs mark useful places to try it.'
    }
    const pad = padAt(p)
    if (inside(p)) {
      if (!taken && Math.abs(p.z) < sunReach) return 'Walk into the light at the center of the green bank.'
      if (!taken && w >= sunReach)
        return 'Walk to the middle of the green bank before turning to look for the light.'
      if (!taken) return 'Turn inside the cage to see the sun between the two discs.'
      if (Math.abs(p.z - 0.75) > 0.56)
        return 'Turn inside the cage, walk to its other disc, and turn once more.'
      return 'Walk out toward the red steps. You can take the light through this opening.'
    }
    if (p.w < -2.72) {
      if (Math.abs(p.z + 0.75) < 0.52)
        return 'Cross from the blue bank into the center of the cage, then turn.'
      return 'Turn on the blue bank to see a path through the bamboo.'
    }
    if (p.w > 2.72) {
      if (p.x > 3.5)
        return Math.abs(p.z - gate.z) < 0.692
          ? 'Walk across the last bridge to the high green bank.'
          : 'Turn again and look for the high disc.'
      if (atStair) return 'All seven steps meet on the outer edge, farther along the fourth direction.'
      return 'Turn on the golden bank to find a way up to the gate.'
    }
    if (p.x > 3) return 'Step into the middle of the high green bank and turn.'
    if (Math.abs(p.z - 1.55) < 0.69)
      return 'Follow the short wooden bridge to the blue bank, then turn again.'
    if (pad) return 'Look for a bridge to another bank.'
    return 'Turn back. Walk to the jade disc by the maple tree and turn there.'
  }
}
