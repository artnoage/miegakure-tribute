import { PointLight } from 'three'
import { Model, group, TAU, random, tint, blend } from './geometry.js'
import { accents } from './architecture.js'
import { glow, ring } from './light.js'
import { bell, cell } from './ferry.js'
import { mix, clamp, smooth } from './world.js'
import { oval } from './slice.js'
const { ink, brass, gold, jade, red, lacquer } = accents
const sides = [-1, 1]
const bronze = 0x523531,
  verdigris = 0x497b71,
  stone = 0x716480
const cream = 0xffefaf

// The piers, their individual boards and all the supporting beams
// extend through W. Keep a continuous floor even in the thinnest cut.
export function jetties() {
  const m = new Model(0, 0.82)
  const rng = random(826)
  for (const s of sides) {
    const x = 1.97 * s,
      z = -s * cell
    m.width(0, 0.82)
    m.box(x, -0.171, z, 1.81, 0.16, 1.64, 0x552534, 0.012)
    for (let i = 0; i < 8; i++) {
      const d = ((i + 0.5) * 1.78) / 8 + 1.08
      const color = blend(0xaf472d, 0xe68c42, rng())
      m.box(s * d, -0.056, z, 0.213, 0.113, 1.64, 0x79252a, 0.017, color)
      for (const a of sides) {
        m.disc(s * d, 0.004, z + 0.677 * a, 0.025, 0.025, 0.013, brass, 7, gold)
        m.box(s * d, -0.018, z + 0.8 * a, 0.217, 0.071, 0.036, brass, 0.005, gold)
      }
    }
    for (const a of sides) {
      m.box(x, -0.274, z + a * 0.69, 2.01, 0.14, 0.129, lacquer, 0.012)
      m.box(x, -0.205, z + a * 0.805, 1.83, 0.038, 0.045, brass, 0.01)
      for (const d of [1.27, 2.63]) {
        m.disc(s * d, -0.5, z + a * 0.72, 0.081, 0.081, 1.35, 0x873630, 8)
        m.disc(s * d, 0.13, z + a * 0.72, 0.095, 0.095, 0.08, brass, 8, gold)
        m.disc(s * d, -0.32, z + a * 0.72, 0.1, 0.1, 0.052, gold, 8)
        m.disc(s * d, 0.03, z + a * 0.72, 0.104, 0.104, 0.073, ink, 8)
      }
    }
    // A second pair of edge rails runs down the W faces of each pier.
    for (const a of sides) {
      m.width(a * 0.722, 0.064)
      m.box(x, -0.245, z, 1.96, 0.135, 1.616, lacquer, 0.012)
      for (const d of [1.27, 2.63]) {
        m.box(s * d, -0.5, z, 0.141, 1.35, 1.38, 0x942e29, 0.019)
        m.box(s * d, 0.14, z, 0.171, 0.059, 1.39, brass, 0.012, gold)
        m.box(s * d, -0.278, z, 0.172, 0.037, 1.395, gold, 0.012)
      }
    }
    for (let i = 0; i < 5; i++) {
      const d = 2.98 + 0.415 * i
      const r = rng(0.31, 0.398)
      m.width(0, 0.51)
      m.disc(
        d * s,
        0.017,
        z + rng(-0.11, 0.11),
        r * 0.9,
        r * 1.14,
        0.051,
        0x755852,
        7,
        blend(0xa08273, 0xffd791, rng()),
        rng(0, 6),
        0.32,
        rng,
        0.92,
      )
    }
    for (let i = 0; i < 8; i++) {
      const u = rng(-0.58, 0.58)
      m.disc(rng(3.1, 5.23) * s, 0.022, z + u, 0.089, 0.092, 0.044, 0x9c796b, 6, 0xc3a88a, i, 0.23, rng)
    }
  }
  return m
}

export function pavilion() {
  const m = new Model(0, 1.24)
  const { x, z } = bell
  m.box(x, 0.018, z, 2.54, 0.095, 2.55, 0x64495e, 0.21, 0xc48e66)
  m.box(x, 0.072, z, 2.36, 0.018, 2.36, 0x822e32, 0.18, 0x923c32)
  m.disc(x, 0.088, z, 0.95, 0.95, 0.021, brass, 24, gold)
  m.disc(x, 0.105, z, 0.89, 0.89, 0.019, 0x3f4544, 24, 0x254751)
  m.disc(x, 0.117, z, 0.73, 0.73, 0.012, brass, 24)
  m.disc(x, 0.127, z, 0.71, 0.71, 0.012, 0x274551, 24)
  for (const a of sides)
    for (const b of sides) {
      const X = x + 1.04 * a,
        Z = z + 1.04 * b
      m.width(0, 1.15)
      m.box(X, 0.185, Z, 0.443, 0.29, 0.443, stone, 0.056, 0x958994)
      m.box(X, 0.34, Z, 0.39, 0.118, 0.39, ink, 0.028, jade)
      m.disc(X, 1.315, Z, 0.142, 0.142, 1.99, lacquer, 10, red)
      for (const [h, r, len, color] of [
        [0.434, 0.195, 0.093, brass],
        [0.52, 0.153, 0.082, red],
        [0.58, 0.155, 0.026, gold],
        [1.99, 0.153, 0.036, gold],
        [2.12, 0.176, 0.21, red],
        [2.257, 0.206, 0.082, brass],
      ])
        m.disc(X, h, Z, r, r, len, color, 10, gold)
      for (let i = 0; i < 3; i++) {
        m.box(X, 2.318 + i * 0.104, Z, 0.49 + i * 0.183, 0.103, 0.288, i === 1 ? red : ink, 0.035, brass)
        m.box(X, 2.305 + i * 0.104, Z, 0.283, 0.13, 0.51 + i * 0.12, i === 1 ? red : ink, 0.025)
      }
      m.rod([X, 1.82, Z], [X - a * 0.59, 2.34, Z], 0.065, 0.105, red, 8)
      m.rod([X, 1.82, Z], [X, 2.34, Z - b * 0.59], 0.065, 0.105, red, 8)
      // One pillar at either W edge of the platform is visible in the
      // transverse view even when both Z posts have left the slice.
      m.width(1.04 * b, 0.132)
      m.box(X, 0.185, z, 0.43, 0.29, 2.06, stone, 0.051, 0x958994)
      m.box(X, 0.343, z, 0.37, 0.11, 2.05, ink, 0.024, jade)
      m.box(X, 1.315, z, 0.259, 1.98, 2.045, lacquer, 0.019, red)
      for (const h of [0.44, 0.56, 1.99, 2.21]) m.box(X, h, z, 0.299, 0.049, 2.12, brass, 0.013, gold)
      for (let j = 0; j < 3; j++)
        m.box(X, 2.306 + j * 0.124, z, 0.45 + j * 0.192, 0.132, 2.13, j === 1 ? red : ink, 0.029, gold)
      m.box(x, 2.384, z, 2.7, 0.177, 2.044, lacquer, 0.017, gold)
      m.width(0, 1.15)
    }
  for (const a of sides) {
    for (const [h, c, l] of [
      [2.34, lacquer, 0.165],
      [2.47, gold, 0.045],
      [2.58, ink, 0.193],
    ]) {
      m.box(x, h, z + a * 1.04, 2.96, l, 0.212, c, 0.016)
      m.box(x + a * 1.04, h, z, 0.209, l, 2.966, c, 0.016)
    }
  }
  m.box(x, 2.41, z, 0.23, 0.21, 2.45, 0x88342e, 0.02)
  m.box(x, 2.66, z, 2.74, 0.117, 2.74, 0xcf5037, 0.085, gold)
  return m
}

// Ribbed silk with lacquer caps and a short brush tassel.
export function lantern(parent, paint, lit, redSilk = true) {
  const m = new Model(),
    b = new Model()
  const silk = redSilk ? 0xff6532 : 0xffc653
  b.ball(0, 0, 0, 0.171, 0.245, 0.171, silk, 16, 11)
  for (let i = -4; i <= 4; i++) {
    const r = 0.172 * Math.sqrt(1 - (i * 0.21) ** 2)
    b.disc(0, i * 0.05, 0, r, r, 0.008, redSilk ? 0xffc14b : 0xffefa4, 16)
  }
  for (const a of sides) {
    m.disc(0, a * 0.218, 0, 0.121, 0.121, 0.062, ink, 12)
    m.disc(0, a * 0.192, 0, 0.124, 0.124, 0.027, brass, 12, gold)
  }
  m.rod([0, 0.239, 0], [0, 0.43, 0], 0.014, 0.011, bronze, 5)
  m.disc(0, -0.294, 0, 0.013, 0.013, 0.114, brass, 7)
  m.ball(0, -0.333, 0, 0.047, 0.046, 0.047, gold)
  m.rod([0, -0.35, 0], [0, -0.525, 0], 0.03, 0.06, red, 8)
  m.mesh(parent, paint)
  b.mesh(parent, lit, false)
  glow(parent, redSilk ? 0xff5817 : 0xffaf35, 1.84, 0.93)
}

// Curved eaves built in narrowing rings. Each tile rises independently
// at the corners, with an end cap on the exposed edge.
function roof(root, screen) {
  const m = new Model(),
    metal = new Model()
  const { paint, lit } = screen
  const rng = random(3464)
  const patina = 0x276277
  function layer(y, outer, inner, high, n) {
    for (let face = 0; face < 4; face++) {
      function v(f, k, h = 0) {
        const size = mix(outer, inner, f)
        const lift = 0.151 * k * k + 0.127 * k ** 8
        const a = k * size,
          b = size
        const x = [a, b, -a, -b][face],
          z = [b, -a, -b, a][face]
        return [x, y + high * (0.56 * f + 0.44 * f * f) + lift * (1 - f) + h, z]
      }
      for (let i = 0; i < n; i++) {
        const k = (i / n) * 2 - 1,
          next = ((i + 1) / n) * 2 - 1
        const color = blend(0x1e344f, 0x285e73, rng())
        for (let j = 0; j < 4; j++) {
          const a = j / 4,
            b = (j + 1) / 4
          m.face([v(a, k), v(a, next), v(b, next), v(b, k)], tint(color, 1 - j * 0.056))
          m.face([v(a, k, -0.069), v(a, next, -0.069), v(b, next, -0.069), v(b, k, -0.069)], 0x632631)
          m.rod(v(a, k), v(b, k), (0.039 * outer) / 1.82, (0.036 * outer) / 1.82, patina, 7, 0.13)
        }
        const end = v(0, k)
        m.rod(end, v(0, next), 0.057, 0.057, 0x18394a, 6)
        m.rod(v(0, k, -0.079), v(0, next, -0.079), 0.031, 0.031, brass, 7)
        m.ball(...end, 0.043, 0.043, 0.043, brass, 7, 5)
        const trim = v(0.042, k, -0.141)
        m.rod(trim, v(0.042, next, -0.141), 0.049, 0.049, red, 6)
      }
      const tip = v(0, -1),
        up = [tip[0] * 1.053, tip[1] + 0.125, tip[2] * 1.053]
      m.rail([up, tip, v(0.29, -1, 0.064), v(0.65, -1, 0.067), v(1, -1, 0.066)], 0.062, ink, 8)
      m.rail(
        [
          [up[0], up[1] + 0.052, up[2]],
          v(0, -1, 0.067),
          v(0.29, -1, 0.125),
          v(0.65, -1, 0.13),
          v(1, -1, 0.128),
        ],
        0.021,
        gold,
        7,
      )
      m.ball(...up, 0.067, 0.067, 0.067, brass, 8, 6)
    }
  }
  layer(2.77, 1.75, 0.65, 0.617, 20)
  m.box(0, 3.396, 0, 1.32, 0.201, 1.32, lacquer, 0.025)
  m.box(0, 3.443, 0, 1.43, 0.041, 1.43, brass, 0.046)
  layer(3.57, 0.984, 0.153, 0.477, 12)
  for (let i = 0; i < 5; i++) {
    const r = 0.266 - 0.04 * i
    m.disc(0, 4.07 + 0.082 * i, 0, r, r, 0.065, i % 2 ? brass : ink, 12, gold)
  }
  m.ball(0, 4.483, 0, 0.099, 0.149, 0.099, gold, 11, 8)
  m.rod([0, 4.57, 0], [0, 4.776, 0], 0.043, 0.005, brass)
  for (const a of sides)
    for (const b of sides) {
      const g = group(root, a * 1.41, 2.33, b * 1.42)
      lantern(g, paint, lit, false)
      metal.rod([a * 1.41, 2.72, b * 1.42], [a * 1.41, 2.94, b * 1.42], 0.013, 0.013, brass, 6)
    }
  m.mesh(root, paint)
  metal.mesh(root, lit)
}

function templeBell(parent, paint, lit) {
  const m = new Model(),
    trim = new Model()
  // Arched crown, spreading lip, paired bands and bosses cast into the metal.
  const bands = [
    [0.67, 0.703],
    [0.766, 0.696],
    [0.85, 0.613],
    [1.05, 0.575],
    [1.77, 0.527],
    [1.907, 0.48],
    [2.008, 0.363],
    [2.05, 0.203],
    [2.081, 0.04],
  ]
  for (let j = 1; j < bands.length; j++) {
    const [a, r] = bands[j - 1],
      [b, q] = bands[j]
    m.disc(0, (a + b) * 0.5, 0, r, r, b - a, j === 1 ? brass : verdigris, 36, bronze, 0, 0, null, q / r)
  }
  for (const [y, r, d, col] of [
    [0.67, 0.736, 0.061, gold],
    [0.756, 0.721, 0.052, 0xb36f30],
    [0.826, 0.662, 0.042, gold],
    [1.003, 0.596, 0.039, 0xc88b45],
    [1.071, 0.599, 0.037, brass],
    [1.495, 0.569, 0.024, brass],
    [1.79, 0.565, 0.048, brass],
    [1.905, 0.51, 0.027, gold],
    [2.026, 0.344, 0.05, brass],
  ]) {
    m.disc(0, y, 0, r, r, d, col, 36, gold)
  }
  for (let i = 0; i < 16; i++) {
    const a = (TAU * i) / 16,
      dx = Math.sin(a),
      dz = Math.cos(a)
    const at = (y, r) => [dx * r, y, dz * r]
    if (i % 4 === 2) m.rod(at(1, 0.572), at(1.81, 0.52), 0.029, 0.026, brass, 6)
    for (let j = 0; j < 3; j++)
      m.ball(...at(1.577 + j * 0.078, 0.546 - j * 0.007), 0.026, 0.03, 0.026, gold, 7, 4)
    if (i % 4 === 0) {
      m.rod(at(1.283, 0.54), at(1.283, 0.61), 0.179, 0.179, brass, 16)
      m.rod(at(1.283, 0.61), at(1.283, 0.623), 0.145, 0.145, 0x15434b, 16)
      trim.rod(at(1.283, 0.624), at(1.283, 0.641), 0.095, 0.095, cream, 12)
      m.rod(at(1.289, 0.642), at(1.289, 0.65), 0.073, 0.073, 0x276065, 14)
    }
    trim.rod(at(0.921, 0.596), at(0.974, 0.597), 0.033, 0.001, cream, 6)
  }
  m.disc(0, 0.681, 0, 0.648, 0.648, 0.041, 0x301c32, 28)
  m.ball(0, 0.592, 0, 0.119, 0.133, 0.119, brass)
  m.rail(
    Array.from({ length: 15 }, (_, i) => [
      Math.cos((i * Math.PI) / 14) * 0.17,
      2.03 + Math.sin((i * Math.PI) / 14) * 0.26,
      0,
    ]),
    0.054,
    brass,
    9,
  )
  m.disc(0, 2.325, 0, 0.054, 0.054, 0.23, ink, 8)
  m.mesh(parent, paint)
  trim.mesh(parent, lit, false)
}

export function belfry(screen) {
  const root = group(screen.scene),
    shroud = group(screen.scene)
  const g = group(root, 0, 2.28),
    bronzeBell = group(g, 0, -2.28)
  templeBell(bronzeBell, screen.paint, screen.lit)
  roof(shroud, screen)
  const halo = glow(root, 0xffb03d, 3.3, 0.44)
  halo.position.y = 0.99
  const shine = glow(root, 0xffd269, 5.7, 0, true)
  shine.position.y = 1.22
  const waves = Array.from({ length: 3 }, () => ring(root, 1, 0.024, cream, 0))
  const lamp = new PointLight(0xffb453, 3.4, 4.5, 1.4)
  lamp.position.set(0, 1.04, 0.45)
  root.add(lamp)
  return {
    root,
    update(cut, t, gathered, win) {
      const hit = oval(cut, bell.z, 0, 1.21, 1.37)
      const top = oval(cut, bell.z, 0, 1.95, 1.72)
      root.visible = !!hit
      shroud.visible = !!top
      if (top) {
        shroud.position.set(bell.x, 0, top.u)
        shroud.scale.set(1, 1, top.r)
      }
      if (!hit) return
      root.position.set(bell.x, 0, hit.u)
      root.scale.setScalar(smooth(clamp(hit.r * 1.88)))
      g.rotation.z = win ? 0.41 * Math.sin(win * 4.68) * Math.exp(-win * 0.71) : 0
      halo.material.opacity = (gathered ? 0.86 : 0.33) + 0.11 * Math.sin(2 * t)
      lamp.intensity = gathered ? 5 : 3.1
      shine.material.opacity = win ? Math.exp(-1.85 * win) * 1.32 : 0
      for (let i = 0; i < waves.length; i++) {
        const f = clamp((win - i * 0.33) / 1.82)
        const wave = waves[i]
        wave.visible = f > 0 && f < 1
        wave.material.opacity = 0.93 * (1 - f)
        wave.position.y = 1.15 + 0.46 * f
        wave.scale.setScalar(0.52 + 3.72 * f)
      }
    },
  }
}
