import * as T from 'three'
import { Model, group, TAU, tint, between } from './geometry.js'
import { accents } from './architecture.js'
import { lantern } from './belfry.js'
import { glow } from './light.js'
import { mix } from './world.js'
const { ink, lacquer, red, brass, gold, jade, ivory } = accents
const sides = [-1, 1]
const silk = 0xfff0cc,
  scarlet = 0xe93819,
  saffron = 0xff9b19

// The ribs of each folding fan radiate from a joint on the red spindle.
// Alternate mountain and valley folds give the paper a moving highlight.
function sails(parent, { paint, lit }) {
  const rotor = group(parent, 0, 2.52, 1.05)
  const m = new Model(),
    trim = new Model()
  for (let i = 0; i < 5; i++) {
    const a = (TAU * i) / 5
    function point(x, y, z) {
      return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z]
    }
    function fan(r, j, h = 0) {
      const theta = (j / 10 - 0.45) * 0.896
      return point(
        r * Math.sin(theta),
        0.44 + r * Math.cos(theta),
        r * ((j % 2 ? 0.023 : -0.023) + 0.13 * Math.sin(theta)) + h,
      )
    }
    m.rod(point(0, 0.1, 0), point(0, 1.84, 0), 0.063, 0.039, lacquer, 8)
    for (let k = 0; k < 11; k++) {
      m.rod(point(0, 0.422, 0), fan(1.46, k), 0.014, k % 2 ? 0.009 : 0.017, brass, 5)
      if (!k) continue
      for (const [a0, b, col] of [
        [0.38, 0.472, lacquer],
        [0.472, 0.515, gold],
        [0.515, 0.64, scarlet],
        [0.64, 1.15, silk],
        [1.15, 1.21, saffron],
        [1.21, 1.38, scarlet],
        [1.38, 1.413, gold],
        [1.413, 1.48, lacquer],
      ]) {
        m.face([fan(a0, k - 1), fan(a0, k), fan(b, k), fan(b, k - 1)], tint(col, k % 2 ? 0.82 : 1.04))
      }
      if (k === 5) {
        const mid = fan(0.913, 5, 0.052)
        trim.rod(mid, fan(0.913, 5, 0.067), 0.164, 0.164, scarlet, 16)
        trim.rod(fan(0.913, 5, 0.068), fan(0.913, 5, 0.075), 0.091, 0.091, gold, 12)
      }
    }
    for (const k of [0, 10]) m.rod(point(0, 0.45, 0), fan(1.52, k), 0.02, 0.022, 0x762227, 6)
    m.rod(point(0, 0.44, 0.03), point(0, 0.44, 0.083), 0.062, 0.062, gold, 10)
    m.ball(...point(0, 0.47, 0.083), 0.045, 0.045, 0.045, saffron)
  }
  for (const [a, b, r, col] of [
    [-0.168, 0.091, 0.336, lacquer],
    [0.091, 0.15, 0.273, brass],
    [0.15, 0.188, 0.213, ink],
    [0.188, 0.23, 0.144, gold],
  ]) {
    m.rod([0, 0, a], [0, 0, b], r, r, col, 16)
  }
  for (let i = 0; i < 8; i++) {
    const a = (TAU * i) / 8
    trim.ball(Math.cos(a) * 0.247, Math.sin(a) * 0.247, 0.15, 0.026, 0.026, 0.026, ivory, 6, 4)
  }
  trim.ball(0, 0, 0.24, 0.122, 0.122, 0.078, saffron)
  m.mesh(rotor, paint)
  trim.mesh(rotor, lit, false)
  glow(rotor, 0xff9318, 0.86, 0.51).position.z = 0.3
  return rotor
}
export function windmill(parent, screen) {
  const m = new Model(),
    light = new Model()
  // An octagonal stilt house with two skirts of scalloped blue tile.
  const slice = (y, h, a, b, c) => m.disc(0, y, 0, a, a, h, c, 8, c, Math.PI / 8, 0, undefined, b / a)
  slice(0.074, 0.17, 0.89, 0.86, 0x454451)
  slice(0.21, 0.105, 0.812, 0.84, 0xb36a37)
  slice(0.83, 1.2, 0.72, 0.58, 0xffdd9b)
  slice(2.07, 1.39, 0.566, 0.492, 0xffdd9b)
  for (const [y, r, col] of [
    [0.285, 0.801, lacquer],
    [0.355, 0.772, brass],
    [1.18, 0.764, red],
    [1.292, 0.902, lacquer],
    [1.372, 0.93, brass],
    [1.63, 0.676, red],
    [2.65, 0.607, lacquer],
  ]) {
    slice(y, 0.082, r, r, col)
  }
  for (let i = 0; i < 8; i++) {
    const a = (TAU * (i + 0.5)) / 8
    const p = (r, y) => [Math.cos(a) * r, y, Math.sin(a) * r]
    m.rod(p(0.72, 0.231), p(0.524, 2.84), 0.067, 0.044, red)
    m.rod(p(0.7, 0.718), p(0.93, 1.261), 0.049, 0.049, lacquer)
    for (const j of [0, 1]) {
      const r = j ? 0.574 : 0.712,
        y = j ? 2.16 : 0.76,
        angle = (TAU * i) / 8
      const pt = (x, h, d = 0) => [
        (r + d) * Math.sin(angle) + x * Math.cos(angle),
        y + h,
        (r + d) * Math.cos(angle) - x * Math.sin(angle),
      ]
      m.face([pt(-0.167, -0.284), pt(0.167, -0.284), pt(0.167, 0.284), pt(-0.167, 0.284)], ink)
      light.face(
        [pt(-0.146, -0.24, 0.006), pt(0.146, -0.24, 0.006), pt(0.146, 0.24, 0.006), pt(-0.146, 0.24, 0.006)],
        0xffdd72,
      )
      for (const x of [-0.157, 0, 0.157])
        m.rod(pt(x, -0.275, 0.017), pt(x, 0.275, 0.017), 0.019, 0.019, lacquer, 5)
      for (const h of [-0.25, 0.04, 0.25])
        m.rod(pt(-0.17, h, 0.019), pt(0.17, h, 0.019), 0.019, 0.019, ink, 5)
    }
  }
  for (const [y, r, top, h] of [
    [1.38, 1.126, 0.589, 0.36],
    [2.75, 0.932, 0.097, 0.695],
  ]) {
    slice(y - 0.052, 0.094, r * 0.966, r, lacquer)
    slice(y, 0.051, r, r, brass)
    const p = (i, t) => {
      const a = (i / 64) * TAU
      const lift = 0.119 * Math.pow(Math.sin(a * 4), 8) * (1 - t)
      const w = mix(r, top, t) * (1 - 0.078 * Math.sin(t * Math.PI))
      return [w * Math.cos(a), y + 0.034 + h * t * t + lift, w * Math.sin(a)]
    }
    for (let i = 0; i < 64; i++) {
      for (let j = 0; j < 4; j++) {
        const a = j / 4,
          b = (j + 1) / 4
        m.face([p(i, a), p(i + 1, a), p(i + 1, b), p(i, b)], tint(0x1e5260, 0.74 + 0.1 * (i % 4)))
        if (i % 2 === 0) m.rod(p(i, a), p(i, b), 0.023, 0.024, i % 8 === 4 ? jade : 0x326875, 6)
      }
      m.rod(p(i, 0), p(i + 1, 0), 0.038, 0.036, ink, 6)
    }
  }
  m.rod([0, 3.32, 0], [0, 3.924, 0], 0.068, 0.011, brass)
  for (const [y, r] of [
    [3.48, 0.14],
    [3.67, 0.092],
    [3.819, 0.056],
  ])
    m.ball(0, y, 0, r, r, r, gold)
  m.rod([0, 2.52, 0], [0, 2.52, 1.05], 0.172, 0.152, ink, 12)
  m.mesh(parent, screen.paint)
  light.mesh(parent, screen.lit, false)
  for (const s of sides) {
    const g = group(parent, 0.936 * s, 1.04, 0.42)
    g.scale.setScalar(0.81)
    lantern(g, screen.paint, screen.lit)
  }
  const rotor = sails(parent, screen)
  let prev = 0
  rotor.rotation.z = 0.14
  return (time, bits, won) => {
    const speed = won ? 1.84 : bits === 3 ? 1.22 : bits ? 0.67 : 0.21
    rotor.rotation.z += Math.min(0.07, time - prev) * speed
    prev = time
  }
}

// A strip of silk anchored at one end. Write its two edges at each point
// of the travelling wave so the tail can ripple independently of the kite.
function streamer(parent, x, y, z, length, width, color, phase) {
  const geometry = new T.BufferGeometry(),
    verts = new Float32Array(2 * 17 * 3),
    indices = []
  for (let i = 0; i < 32; i += 2) indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
  geometry.setIndex(indices)
  const attr = new T.BufferAttribute(verts, 3)
  geometry.setAttribute('position', attr)
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ side: T.DoubleSide, color }))
  mesh.frustumCulled = false
  parent.add(mesh)
  return (time) => {
    for (let i = 0; i < 17; i++) {
      const t = i / 16,
        s = time * 3.12 - t * 9 + phase
      const dx = x + t * (0.21 + 0.171 * Math.sin(s)),
        dy = y - length * t + 0.053 * t * Math.cos(s)
      const dz = z + t * (0.32 - 0.103 * Math.cos(s + 0.43))
      const w = width * (1 - 0.45 * t)
      attr.setXYZ(2 * i, dx - w, dy, dz - 0.023 * Math.sin(s))
      attr.setXYZ(2 * i + 1, dx + w, dy, dz + 0.023 * Math.sin(s))
    }
    attr.needsUpdate = true
  }
}

function crane(m, g) {
  const head = [-0.34, 0.377, 0.13],
    tail = [0.61, 0.251, -0.12],
    chest = [-0.169, -0.035, 0.13],
    rump = [0.208, -0.09, 0.135]
  // Folded paper wings, red flight feathers, narrow neck and black bill.
  for (const s of sides) {
    const elbow = [s * 0.39, 0.242, 0.062],
      tip = [s * 0.906, 0.543, -0.079],
      corner = [s * 0.52, -0.071, 0.029]
    const shoulder = [0, 0.043, 0.194],
      fold = [s * 0.68, 0.184, 0.073]
    m.face([shoulder, elbow, tip], scarlet)
    m.face([shoulder, tip, fold], silk)
    m.face([shoulder, fold, corner], s > 0 ? 0xffbe55 : 0xffe5a0)
    m.face([shoulder, corner, [s * 0.127, -0.202, 0.09]], scarlet)
    g.rail([shoulder, tip, fold, corner], 0.013, gold, 5)
    for (let j = 0; j < 4; j++) {
      const a = between(fold, tip, 0.24 * j)
      m.face(
        [a, between(shoulder, a, 0.68), [a[0] + s * 0.134, a[1] + 0.052, a[2]]],
        j % 2 ? 0x271e36 : scarlet,
      )
    }
  }
  m.face([tail, rump, [0.012, 0.063, 0.17]], silk)
  m.face([head, chest, [-0.061, -0.028, 0.24]], silk)
  m.face([head, [-0.287, 0.367, 0.18], chest], ivory)
  m.face([chest, rump, [0.037, 0.14, 0.21]], ivory)
  m.face([chest, rump, [0, -0.24, 0.198]], 0xe53619)
  m.ball(...head, 0.109, 0.081, 0.088, silk, 8, 6)
  m.ball(-0.337, 0.425, 0.135, 0.088, 0.054, 0.072, scarlet, 9, 5)
  m.rod([-0.402, 0.367, 0.167], [-0.627, 0.292, 0.191], 0.04, 0.001, ink, 6)
  m.ball(-0.381, 0.377, 0.206, 0.023, 0.023, 0.023, ink)
}
function carp(m, g) {
  const teal = 0x058c99,
    deep = 0x153961
  const p = (t, a) => [
    t,
    0.12 * Math.sin(2 * t) + (1 - 0.61 * Math.abs(t + 0.235)) * 0.33 * Math.cos(a),
    0.24 * Math.sin(a) * (1 - 0.61 * Math.abs(t + 0.235)),
  ]
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8,
      b = ((i + 1) * TAU) / 8
    for (let k = 0; k < 8; k++) {
      const lo = k * 0.133 - 0.621,
        hi = lo + 0.133
      const v = [p(lo, a), p(lo, b), p(hi, b), p(hi, a)]
      const dark = i > 2 && i < 6
      m.face(v, k === 0 ? scarlet : k === 1 ? silk : dark ? 0x4ab3ae : teal)
      if (k >= 4) {
        const mid = between(v[2], v[3], 0.5)
        mid[2] *= 1.09
        g.face([v[0], mid, v[1]], (k + i) % 2 ? ivory : 0x17507a)
      }
    }
  }
  g.rod([-0.637, -0.115, 0], [-0.622, -0.115, 0], 0.231, 0.231, gold, 12)
  for (const side of sides) {
    const fin = [0.905, 0.53 * side + 0.147, 0.012]
    m.face([[0.319, 0.008, 0.063], [0.324, 0.23, 0.057], fin], teal)
    m.face([[0.417, 0.12, 0.04], fin, [0.756, 0.122, 0.012]], deep)
    g.rail([[0.415, 0.12, 0.045], fin, [0.756, 0.122, 0.026]], 0.017, gold, 5)
    for (const [z, r, c] of [
      [0.236, 0.134, silk],
      [0.247, 0.088, ink],
      [0.268, 0.038, ivory],
    ])
      m.ball(-0.336, 0.011, z * side, r, r, 0.021, c, 12, 5)
    m.face(
      [
        [-0.1, -0.114, 0.21 * side],
        [0.234, -0.426, 0.33 * side],
        [0.091, 0.04, 0.245 * side],
      ],
      scarlet,
    )
  }
  m.face(
    [
      [-0.238, 0.177, 0],
      [0.212, 0.468, 0.025],
      [0.194, 0.215, 0],
    ],
    saffron,
  )
}
export function paperKite(parent, screen, side) {
  const m = new Model(),
    trim = new Model()
  if (side < 0) crane(m, trim)
  else carp(m, trim)
  m.mesh(parent, screen.paint)
  trim.mesh(parent, screen.lit, false)
  const ribbons = sides.map((s) =>
    streamer(
      parent,
      0.117 * s,
      -0.147,
      0.082,
      s < 0 ? 0.93 : 0.77,
      0.038,
      s > 0 ? saffron : side < 0 ? scarlet : 0x26dfdb,
      2 * s,
    ),
  )
  const halo = glow(parent, side < 0 ? 0xff8a35 : 0x67ffff, 1.87, 0.36)
  halo.position.z = -0.137
  return (time) => {
    for (const move of ribbons) move(time)
    parent.rotation.set(
      -0.35 + 0.091 * Math.sin(2.7 * time),
      -0.281 + 0.108 * Math.sin(time * 1.6),
      side * 0.167 + 0.116 * Math.cos(time * 2.7),
    )
  }
}
