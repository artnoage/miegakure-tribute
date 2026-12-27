import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  HALF_PI,
  section,
  span,
  start,
  gate,
  height,
  inside,
  takesLight,
  reachesGate,
  route,
  walk,
} from '../src/world.js'

test('the pivot stays fixed throughout the rotation and only the in-plane coordinate changes', () => {
  const p = { x: 1.82, y: 0.84, z: 1.7, w: -3.86 }
  for (let n = 0; n <= 200; n++) {
    const s = section(p, (HALF_PI * n) / 200)
    const u = s.depth(p.z, p.w)
    assert.ok(Math.abs(s.z0 + s.c * u - p.z) < 1e-10)
    assert.ok(Math.abs(s.w0 + s.s * u - p.w) < 1e-10)
    const [a, b] = span(s, 1.3, 1.9, -4.25, -3.1)
    assert.ok(a <= u && b >= u)
    for (const t of [a, b]) {
      const z = s.z0 + s.c * t,
        w = s.w0 + s.s * t
      assert.ok(Math.min(...[z - 1.3, z - 1.9, w + 4.25, w + 3.1].map(Math.abs)) < 1e-10)
    }
  }
})
test('same region in every frame still has an inaccessible interior at home', () => {
  assert.equal(route(start, 0, 0, 0).length, 0)
  assert.equal(route(start, 0, gate.x, gate.z).length, 0)
  const p = { ...start }
  walk(p, 0, 0, -1.55)
  walk(p, 0, 10, 0)
  assert.ok(p.x < -1.22 && !inside(p))
  walk(p, 1, 0, 8)
  assert.ok(p.w < 1.37)
})
test('the entire pilgrimage is walkable with no jumps, including the raised exit', () => {
  const p = { ...start }
  let axis = 1,
    lit = false
  for (const [x, u] of [
    [-3.68, -4],
    [0, -0.75],
    [0, 0],
    [0, 0.75],
    [0, 4],
    [1.55, -0.83],
    [4.54, 0],
  ]) {
    const path = route(p, axis, x, u)
    assert.ok(path.length > 0, JSON.stringify([p, x, u]))
    for (const step of path) {
      const frozen = axis ? p.z : p.w
      const dx = step.x - p.x,
        du = step.u - p[axis ? 'w' : 'z']
      const n = Math.ceil(Math.hypot(dx, du) / 0.04)
      for (let j = 0; j < n; j++) {
        walk(p, axis, dx / n, du / n)
        if (takesLight(p)) lit = true
      }
      assert.equal(axis ? p.z : p.w, frozen)
      assert.ok(height(p.x, p.z, p.w) !== null)
    }
    assert.ok(Math.hypot(p.x - x, p[axis ? 'w' : 'z'] - u) < 0.16, JSON.stringify([p, x, u]))
    axis = 1 - axis
  }
  assert.ok(lit && reachesGate(p))
  assert.equal(p.y, gate.y)
})

import { Model, Triangles } from '../src/geometry.js'
import { project, oval } from '../src/slice.js'
test('4D clipping matches analytic support, including the two perpendicular views', () => {
  const shape = new Model(-1.5, 1.25)
  shape.box(2, 0.2, 3, 1, 0.4, 4, 0xffffff)
  const out = new Triangles()
  for (const z of [-2, 1.1, 3.8, 5.5])
    for (const w of [-3, -1, 2])
      for (let i = 0; i <= 72; i++) {
        const s = section({ z, w }, (i * HALF_PI) / 72)
        const range = span(s, 1, 5, -2.75, -0.25)
        project(shape.parts, s, out)
        assert.equal(!!out.end, !!range)
        if (!range) continue
        const us = Array.from(out.pos.slice(0, out.end)).filter((_, j) => j % 3 === 2)
        assert.ok(Math.abs(Math.min(...us) - range[0]) < 1e-5 && Math.abs(Math.max(...us) - range[1]) < 1e-5)
        assert.equal(out.end, 12 * 9)
      }
})
test('round accents follow the oblique cut', () => {
  for (let i = 0; i <= 90; i++) {
    const s = section({ z: 1.75, w: 3.3 }, (i * HALF_PI) / 90)
    const { u, depth } = oval(s, 2, 3, 0.8, 1.2)
    for (const t of [u - depth, u + depth]) {
      assert.ok(Math.abs(((s.z0 + s.c * t - 2) / 0.8) ** 2 + ((s.w0 + s.s * t - 3) / 1.2) ** 2 - 1) < 1e-9)
    }
  }
})

import { Play } from '../src/play.js'
const silent = new Proxy({}, { get: () => () => {} })
test('turn, peek, undo and reset leave the original state recoverable', () => {
  const game = new Play(silent)
  game.rotate(true)
  game.update(1, 0, 1)
  assert.equal(game.amount, 0.5)
  game.update(0.1, 1, 0)
  assert.ok(game.amount > 0.5 && game.amount < 1)
  assert.deepEqual(game.p, start)
  game.held = false
  game.update(1, 0, 0)
  game.update(0.04, 0, -1)
  assert.ok(game.p.w < 0)
  game.undo()
  assert.deepEqual(game.p, start)
  assert.equal(game.amount, 0)
  assert.equal(game.turns, 0)
  game.update(0.04, -1, 1)
  game.reset()
  assert.deepEqual(JSON.parse(JSON.stringify(game)), JSON.parse(JSON.stringify(new Play(silent))))
})
test('real-time walking, pickup and final turn work at multiple frame rates', () => {
  for (const frames of [20, 30, 60, 144]) {
    const game = new Play(silent)
    const advance = () => {
      for (let i = 0; i < frames * 4; i++) game.update(1 / frames, 0, 0)
    }
    for (const [x, u] of [
      [-3.68, -4],
      [0, -0.75],
      [0, 0],
      [0, 0.75],
      [0, 4],
      [1.55, -0.83],
      [4.54, 0],
    ]) {
      game.rotate()
      advance()
      assert.equal(game.go(x, u), true)
      advance()
    }
    assert.ok(game.won && game.taken && !game.turn)
    assert.equal(game.turns, 7)
    assert.equal(game.axis, 0)
  }
})

test('the broken stair is one solid flight farther along W', () => {
  const edge = { x: 1.55, z: -0.83, w: 4, y: 0.12 }
  assert.deepEqual(route(edge, false, 4.54, -0.83), [])
  const path = route(edge, true, 4.54, 4)
  assert.ok(path.some((p) => p.u >= 4.29))
  const outer = { ...edge, w: 4.7 }
  assert.ok(route(outer, false, 4.54, -0.83).length)
})

test('a visible crossing at the edge of a slice never has an invisible barrier', () => {
  const edge = { x: 1.55, z: -0.83, y: 0.12 }
  for (const w of [4.28, 4.29, 4.3, 4.4, 4.45, 4.5, 5.095]) {
    const p = { ...edge, w }
    walk(p, 0, 3, 0)
    assert.equal(p.x > 4, w >= 4.29)
  }
  for (const z of [-1.32, -1.309, -1.28, -0.75, -0.21, -0.191, -0.18, 0.1]) {
    const p = { x: 0, z, y: 0, w: -4 }
    walk(p, 1, 0, 4)
    assert.equal(inside(p), z >= -1.31 && z <= -0.19)
  }
})

test('the gate needs the sun, and the whole route is reversible after missing it', () => {
  const game = new Play(silent)
  function visit(axis, x, u) {
    if (game.axis !== axis) {
      game.rotate()
      game.update(1.1, 0, 0)
    }
    assert.ok(game.go(x, u))
    for (let i = 0; i < 240; i++) game.update(1 / 50, 0, 0)
    assert.equal(game.path.length, 0)
    if (!game.won) {
      assert.ok(Math.abs(game.p.x - x) < 1e-5)
      assert.ok(Math.abs(game.p[axis ? 'w' : 'z'] - u) < 1e-5)
    }
  }
  for (const stop of [
    [1, -3.68, -4],
    [0, 0, -0.75],
    [1, 0, 0],
    [0, 0.8, -0.75],
    [0, 0.8, 0.75],
    [0, 0, 0.75],
    [1, 0, 4],
    [0, 1.52, -0.83],
    [1, 4.54, 0],
  ]) {
    visit(...stop)
  }
  assert.equal(game.taken, 0)
  assert.ok(reachesGate(game.p))
  assert.equal(game.won, 0)
  assert.match(game.hint(), /sun/)
  for (const stop of [
    [1, 1.52, 4],
    [0, 0, 0.75],
    [1, 0, 0],
    [0, 0, 0],
  ])
    visit(...stop)
  assert.ok(game.taken)
  game.undo()
  assert.equal(game.taken, 0)
  assert.equal(game.axis, 1)
  visit(0, 0, 0)
  assert.ok(game.taken)
  // Approach through the complete stair on the outer side in W.
  for (const stop of [
    [0, 0, 0.75],
    [1, 0, 4.8],
    [0, 4.54, -0.83],
    [1, 4.54, 0],
  ])
    visit(...stop)
  assert.ok(game.won)
})

test('in a transverse cut the planks are separate and turning restores the route', () => {
  const p = { x: 0, z: -0.75, w: -1.37 - (1.36 * 3) / 7, y: 0 }
  assert.equal(height(p.x, p.z, p.w), 0)
  assert.deepEqual(route(p, 0, -3.68, 1.55), [])
  assert.deepEqual(route(p, 1, 0, -4), [{ x: 0, u: -4 }])
  assert.deepEqual(route(p, 1, 0, 0), [{ x: 0, u: 0 }])
})
