import { Motion } from './play.js'
import { clamp, damp, mix, smooth, groundHeight, section, HALF_PI, radius } from './world.js'

// The two introductory gardens use exactly the same motion and collision
// rules as the main puzzles. A cue points at a real, reachable destination.
const bed = (id, x1, x2, z1, z2, w1, w2, style = 'green') => ({ id, x1, x2, z1, z2, w1, w2, y: 0, style })
const disc = (x, z) => ({ x, z, w: 0, y: 0, dz: 0.89 })
const bud = { x: 1.04, z: 0, w: -4.38 }
const light = { x: 1.544, z: -1.139, w: 0 }

const bloom = {
  spawn: { x: -1.69, y: 0, z: 1.24, w: 0 },
  pads: [disc(1.04, 0)],
  goal: bud,
  beds: [
    bed('blossom', -3.52, 3.54, -1.96, 2.095, -1.42, 1.42),
    bed('lotus', -0.99, 3.22, -1.42, 1.42, -5.77, -3.04, 'rose'),
    bed('link0', 0.16, 1.92, -0.82, 0.82, -3.04, -1.42, 'link'),
  ],
  trees: [
    { x: -2.42, z: -0.99, w: 0, r: 0.34, kind: 'cherry', size: 0.92 },
    { x: 2.79, z: -0.87, w: -5.22, r: 0.24, kind: 'pine', size: 0.392 },
  ],
  lamps: [
    [-3.04, 1.38, 0],
    [2.98, 1.52, 0],
    [-0.53, 0.55, -4.87],
    [2.875, 0.32, -5.249],
  ],
  posts: [-1, 1].map((s) => ({ x: 1.04 + s * 1.092, z: -0.52, w: 0, r: 0.166 })),
}
const fire = {
  spawn: { x: -3.24, y: 0, z: 1.13, w: 0 },
  pads: [disc(-2.024, 0.67), disc(2.024, 0.67)],
  goal: light,
  beds: [
    bed('firefly', -4.01, -0.84, -2.085, 2.08, -3.58, 1.23, 'blue'),
    bed('fox', 0.84, 4.01, -2.085, 2.08, -3.58, 1.23),
    bed('lanternWalk', -0.84, 0.84, -0.16, 1.5, -3.32, -1.58, 'passage'),
  ],
  trees: [
    { x: -3.28, z: -1.18, w: -0.19, r: 0.32, kind: 'maple', size: 0.694 },
    { x: 3.481, z: -1.631, w: -0.21, r: 0.21, kind: 'pine', size: 0.417 },
  ],
  lamps: [
    [-1.28, -1.48, 0],
    [-1.253, 0.67, -2.99],
    [1.263, 0.67, -2.99],
    [3.56, 1.594, 0],
  ],
  posts: [{ x: 3.127, z: -0.516, w: 0, r: 0.248 }],
}
export const lessons = { 'first-bloom': bloom, foxfire: fire }
const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z, p.w - q.w)
const walkTo = (step, point, object, hint) => ({ step, point, object, hint })
const turnAt = (step, text, hint) => ({ step, text, hint, turn: true })

// Recompute the next useful action from position. A player can explore
// early, do an extra turn or undo without getting stuck in a script.
function bloomCue(game) {
  const { p, axis } = game
  const pad = bloom.pads[0]
  if (axis) {
    if (p.w >= -3.04 && Math.abs(p.z) > 0.82 - radius)
      return turnAt(
        0,
        'Turn back to find the disc.',
        'The bridge lines up with the jade disc. Turn back, then walk onto its star.',
      )
    if (Math.abs(p.z) >= 0.696)
      return turnAt(2, 'Turn to face the lotus.', 'Turn on this bank to line up with the pink bud.')
    return walkTo(2, bud, 'pink bud', 'The bridge was here all along. Walk across it to wake the lotus.')
  }
  if (p.w <= -3.04 && Math.abs(p.w - bud.w) < 0.77)
    return walkTo(2, bud, 'pink bud', 'Walk up to the flower. It will open when you get close.')
  if (p.w <= -3.04 && Math.abs(p.z) >= 0.696)
    return walkTo(2, bud, 'gold ring', 'Stand on the ring to line up with the lotus.')
  if (p.w < -1.42)
    return turnAt(2, 'Turn to see the path again.', 'You are on the far side. Turn once to face the lotus.')
  if (Math.hypot(p.x - pad.x, p.z - pad.z) < 0.602)
    return turnAt(
      1,
      'Turn to reveal a bridge.',
      'Your feet stay on the star. Watch the water behind the gate as you turn.',
    )
  return walkTo(0, pad, 'glowing disc', 'The white hare is you. Walk to the star under the red gate.')
}
function fireCue(game) {
  const { p, axis, taken } = game
  const [left, right] = fire.pads
  const onRight = p.x >= 0.84
  const onBridge = Math.abs(p.x) < 0.84
  const near = onRight ? right : left
  const aligned = Math.abs(p.z - left.z) <= 0.83 - radius
  if (axis) {
    if (!taken && !onRight && !onBridge && Math.abs(p.z - left.z) >= 0.535 && Math.abs(p.w) < 0.52)
      return turnAt(0, 'Turn back to find the spark.', 'You are close. Turn, then walk onto the star.')
    if (onBridge || aligned) {
      if (!taken)
        return walkTo(0, left, 'golden spark', 'You can carry the spark home. Walk onto the star beneath it.')
      if (onRight && Math.hypot(p.x - right.x, p.w) <= 0.575)
        return turnAt(
          3,
          'Turn to see the fox again.',
          'The light stays with you. Turn on this new disc to see the fox again.',
        )
      return walkTo(
        2,
        right,
        'far disc',
        'The wooden bridge goes around the gap. Walk to the jade disc across the water.',
      )
    }
    if (Math.abs(p.w) > 0.575)
      return walkTo(
        taken ? 2 : 0,
        near,
        'gold ring',
        'Come back to the middle of this bank, then turn again.',
      )
    if (onRight && taken)
      return turnAt(
        3,
        'Turn to look for the lantern.',
        'You are on the right bank. Turn to see the fox and its lantern.',
      )
    return turnAt(
      taken ? 1 : 0,
      'Turn back to find the disc.',
      'This slice misses the bridge. Return to the star and turn there.',
    )
  }
  if (onBridge)
    return turnAt(2, 'Turn to see the far disc.', 'The disc is at the far end of the wooden path.')
  if (Math.abs(p.w) > 0.575) {
    if (!aligned)
      return walkTo(taken ? 2 : 0, near, 'gold ring', 'Stand on the ring to line up with the wooden bridge.')
    return turnAt(
      taken ? 2 : 0,
      'Turn to see both discs.',
      'This view cuts across the bridge. Turn again to see the discs.',
    )
  }
  if (!taken) {
    if (onRight && !aligned)
      return walkTo(0, right, 'jade disc', 'The spark is still on the other island. Start at the star.')
    if (onRight)
      return turnAt(
        0,
        'Turn to go back for the spark.',
        'The light is still on the other island. Walk back along the wooden path.',
      )
    return walkTo(
      0,
      left,
      'golden spark',
      'Walk into the warm light above the star. The spark will follow you.',
    )
  }
  if (onRight) return walkTo(4, light, 'fox’s lantern', 'Take your spark to the dark lantern beside the fox.')
  if (!aligned || Math.abs(p.x - left.x) > 0.68)
    return walkTo(1, left, 'jade disc', 'Go back to the star where you picked up the spark.')
  return turnAt(
    1,
    'Turn to find a way across.',
    'The spark travels with you when you change the garden. Try turning on the disc.',
  )
}

export class Lesson extends Motion {
  constructor(audio, id) {
    const layout = lessons[id]
    const obstacles = [
      ...layout.trees,
      ...layout.posts,
      ...layout.lamps.map(([x, z, w]) => ({ x, z, w, r: 0.158 })),
    ]
    super(audio, layout.spawn, layout.beds, groundHeight(layout.beds, layout.beds, [], obstacles))
    this.layout = layout
    this.fox = layout === fire
  }
  get cue() {
    return this.fox ? fireCue(this) : bloomCue(this)
  }
  get onDisc() {
    return this.layout.pads.some((q) => distance(q, this.p) < 0.65)
  }
  get goalReady() {
    return !this.fox || !!this.taken
  }
  hint(detail = false) {
    if (this.turn) return 'You stay on the same spot. Watch the path appear as the garden turns.'
    if (detail)
      return this.cue.turn
        ? 'Tap Turn in 4D once, or press and release Space.'
        : 'Select the marked spot in the garden. The hare will walk there.'
    return this.cue.hint
  }
  update(dt, dx, du, quick) {
    const { p, layout } = this
    if (this.taken) this.taken += dt
    this.moving = false
    if (this.turn) this.updateTurn(dt, dx, quick)
    else if (!this.won) {
      this.walkFrame(dt, dx, du)
      if (
        this.fox &&
        !this.taken &&
        Math.hypot(p.x - fire.pads[0].x, p.z - fire.pads[0].z) < 0.535 &&
        Math.abs(p.w) <= 0.59
      ) {
        this.taken = 0.001
        this.audio.acquire()
      }
      const target = layout.goal
      if (
        this.goalReady &&
        Math.abs(p.x - target.x) < 0.54 &&
        Math.abs(p.z - target.z) < (this.fox ? 0.621 : 0.696) &&
        Math.abs(p.w - target.w) < (this.fox ? 0.63 : 0.795)
      ) {
        this.won = 0.001
        this.doorway = { ...p }
        this.path = []
        this.point = null
        this.audio.finish()
      }
    }
    if (this.won) {
      this.won += dt
      const f = smooth(clamp(this.won / (quick ? 0.22 : 0.78)))
      const end = this.fox ? { x: 2.142, z: 0.581, w: 0 } : { x: 2.238, z: 0, w: -3.677 }
      for (const a of ['x', 'z', 'w']) p[a] = mix(this.doorway[a], end[a], f)
      if (this.won < 1) this.cut = section(p, this.axis * HALF_PI)
      this.moving = f < 1
      this.face = this.fox ? 0.248 : -0.176
    }
    this.y = damp(this.y, p.y + (this.onDisc ? 0.102 : 0.052), dt, 26)
  }
}
