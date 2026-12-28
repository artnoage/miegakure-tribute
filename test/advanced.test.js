import test from 'node:test'
import assert from 'node:assert/strict'
import { MillPlay, kites, millGoal } from '../src/advanced.js'
import { allLit, LoomPlay, stars, threads, weavePlan, foot } from '../src/loom.js'
import { route, section } from '../src/world.js'

const silent = new Proxy({}, { get: () => () => {} })
function settle(g, fps = 60, quick = false, check = () => {}) {
  let frames = 0
  do {
    assert.ok(++frames < fps * 7, 'action timed out')
    g.update(1 / fps, 0, 0, quick)
    check(g)
  } while (g.busy || g.path.length)
}
function shift(g, v, ...args) {
  g.steer(v)
  settle(g, ...args)
}
function walk(g, x, u, ...args) {
  assert.ok(g.go(x, u), 'unreachable point ' + [x, u] + ' from ' + JSON.stringify(g.p))
  settle(g, ...args)
}
function supported(g) {
  assert.equal(g.height(g.p.x, g.p.z, g.p.w), 0)
}

// Generate a navigation graph from section geometry at the three marked
// depths. A step is either a valid click in one slice or a continuous
// translation at the current location. Search this graph in both orders.
function solveMill(first) {
  const g = new MillPlay(silent)
  const nodes = [g.spawn, millGoal, ...kites, ...kites.flatMap(({ x }) => [-2, 2].map((z) => ({ x, z })))]
  const queue = [{ id: 0, w: 0, bits: 0, steps: [] }],
    seen = new Set(),
    paths = new Map()
  for (const { id, w, bits, steps } of queue) {
    if (id === 1 && bits === 3 && w === 0) return steps
    const key = [id, w, bits].join()
    if (seen.has(key)) continue
    seen.add(key)
    const p = { ...nodes[id], w, y: 0 }
    g.p = p
    const [min, max] = g.limits()
    for (const to of [-3, 0, 3])
      if (to !== w && to >= min && to <= max) queue.push({ id, w: to, bits, steps: [...steps, to] })
    for (const [j, { x, z, bit }] of nodes.entries()) {
      if (id === j || (bit && ((!bits && bit !== first) || w !== 0)) || g.height(x, z, w) === null) continue
      const k = [id, w, j].join()
      if (!paths.has(k)) paths.set(k, route(p, 0, x, z, g.height).length > 0)
      if (paths.get(k)) queue.push({ id: j, w, bits: bits | bit, steps: [...steps, [x, z]] })
    }
  }
  return null
}
test('Both kite orders have solutions found by search and replayed against the real walking controller', () => {
  for (const first of [1, 2]) {
    const steps = solveMill(first)
    assert.ok(steps)
    for (const [fps, quick] of [
      [17, false],
      [60, true],
      [144, false],
    ]) {
      const g = new MillPlay(silent)
      let found
      for (const s of steps) {
        if (typeof s === 'number') shift(g, s, fps, quick, supported)
        else walk(g, ...s, fps, quick, supported)
        if (g.bits) found ??= g.bits
      }
      assert.equal(found, first)
      assert.equal(g.bits, 3)
      assert.ok(g.won)
      g.reset()
      assert.equal(g.bits, 0)
      assert.equal(g.history.length, 0)
    }
  }
})
test('An off-center slide preserves both visible coordinates. A bridge limits the full foot even on fast drags', () => {
  const g = new MillPlay(silent)
  assert.ok(!g.go(0, -2))
  assert.ok(!g.go(-4.56, 2))
  shift(g, -2.62)
  assert.equal(g.p.w, -2.62)
  assert.equal(g.p.z, g.spawn.z)
  walk(g, -2.44, 2)
  shift(g, 3, 16, true, supported)
  assert.ok(g.p.w < -2 && g.p.w > -2.2)
  assert.ok(!g.go(0, -2))
  g.undo()
  assert.equal(g.p.w, -2.62)
  walk(g, -4.56, 2)
  shift(g, 0.32)
  walk(g, -4.56, 0)
  assert.equal(g.bits, 1)
  g.undo()
  assert.equal(g.bits, 0)
  walk(g, -4.56, 0)
  shift(g, -3, 17, false, supported)
  assert.ok(Math.abs(g.p.w + 0.655) < 1e-6)
  assert.ok(!g.go(0, 0))
})
test('A quarter turn swaps the translation axis. Jumping straight across the empty middle remains impossible', () => {
  const g = new MillPlay(silent)
  g.rotate()
  settle(g)
  shift(g, -4, 20, true, supported)
  assert.ok(g.p.z > 1 && g.p.z < 1.2)
  assert.equal(g.p.w, 0)
  shift(g, 2)
  walk(g, 0, 2.77)
  walk(g, 4.56, 2.77)
  walk(g, 4.56, 0)
  shift(g, -2, 20, true, supported)
  assert.equal(g.bits, 2)
  g.undo()
  assert.equal(g.bits, 0)
  assert.ok(Math.abs(g.p.z - 2) < 1e-6)
})
test('All sampled ground intervals remain supported throughout the slide, including around the mill and trees', () => {
  const g = new MillPlay(silent)
  for (const axis of [0, 1]) {
    g.axis = axis
    for (let x = -5.8; x < 5.8; x += 0.29)
      for (let z = -4; z < 4; z += 0.29)
        for (let w = -3; w < 3.01; w += 0.5) {
          if (g.height(x, z, w) === null) continue
          g.p = { x, z, w, y: 0 }
          const [a, b] = g.limits()
          assert.ok(a <= g.value + 1e-6 && b >= g.value - 1e-6)
          const valid = (t) => g.height(x, axis ? t : z, axis ? w : t) !== null
          assert.ok(valid(a) && valid(b))
          for (let t = a; t < b; t += 0.077) assert.ok(valid(t))
        }
  }
})
function cross(g, { e, next }, fps = 60, quick = false) {
  const p = { ...g.p }
  shift(g, e.angle, fps, quick)
  assert.deepEqual(p, g.p)
  assert.equal(g.link, e)
  const target = g.discs[next],
    before = g.bits,
    offset = g.cut.offset
  walk(g, target.x, target.u, fps, quick, () => {
    assert.ok(Math.abs(g.p.w * g.cut.c - g.p.z * g.cut.s - offset) < 1e-7)
    assert.equal(g.floor(g.p.x, g.depth), 0)
  })
  assert.equal(g.bits, before ^ e.bit)
  assert.equal(g.at, next)
}
// Enumerate legal progress using only undirected crossings, independently
// of the game's hint search. Verify recovery from every reachable state.
test('The Star Loom has a seven-crossing solution and every reachable state can be completed', () => {
  const pending = [{ at: 0, bits: 0, n: 0 }],
    seen = new Set()
  let shortest = Infinity
  for (const { at, bits, n } of pending) {
    const key = [at, bits].join()
    if (seen.has(key)) continue
    seen.add(key)
    const plan = weavePlan(at, bits)
    assert.ok(plan)
    const g = new LoomPlay(silent)
    g.bits = bits
    g.at = at
    const { x, z, w } = stars[at]
    g.p = { x, z, w, y: 0 }
    g.setSlice(0)
    for (const step of plan) cross(g, step, 25, true)
    assert.equal(g.bits, allLit)
    assert.equal(g.at, 0)
    if (bits === allLit) {
      shortest = Math.min(shortest, n)
      continue
    }
    assert.ok(g.won)
    for (const { a, b, bit } of threads)
      if (a === at || b === at) pending.push({ at: a === at ? b : a, bits: bits ^ bit, n: n + 1 })
  }
  assert.equal(shortest, 7)
  assert.equal(seen.size, 40)
})
test('Oblique controls preserve the pivot. Walking changes Z and W by the correct signed components', () => {
  const g = new LoomPlay(silent)
  for (const angle of [-90, -63.7, -23, 18.5, 42, 90]) {
    const p = { ...g.p }
    shift(g, angle)
    assert.deepEqual(g.p, p)
    assert.equal(g.value, angle)
    g.update(0.055, 0, 1, false)
    const cut = section(p, (angle * Math.PI) / 180)
    assert.ok(Math.abs(g.p.z - p.z - 0.055 * 3.06 * cut.c) < 1e-8)
    assert.ok(Math.abs(g.p.w - p.w - 0.055 * 3.06 * cut.s) < 1e-8)
    g.undo()
    assert.deepEqual(g.p, p)
  }
  shift(g, 90)
  assert.equal(g.link, null)
  assert.ok(!g.go(stars[1].x, 0))
})
test('All seven threads support off-center approaches from either end. A single crossing cannot count twice', () => {
  for (const e of threads)
    for (const at of [e.a, e.b])
      for (const offset of [-foot + 0.015, 0, foot - 0.015]) {
        const g = new LoomPlay(silent)
        const { x, z, w } = stars[at],
          a = (e.angle * Math.PI) / 180
        g.p = { x, z: z - Math.sin(a) * offset, w: w + Math.cos(a) * offset, y: 0 }
        g.at = at
        g.setSlice(0)
        const next = at === e.a ? e.b : e.a
        cross(g, { e, next }, 18, false)
        for (let i = 0; i < 30; i++) g.update(1 / 60, 0, 0, false)
        assert.equal(g.bits, e.bit)
        cross(g, { e, next: at }, 90, true)
        assert.equal(g.bits, 0)
        g.undo()
        assert.equal(g.at, next)
        assert.equal(g.bits, e.bit)
      }
})
test('Midway across a beam a turn is held back until the hare reaches land. Undo restores a valid crossing', () => {
  const g = new LoomPlay(silent)
  walk(g, 0, 0)
  assert.equal(g.ashore, false)
  shift(g, 60)
  assert.equal(g.angle, 0)
  assert.equal(g.bits, 0)
  walk(g, stars[1].x, stars[1].z)
  assert.equal(g.bits, 1)
  g.undo()
  assert.equal(g.bits, 0)
  assert.equal(g.ashore, false)
  g.undo()
  assert.equal(g.ashore, true)
  const plan = weavePlan(g.at, g.bits)
  for (const s of plan) cross(g, s, 30, false)
  for (let i = 0; i < 150; i++) g.update(1 / 30, 0, 0, false)
  assert.ok(g.won > 4)
  assert.equal(g.angle, 0)
  assert.deepEqual(g.spawn, g.p)
  g.reset()
  assert.equal(g.history.length, 0)
  assert.equal(g.won, 0)
})

test('The slider covers the whole bank and every plank, even after changing which direction is hidden', () => {
  const g = new MillPlay(silent)
  for (const s of [-1, 1]) {
    for (const z of [-2.04, 2.04]) {
      const w = s * Math.sign(z) * 3
      assert.equal(g.height(2.55 * s, z, w), 0)
      assert.equal(g.height(2.55 * s, z, w * 1.001), null)
    }
  }
  g.rotate()
  settle(g)
  walk(g, 0, 2.87)
  walk(g, 2.55, 2.87)
  for (let i = 0; i < 30; i++) g.update(1 / 30, 0, 1, false)
  assert.ok(g.p.w <= 3 && g.p.w > 2.95)
  g.rotate()
  settle(g)
  assert.ok(g.value <= 3)
  const [a, b] = g.limits()
  assert.ok(a <= g.value && b >= g.value)
  walk(g, 4.56, 2)
  shift(g, -3)
  assert.equal(g.value, -3)
})
test('Steering continuously is one undo action across multiple frames', () => {
  for (const g of [new LoomPlay(silent), new MillPlay(silent)]) {
    for (let i = 1; i <= 27; i++) {
      g.steer(i * (g instanceof LoomPlay ? 1.612 : 0.098), true)
      settle(g)
    }
    g.release()
    assert.equal(g.history.length, 1)
    assert.ok(g.value > 2.5)
    g.undo()
    assert.equal(g.value, 0)
    assert.deepEqual(g.p, g.spawn)
  }
})
test('The Loom accepts a hand-aimed oblique crossing and recovers after leaving the center of the star', () => {
  const g = new LoomPlay(silent)
  shift(g, 57.4)
  const rose = g.discs[2]
  assert.ok(g.link)
  assert.equal(g.angle, 57.4)
  walk(g, rose.x + 0.352, rose.u + 0.511)
  assert.equal(g.at, 2)
  assert.ok(Math.hypot(g.p.z - stars[2].z, g.p.w - stars[2].w) > 0.5)
  const plan = weavePlan(g.at, g.bits)
  for (const step of plan) cross(g, step)
  assert.ok(g.won)
})

// Sample the surface of each 3D walkable ball with a spiral. A projected
// shore can be extremely thin, even when the island itself looks large.
test('Walking from the rim to a thread never clips the water at the junction', () => {
  const n = 101
  for (const e of threads)
    for (const at of [e.a, e.b])
      for (let i = 0; i < n; i++) {
        const { x, z, w } = stars[at],
          phi = Math.acos(1 - (2 * i + 1) / n),
          b = i * 2.39996323
        const r = foot * 0.9999,
          d = r * Math.sin(phi)
        for (const fps of [20, 30, 60, 144]) {
          const g = new LoomPlay(silent)
          g.p = { x: x + Math.cos(phi) * r, z: z + Math.sin(b) * d, w: w + Math.cos(b) * d, y: 0 }
          g.at = at
          g.setSlice(e.angle)
          assert.ok(g.ashore)
          assert.equal(g.link, e)
          const next = e.a === at ? e.b : e.a
          const other = g.discs[next]
          walk(g, other.x, other.u, fps)
          assert.equal(g.at, next)
          assert.equal(g.bits, e.bit)
        }
      }
})
test('An early tap during a season change walks in the chosen season, including after a fast reversal', () => {
  const g = new MillPlay(silent)
  g.steer(-3)
  g.update(1 / 60, 0, 0, false)
  assert.ok(g.go(-4.56, 2))
  g.steer(3)
  assert.equal(g.afterSlide, null)
  assert.ok(g.go(4.56, 2))
  settle(g, 30, false, supported)
  assert.equal(g.p.w, 3)
  assert.ok(Math.abs(g.p.x - 4.56) < 0.001)
  g.undo()
  assert.equal(g.p.w, 3)
  assert.equal(g.p.x, 0)
  g.undo()
  assert.deepEqual(g.p, g.spawn)
  shift(g, -3)
  g.steer(3)
  assert.ok(g.go(-4.56, 2))
  settle(g, 30, true, supported)
  assert.equal(g.p.x, 0)
  assert.match(g.message, /bridge/)
})
