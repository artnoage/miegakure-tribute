import { Model, TAU, random, tint, blend, between } from './geometry.js'
import { grounds, gate, mix, stair } from './world.js'

const brass = 0xd88a36,
  gold = 0xffd26a,
  bronze = 0x87512a,
  lacquer = 0xa8341c,
  red = 0xe15227
const ink = 0x233541,
  jade = 0x317575,
  tile = 0x244b59,
  stone = 0x717a71,
  ivory = 0xffe6b1
const groundColors = { green: 0x9ca942, blue: 0x468d91, rose: 0xb89c54 }
export const accents = { brass, gold, bronze, lacquer, red, ink, jade, tile, stone, ivory }

export function land(beds = grounds) {
  const m = new Model(),
    rand = random(8647)
  const block = (b, y, h, col, top = col, ext = 0, bev = 0) => {
    m.width((b.w1 + b.w2) / 2, (b.w2 - b.w1) / 2 + ext)
    m.box(
      (b.x1 + b.x2) / 2,
      y,
      (b.z1 + b.z2) / 2,
      b.x2 - b.x1 + ext * 2,
      h,
      b.z2 - b.z1 + ext * 2,
      col,
      bev,
      top,
    )
  }
  for (const b of beds) {
    const { x1, x2, z1, z2, w1, w2, y, style } = b,
      xc = (x1 + x2) / 2,
      zc = (z1 + z2) / 2,
      wc = (w1 + w2) / 2
    if (style === 'link') {
      // Cross planks are separate physical sections of the causeway.
      const id = Number(b.id.slice(4))
      // The continuous deck is visible even on an exact cut between boards.
      block(b, y - 0.155, 0.105, ink, bronze)
      for (let j = 0; j < 7; j++) {
        const d = (w2 - w1) / 7
        m.width(w1 + (j + 0.5) * d, d * 0.49)
        m.box(
          xc,
          y - 0.088,
          zc,
          x2 - x1,
          0.18,
          z2 - z1,
          bronze,
          0.022,
          tint(id < 2 ? 0xa47757 : 0xd67443, rand(0.87, 1.17)),
        )
        for (const s of [-1, 1]) m.box(xc + s * (x2 - x1) * 0.41, y + 0.004, zc, 0.026, 0.008, z2 - z1, gold)
      }
      m.width(wc, (w2 - w1) * 0.5)
      for (const s of [-1, 1]) {
        m.box(xc + s * 0.56, y - 0.24, zc, 0.14, 0.21, z2 - z1, ink)
        for (const t of [-1, 1]) {
          m.width(wc + t * 0.49, 0.067)
          m.box(xc + s * 0.78, y + 0.025, zc, 0.105, 0.69, z2 - z1, lacquer, 0.012)
          m.box(xc + s * 0.78, y + 0.36, zc, 0.125, 0.11, z2 - z1, brass, 0.012, gold)
        }
        m.width(wc, (w2 - w1) * 0.5)
        m.box(xc + s * 0.78, y + 0.18, zc, 0.068, 0.07, z2 - z1, red, 0.01)
      }
      continue
    }
    if (style === 'step') {
      block(b, y - 0.15, 0.27, 0x79332b, 0xc45c38)
      block(b, y - 0.044, 0.071, brass, 0xf39148)
      for (const s of [-1, 1]) m.box(xc, y - 0.31, zc + s * 0.59, x2 - x1, 0.19, 0.16, ink)
      continue
    }
    // A band of moss above rough basalt. Overlapping courses break the
    // silhouette in either of the two perpendicular views.
    block(b, (y - 1.42) / 2, y + 1.12, 0x323d46, 0x333e42, -0.038, 0.063)
    const col = groundColors[style]
    const rows = y > 0.2 ? 4 : 2
    for (let j = 0; j < rows; j++) {
      const n = Math.ceil((x2 - x1) / (j % 2 ? 0.83 : 1.04)),
        h = 0.415
      let x = x1
      for (let i = 0; i < n; i++) {
        const end = i === n - 1 ? x2 : mix(x1, x2, (i + rand(0.82, 1.17)) / n)
        const z = zc + rand(-0.038, 0.038)
        m.width(wc + rand(-0.026, 0.026), (w2 - w1) / 2 + rand(-0.026, 0.038))
        const rock = blend(0x263e48, 0x796c5c, rand(0.08, 0.75))
        m.box(
          (x + end) * 0.5,
          y - 0.19 - h * (j + 0.5),
          z,
          end - x - 0.013,
          h - 0.014,
          z2 - z1 + rand(-0.02, 0.08),
          tint(rock, rand(0.83, 1.3) * (1 - 0.14 * j)),
          rand(0.035, 0.12),
          tint(rock, 1.18),
          rand(-0.037, 0.037),
          rand(-0.04, 0.04),
        )
        x = end
      }
      for (const s of [-1, 1]) {
        const count = 5
        for (let i = 0; i < count; i++) {
          const d = (z2 - z1 - 0.37) / count
          m.width(wc, (w2 - w1) * 0.5 - 0.11)
          m.box(
            (s < 0 ? x1 : x2) + s * rand(-0.01, 0.035),
            y - 0.19 - h * (j + 0.5),
            z1 + 0.185 + d * (i + 0.5),
            0.14,
            h - 0.021,
            d - 0.022,
            blend(0x30414d, 0x736962, rand(0.04, 0.77)),
            0.045,
          )
        }
      }
    }
    block(b, y - 0.183, 0.156, tint(col, 0.35), col, 0.018, 0.11)
    block(b, y - 0.08, 0.15, tint(col, 0.73), col, 0.032, 0.105)
    // An apron at the waterline.
    if (y > 0.2) block(b, y - 0.85, 0.09, 0x37484e, 0x536060, 0.055, 0.135)
  }
  return m
}

export function pathStones() {
  const m = new Model(),
    rng = random(1846)
  function path(w, color, pts) {
    for (let j = 1; j < pts.length; j++) {
      const [x0, z0, y] = pts[j - 1],
        [x1, z1] = pts[j]
      const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.56)
      for (let i = 0; i < n; i++) {
        const x = mix(x0, x1, (i + 0.5) / n),
          z = mix(z0, z1, (i + 0.5) / n)
        const rx = rng(0.31, 0.43),
          rz = rng(0.26, 0.39)
        m.width(w, rng(1.19, 1.29))
        m.disc(
          x + rng(-0.053, 0.053),
          y + 0.008 + rng(0, 0.01),
          z + rng(-0.07, 0.07),
          rx,
          rz,
          0.054,
          0x706b5a,
          7,
          tint(color, rng(0.82, 1.14)),
          rng(0, 6),
          0.32,
          rng,
          0.96,
        )
        const s = rng() > 0.5 ? 1 : -1
        m.disc(
          x - (s * (z1 - z0) * 0.43) / (n * 0.56),
          y + 0.003,
          z + (s * (x1 - x0) * 0.44) / (n * 0.56),
          0.12,
          0.14,
          0.033,
          stone,
          6,
          tint(color, rng(0.63, 1.1)),
          rng(0, 6),
          0.5,
          rng,
        )
      }
    }
  }
  path(0, 0xdec99b, [
    [-4.5, 2.52, 0],
    [-3.65, 1.56, 0],
    [-2.35, 0.86, 0],
    [-1.21, 0.06, 0],
  ])
  path(0, 0xe4c89e, [
    [3.48, 1.75, gate.y],
    [4.54, 0.66, gate.y],
    [4.54, -1.62, gate.y],
  ])
  path(-4, 0xabcdc0, [
    [-4.68, 2.57, 0],
    [-3.68, 1.55, 0],
    [-2, 1.19, 0],
    [-1.31, -0.23, 0],
    [0.01, -0.75, 0],
    [1.16, -0.58, 0],
  ])
  path(4, 0xe3bd98, [
    [-0.38, 1.25, 0],
    [0, 0.75, 0],
    [0.5, -0.4, 0],
    [1.19, -0.85, 0],
  ])
  path(4, 0xebd2a7, [
    [3.59, -0.84, gate.y],
    [4.55, -0.84, gate.y],
    [4.63, 0.91, gate.y],
    [4.35, 1.82, gate.y],
  ])
  return m
}

// The cage is genuinely closed on X and Z. The side walls continue all
// the way to the W edges of its bed. The rods, ribs and finial are each
// cut as separate solids so the lattice opens gradually during a turn.
export function aviary() {
  const m = new Model(0, 1.38)
  const corners = [
    [-1.16, -1.55],
    [1.16, -1.55],
    [1.16, 1.55],
    [-1.16, 1.55],
  ]
  const edges = (f) =>
    corners.forEach(([x, z], i) => {
      const [u, v] = corners[(i + 1) % 4]
      f([x, z], [u, v], i % 2 === 0)
    })
  const beam = (a, b, y, dx, dy, col) => {
    m.box(
      (a[0] + b[0]) / 2,
      y,
      (a[1] + b[1]) / 2,
      Math.abs(a[0] - b[0]) + dx,
      dy,
      Math.abs(a[1] - b[1]) + dx,
      col,
      0.018,
    )
  }
  for (const [x, z] of corners) {
    m.box(x, 0.16, z, 0.34, 0.31, 0.34, ink, 0.047, jade)
    m.box(x, 0.33, z, 0.28, 0.061, 0.28, brass, 0.033, gold)
    m.rod([x, 0.32, z], [x, 1.86, z], 0.086, 0.072, lacquer, 10, 0.1)
    for (const y of [0.44, 1.56, 1.8]) m.disc(x, y, z, 0.114, 0.114, 0.083, brass, 10, gold)
    m.disc(x, 1.88, z, 0.146, 0.146, 0.135, tile, 8, jade)
    m.disc(x, 1.986, z, 0.108, 0.108, 0.12, brass, 8, gold, 0, 0, null, 0.48)
    m.ball(x, 2.08, z, 0.059, 0.095, 0.059, gold, 7, 5)
  }
  for (const [y, dx, dy, k] of [
    [0.091, 0.192, 0.188, tile],
    [0.206, 0.197, 0.046, gold],
    [0.29, 0.073, 0.035, bronze],
    [1.56, 0.061, 0.044, brass],
    [1.68, 0.112, 0.063, gold],
    [1.77, 0.17, 0.13, ink],
    [1.862, 0.16, 0.058, brass],
  ])
    edges((a, b) => beam(a, b, y, dx, dy, k))
  edges((a, b, short) => {
    const count = short ? 8 : 11
    for (let i = 1; i < count; i++) {
      const [x, z] = between(a, b, i / count)
      m.rod([x, 0.19, z], [x, 1.74, z], 0.025, 0.022, brass, 7)
      for (const y of [0.33, 1.52]) m.ball(x, y, z, 0.043, 0.076, 0.043, gold, 5, 3)
    }
    for (let i = 0; i <= count; i += 2) {
      const [x, z] = between(a, b, i / count)
      const curve = []
      for (let j = 0; j <= 7; j++) {
        const t = ((j / 7) * Math.PI) / 2,
          d = 0.13 + 0.87 * Math.cos(t)
        curve.push([d * x, 1.86 + Math.sin(t) * 0.95, d * z])
      }
      m.rail(curve, i === 0 || i === count ? 0.037 : 0.023, i === 0 || i === count ? brass : 0xbd782e, 6)
    }
    // Keep the hoop just clear of the two inlays' depth coordinates.
    // A cut along a whole rib becomes a broad slab that hides the exit.
    for (const d of [0.425, 0.83])
      beam(
        a.map((q) => q * d),
        b.map((q) => q * d),
        1.86 + Math.sin(Math.acos((d - 0.13) / 0.87)) * 0.95,
        0.049,
        0.05,
        brass,
      )
  })
  m.width(0, 1.23)
  for (const [y, r, h, k, b] of [
    [2.78, 0.346, 0.106, ink, 1],
    [2.857, 0.374, 0.06, gold, 0.81],
    [2.963, 0.26, 0.17, jade, 0.36],
    [3.07, 0.096, 0.105, brass, 0.85],
  ]) {
    m.disc(0, y, 0, r, r, h, k, 12, gold, 0, 0, null, b)
  }
  m.arch(0, 3.257, 0, 0.165, 0.04, 0.05, gold, 0, TAU, 18)
  return m
}

export function moonGate() {
  const { x, y, z } = gate,
    m = new Model(0, 0.93)
  const box = (u, v, w, a, b, c, k, r = 0.01, top = k) => m.box(x + u, y + v, z + w, a, b, c, k, r, top)
  const arch = (radius, width, depth, col, dz = 0, a = -1.047, b = Math.PI + 1.047) => {
    m.arch(x, y + 1.045, z + dz, radius, width, depth, col, a, b, 40)
  }
  m.width(0, 0.818)
  arch(1.136, 0.334, 0.376, ink)
  arch(1.14, 0.28, 0.408, lacquer)
  arch(0.996, 0.036, 0.438, gold)
  arch(1.243, 0.039, 0.434, brass)
  m.width(0, 0.94)
  for (const s of [-1, 1]) {
    for (const [v, a, b, c, k] of [
      [0.13, 0.53, 0.27, 0.68, tile],
      [0.283, 0.47, 0.076, 0.62, brass],
      [0.363, 0.38, 0.085, 0.51, jade],
      [1.36, 0.222, 2.09, 0.314, lacquer],
      [2.146, 0.328, 0.085, 0.462, brass],
      [2.25, 0.399, 0.146, 0.474, ink],
    ]) {
      box(1.105 * s, v, 0, a, b, c, k, 0.032)
    }
    box(0.939 * s, 1.98, 0, 0.045, 0.58, 0.161, brass)
    for (const h of [-1, 1]) box(s * 1.107, 1.145, 0.171 * h, 0.043, 1.49, 0.044, red)
  }
  box(0, 2.301, 0, 2.84, 0.11, 0.44, ink)
  box(0, 2.389, 0, 3.03, 0.099, 0.6, red)
  box(0, 2.434, 0, 3.16, 0.037, 0.66, gold)
  // Two ranks of swept, glazed tiles. Individual ridges catch the sun.
  for (const s of [-1, 1]) {
    const roof = (u, d) => [
      x + u,
      y + 2.775 - 0.33 * d + 0.235 * (Math.abs(u) / 1.62) ** 3 * (0.55 + d * 0.46),
      z + s * d * 0.64,
    ]
    for (let i = -13; i < 13; i++) {
      const u = i * 0.126,
        v = u + 0.126
      const panel = (t) => {
        const a = roof(u, t),
          b = roof(v, t)
        return [[a[0], a[1] - 0.086, a[2]], [b[0], b[1] - 0.086, b[2]], b, a]
      }
      m.loft(panel(0), panel(1), tile)
      m.rod(roof(u, 0), roof(u, 1.04), 0.037, 0.041, i % 2 ? 0x396777 : 0x467687, 7)
      const [a, b, c] = roof(u, 1.04)
      m.rod([a, b, c], [a, b, c + s * 0.038], 0.045, 0.043, ink, 7)
      if (i % 2 === 0) m.rod([a, b, c + s * 0.03], [a, b, c + s * 0.051], 0.025, 0.023, gold, 6)
    }
    const edge = Array.from({ length: 15 }, (_, j) => roof((j - 7) * 0.234, 0.995))
    m.rail(
      edge.map(([a, b, c]) => [a, b - 0.089, c]),
      0.039,
      brass,
    )
  }
  const ridge = [
    [-1.64, 0.32],
    [-1.53, 0.174],
    [-1.15, 0.082],
    [0, 0],
    [1.15, 0.082],
    [1.53, 0.174],
    [1.64, 0.32],
  ]
  m.rail(
    ridge.map(([u, v]) => [x + u, y + 2.78 + v, z]),
    0.101,
    ink,
    8,
    true,
  )
  m.rail(
    ridge.map(([u, v]) => [x + u, y + 2.87 + v, z]),
    0.028,
    gold,
    6,
  )
  // Pendant bells and ornamental boss.
  m.width(0, 1.04)
  for (const sign of [-1, 1]) {
    const a = x + 1.458 * sign
    m.rod([a, y + 2.54, z + 0.28], [a, y + 2.12, z + 0.28], 0.014, 0.014, ink, 5)
    m.disc(a, y + 2.057, z + 0.28, 0.126, 0.126, 0.19, brass, 10, gold, 0, 0, null, 0.6)
    m.rod([a, y + 1.99, z + 0.28], [a, y + 1.87, z + 0.28], 0.018, 0.016, brass, 5)
    m.rod([a, y + 1.87, z + 0.28], [a, y + 1.53, z + 0.28], 0.027, 0.049, red, 6)
  }
  m.rod([x, y + 2.355, z + 0.41], [x, y + 2.355, z + 0.74], 0.294, 0.282, ink, 20)
  m.arch(x, y + 2.355, z + 0.742, 0.26, 0.032, 0.03, gold, 0, TAU, 22)
  m.arch(x, y + 2.37, z + 0.762, 0.128, 0.077, 0.034, ivory, 1.12, TAU - 0.08, 20)
  m.ball(x + 0.093, y + 2.439, z + 0.785, 0.039, 0.038, 0.023, gold, 7, 4)
  return m
}

export function stairRails() {
  const m = new Model()
  const treads = grounds.filter((b) => b.style === 'step')
  // Only short rail segments at each end. When the section is transverse
  // the gold nose on each tread traces the uninterrupted route in W.
  for (const [i, t] of treads.entries()) {
    const { w1, w2, x1, x2, z1, z2, y } = t
    m.width((w1 + w2) * 0.5, (w2 - w1) * 0.5)
    m.box(x1 + 0.031, y + 0.003, (z1 + z2) * 0.5, 0.034, 0.013, z2 - z1, brass, 0.004, gold)
    for (const z of [stair.back + 0.048, stair.front - 0.048]) {
      m.box((x1 + x2) / 2, y + 0.014, z, x2 - x1, 0.044, 0.086, lacquer, 0.012, red)
      if (i >= 2 && i <= 4) continue
      const x = i === 0 || i === 5 ? x1 + 0.069 : x2 - 0.069
      const h = y + ((x - x1) / (x2 - x1) - 0.5) * 0.12
      m.box(x, h + 0.177, z, 0.108, 0.54, 0.11, lacquer, 0.014)
      m.box(x, h + 0.454, z, 0.146, 0.066, 0.148, ink, 0.02)
      m.ball(x, h + 0.532, z, 0.072, 0.089, 0.072, gold, 7, 5)
      const reach = i === 0 || i === 5 ? 1 : -1
      for (const height of [0.13, 0.362]) {
        m.rod(
          [x, h + height, z],
          [x + reach * (x2 - x1 - 0.063), h + height + reach * 0.094, z],
          0.038,
          0.038,
          red,
          7,
        )
      }
    }
  }
  return m
}
