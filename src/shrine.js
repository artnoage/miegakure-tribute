import * as T from 'three'
import { Model, group, TAU, random, blend, tint } from './geometry.js'
import { smooth, clamp, mix } from './world.js'
import { accents } from './architecture.js'
import { lantern } from './belfry.js'
import { shadow, glow } from './light.js'

const { lacquer, red, ink, jade, brass, gold, ivory, tile } = accents
const sides = [-1, 1]
const vermilion = 0xec391b

// A pair of hanging lanterns and a plaited rope frame the first star.
export function torii(root, { earth, paint, lit }) {
  const m = new Model(),
    bright = new Model()
  const lanterns = []
  for (const s of sides) {
    const x = 1.092 * s
    m.box(x, 0.081, 0, 0.487, 0.18, 0.487, 0x59645f, 0.061, 0xaba689)
    m.disc(x, 0.316, 0, 0.197, 0.197, 0.327, tile, 14, ink)
    m.disc(x, 1.598, 0, 0.153, 0.153, 2.273, vermilion, 16, red, 0, 0, null, 0.853)
    for (const y of [0.196, 0.457, 0.535, 2.09, 2.4, 2.73]) {
      const r = y < 0.5 ? 0.2 : y < 2 ? 0.164 : 0.151
      m.disc(x, y, 0, r, r, y === 0.457 ? 0.081 : 0.043, brass, 16, gold)
    }
    m.box(x, 2.623, 0, 0.386, 0.134, 0.39, red, 0.024)
    m.box(s * 1.396, 2.28, 0, 0.067, 0.196, 0.231, brass, 0.012, gold)
    m.box(s * 1.436, 2.28, 0, 0.026, 0.162, 0.187, ink)
    const lamp = group(root, s * 1.571, 2.397, 0)
    lantern(lamp, paint, lit)
    lanterns.push(lamp)
    shadow(root, 0.93, 0.792, 0.46).position.set(x, 0.012, 0)
  }
  m.box(0, 2.282, 0, 2.77, 0.172, 0.215, red, 0.012)
  m.box(0, 2.755, 0, 3.376, 0.169, 0.302, lacquer, 0.022, 0xdd4620)
  m.box(0, 2.53, 0.031, 0.288, 0.489, 0.23, red, 0.028)
  m.box(0, 2.516, 0.15, 0.41, 0.544, 0.049, brass, 0.032)
  m.box(0, 2.516, 0.183, 0.36, 0.48, 0.034, ink, 0.022)
  bright.arch(0, 2.516, 0.207, 0.118, 0.016, 0.024, gold, 0, TAU, 24)
  for (let i = 0; i < 6; i++) {
    const a = (TAU * i) / 6
    bright.ball(0.063 * Math.sin(a), 2.516 + 0.063 * Math.cos(a), 0.219, 0.032, 0.031, 0.014, ivory, 6, 4)
  }
  bright.ball(0, 2.516, 0.218, 0.048, 0.048, 0.02, 0xff9632, 7, 5)
  function beam(y0, width, deep, h, rise, col, top) {
    const row = (v) => {
      const x = v * width,
        y = y0 + rise * (0.42 * v * v + 0.58 * v ** 6)
      return [
        [x, y, -deep],
        [x, y, deep],
        [x, y + h, deep * 0.84],
        [x, y + h, -deep * 0.84],
      ]
    }
    for (let i = -9; i < 9; i++) {
      const a = row(i / 9),
        b = row((i + 1) / 9)
      if (i === -9) m.face(a, col)
      if (i === 8) m.face(b, col)
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4
        m.face([a[j], a[k], b[k], b[j]], j === 2 ? top : col)
      }
    }
  }
  beam(2.788, 1.84, 0.215, 0.126, 0.159, red, vermilion)
  beam(2.899, 1.91, 0.261, 0.049, 0.18, brass, gold)
  beam(2.941, 1.958, 0.287, 0.144, 0.203, ink, tile)
  beam(3.08, 1.886, 0.145, 0.05, 0.19, jade, 0x428078)
  const sag = (x) => 1.862 + 0.228 * x * x
  for (const s of sides) {
    const strand = []
    for (let i = 0; i <= 70; i++) {
      const x = 2.21 * (i / 70 - 0.5)
      strand.push([x, sag(x) + s * 0.014 * Math.sin(1.59 * i), 0.15 + s * 0.014 * Math.cos(1.59 * i)])
    }
    m.rail(strand, 0.022, s > 0 ? 0xf9bd57 : 0xc88132, 6)
  }
  for (const x of [-0.753, -0.372, 0, 0.372, 0.753]) {
    const y = sag(x)
    const length = x === 0 ? 0.37 : 0.261
    for (let i = 0; i < 4; i++) {
      const a = x + (i % 2 ? 0.023 : -0.023),
        b = y - (length * i) / 4,
        c = 0.164 + i * 0.01
      bright.face(
        [
          [a - 0.04, b, c],
          [a + 0.04, b, c],
          [a + 0.04, b - length * 0.26, c + 0.013],
          [a - 0.063, b - length * 0.205, c + 0.013],
        ],
        i % 2 ? 0xffefc6 : 0xffffff,
      )
    }
    m.ball(x, y, 0.179, 0.045, 0.045, 0.033, gold)
  }
  m.mesh(root, earth)
  bright.mesh(root, lit, false)
  return (time) => lanterns.forEach((g, i) => (g.rotation.z = 0.049 * Math.sin(time * 1.46 + i)))
}

// The bud is a whorl of curved, individually hinged petals. The outer
// ones fold down first, exposing the pollen in the center.
function petal(length, width, base, tip) {
  const flower = new Model()
  const point = (u, v) => {
    const f = Math.sin(Math.PI * u)
    return [
      v * width * (0.049 + Math.pow(Math.max(0, f), 0.76)),
      length * u,
      length * (0.199 * f - 0.069 * u * u - 0.099 * f * v * v),
    ]
  }
  for (let i = 0; i < 8; i++)
    for (let j = -2; j < 2; j++) {
      const u = i / 8,
        v = j / 2
      const light = 0.93 + 0.126 * Math.sin((j + 0.5) * 1.571)
      flower.face(
        [point(u, v), point(u + 0.125, v), point(u + 0.125, v + 0.5), point(u, v + 0.5)],
        tint(blend(base, tip, (i / 8) ** 1.318), light),
      )
    }
  return flower.geometry()
}

export function sleepingLotus(root, { paint, lit }) {
  const bottom = new Model(),
    center = new Model()
  bottom.disc(0, 0.034, 0, 0.787, 0.787, 0.087, 0x224f50, 20, 0x3e8880)
  bottom.disc(0, 0.088, 0, 0.688, 0.688, 0.031, brass, 20, gold)
  bottom.disc(0, 0.109, 0, 0.65, 0.65, 0.032, jade, 24, 0x135e62)
  bottom.rod([0, 0.12, 0], [0, 0.49, 0], 0.083, 0.062, 0x578432, 8)
  const rng = random(3819)
  for (let i = 0; i < 11; i++) {
    const a = (i * TAU) / 11,
      len = rng(0.49, 0.809)
    const p = (u, v) => [
      Math.cos(a) * u - Math.sin(a) * v,
      0.118 + (0.178 * u) / len,
      Math.sin(a) * u + Math.cos(a) * v,
    ]
    const end = p(len, 0)
    end[1] += rng(-0.151, 0.227)
    const mid = p(len * 0.634, 0)
    mid[1] += 0.173
    for (const s of sides) {
      const k = p(len * 0.62, 0.172 * s)
      const c = blend(0x11684f, 0x95c24b, rng(0.19, 0.807))
      bottom.face([p(0.03, 0), k, mid], c)
      bottom.face([mid, k, end], tint(c, 1.18))
    }
  }
  bottom.mesh(root, paint)
  const head = group(root, 0, 0.507, 0)
  const petals = []
  const silk = paint.clone()
  silk.emissive.setHex(0x5d101f)
  for (let k = 0; k < 3; k++) {
    const petalCount = 10 - k * 2
    const geometry = petal(
      1.047 - k * 0.163,
      0.273 - k * 0.045,
      [0xed1645, 0xff3654, 0xff8653][k],
      [0xffb3bc, 0xffdcd7, 0xfff8d5][k],
    )
    for (let i = 0; i < petalCount; i++) {
      const axis = group(head, 0, k * 0.041, 0)
      axis.rotation.y = TAU * (i / petalCount + k * 0.061)
      const g = new T.Mesh(geometry, silk)
      axis.add(g)
      g.castShadow = g.receiveShadow = true
      g.position.z = 0.19 - 0.045 * k
      petals.push({ g, k, offset: rng(-0.051, 0.051) })
    }
  }
  center.ball(0, 0.234, 0, 0.242, 0.173, 0.242, 0xffb129, 18, 8)
  for (let i = 0; i < 27; i++) {
    const a = i * 2.39,
      d = 0.075 + 0.176 * Math.sqrt(i / 27)
    const x = d * Math.sin(a),
      z = d * Math.cos(a)
    const end = [x * 1.29, 0.507 - d * 0.41 + rng(-0.04, 0.02), z * 1.29]
    center.rod([x, 0.129, z], end, 0.012, 0.008, 0xffad31, 4)
    center.ball(...end, 0.032, 0.04, 0.032, 0xfff1a5, 6, 4)
  }
  center.mesh(head, lit, false)
  const aura = glow(head, 0xff8456, 2.32, 0.42)
  aura.position.y = 0.54
  const bloom = glow(head, 0xffad22, 2.485, 0)
  bloom.position.y = 0.454
  return (time, won) => {
    const f = smooth(clamp(won / 1.26))
    head.rotation.z = 0.033 * Math.sin(time * 1.84)
    head.position.y = 0.505 + 0.113 * f + 0.019 * Math.cos(time * 1.876)
    for (const { g, k, offset } of petals)
      g.rotation.x = mix(
        0.131 - 0.033 * k + 0.017 * Math.sin(time * 2.48),
        1.557 - k * 0.429 + offset,
        smooth(clamp((won - 0.17 * k) / 0.972)),
      )
    aura.material.opacity = 0.35 + 0.097 * Math.sin(time * 2.81) + 0.361 * f
    bloom.material.opacity = 0.806 * f + 0.4 * Math.sin(Math.PI * f)
  }
}

// A small shrine guardian. Its body faces the water while its head
// follows the approaching hare. The ears and tail have their own pivots.
export function guardian(root, { paint, lit }) {
  const orange = 0xf87921,
    apricot = 0xff9f37,
    cream = 0xfff1d0,
    soot = 0x291e32,
    umber = 0xcf481d
  const body = group(root),
    head = group(body, 0, 0.683, 0.084),
    tail = group(body, 0.146, 0.213, -0.174)
  body.rotation.y = -0.681
  const fur = paint.clone()
  fur.emissive.setHex(0x371304)
  const coat = new Model(),
    face = new Model(),
    shine = new Model()
  coat.ball(0, 0.347, -0.044, 0.269, 0.318, 0.266, orange, 13, 9)
  coat.ball(0, 0.377, 0.124, 0.193, 0.24, 0.122, cream, 12, 8)
  for (const s of sides) {
    coat.ball(s * 0.195, 0.182, -0.056, 0.139, 0.166, 0.183, umber, 11, 7)
    coat.ball(s * 0.2, 0.069, 0.077, 0.102, 0.069, 0.159, 0x793624, 9, 6)
    coat.rod([s * 0.118, 0.076, 0.179], [s * 0.121, 0.373, 0.105], 0.073, 0.089, orange, 9)
    coat.ball(s * 0.123, 0.067, 0.199, 0.078, 0.073, 0.121, cream, 10, 7)
  }
  coat.disc(0, 0.527, 0.042, 0.25, 0.23, 0.073, 0xc52921, 16, red)
  shine.ball(0, 0.482, 0.259, 0.07, 0.07, 0.064, gold, 9, 7)
  coat.mesh(body, fur)
  shine.mesh(body, lit, false)
  const plume = new Model()
  const curve = [
    [0, 0, 0, 0.089],
    [0.19, 0.031, -0.066, 0.158],
    [0.407, 0.139, -0.047, 0.189],
    [0.531, 0.278, -0.02, 0.163],
    [0.594, 0.419, 0.03, 0.146],
    [0.588, 0.586, 0.051, 0.092],
    [0.646, 0.74, 0.075, 0.011],
  ]
  function ringAt(i) {
    const [x, y, z, r] = curve[i]
    const slope = 1.38 * Math.min(1, i * 0.225)
    return Array.from({ length: 11 }, (_, j) => {
      const a = (TAU * j) / 11
      return [
        x - r * Math.sin(slope) * Math.sin(a),
        y + r * Math.cos(slope) * Math.sin(a),
        z + r * Math.cos(a),
      ]
    })
  }
  for (let i = 1; i < curve.length; i++)
    plume.loft(ringAt(i - 1), ringAt(i), [orange, umber, orange, orange, apricot, cream, cream][i])
  plume.mesh(tail, fur)

  face.ball(0, 0.084, 0, 0.356, 0.303, 0.306, orange, 16, 12)
  face.ball(0, -0.013, 0.111, 0.358, 0.189, 0.244, cream, 16, 10)
  const ears = [],
    eyes = []
  for (const s of sides) {
    const e = group(head, s * 0.221, 0.274, -0.018)
    const outer = new Model()
    const foot = [0, 0, 0],
      tip = [s * 0.088, 0.342, -0.042]
    outer.rod(foot, tip, 0.151, 0.009, umber, 5)
    outer.rod(foot, [s * 0.059, 0.222, -0.023], 0.161, 0.067, orange, 6)
    outer.rod([s * 0.068, 0.269, -0.033], tip, 0.045, 0.009, soot, 6)
    outer.face(
      [
        [-0.103 * s, 0.004, 0.159],
        [0.119 * s, 0.011, 0.141],
        [0.081 * s, 0.282, 0.002],
      ],
      0xff997b,
    )
    outer.mesh(e, fur)
    ears.push(e)
    face.ball(s * 0.183, 0.109, 0.138, 0.177, 0.177, 0.135, orange, 11, 7)
    for (const i of [0, 1])
      face.rod(
        [s * 0.238, 0.041 - i * 0.085, 0.132],
        [s * (0.437 - 0.037 * i), 0.111 - i * 0.129, 0.123],
        0.112,
        0.003,
        i ? cream : orange,
        6,
      )
    const eye = group(head, s * 0.151, 0.056, 0.305)
    const features = new Model()
    features.ball(0, 0, 0, 0.038, 0.057, 0.024, soot, 9, 7)
    features.ball(-0.011, 0.023, 0.022, 0.012, 0.014, 0.007, 0xffffff, 7, 5)
    features.mesh(eye, paint, false)
    eyes.push(eye)
    face.rod([s * 0.121, 0.151, 0.265], [s * 0.189, 0.172, 0.246], 0.018, 0.008, cream, 6)
    face.ball(s * 0.196, -0.019, 0.31, 0.043, 0.018, 0.012, 0xff9770, 9, 5)
    face.rod([0, -0.071, 0.411], [s * 0.055, -0.049, 0.383], 0.009, 0.006, soot, 6)
  }
  face.ball(0, -0.014, 0.305, 0.126, 0.086, 0.105, cream, 11, 7)
  face.ball(0, 0.003, 0.408, 0.051, 0.034, 0.033, soot, 10, 6)
  face.mesh(head, fur)
  const shade = shadow(root, 1.14, 0.86, 0.54)
  shade.position.y = 0.016
  return (time, won) => {
    const excite = smooth(clamp(won / 0.691))
    const hop = Math.max(0, Math.sin((won - 0.469) * 9.1)) * Number(won > 0.469 && won < 1.53)
    const breath = Math.sin(time * 2.7)
    body.position.y = 0.014 + 0.01 * breath + hop * 0.343
    body.rotation.y = -0.58 + excite * 0.222
    head.rotation.set(
      0.053 * breath - 0.056 * excite,
      -0.194 + 0.113 * Math.sin(time * 0.873),
      0.077 * breath + 0.179 * excite,
    )
    tail.rotation.z = 0.173 * Math.sin(time * 3.1) + 0.247 * excite * Math.sin(time * 8.01)
    tail.rotation.y = -0.363 + 0.221 * Math.cos(time * 2.19) + 0.34 * excite
    shade.material.opacity = 0.519 - 0.235 * hop
    for (const [i, e] of ears.entries()) {
      e.rotation.x = 0.114 * Math.sin(time * 2.831 + i) + 0.173 * hop
      eyes[i].scale.y = 0.083 + 0.917 * clamp(50 * (1 - Math.cos(time * 1.956 + 0.76)))
    }
  }
}

export function foxLantern(root, { paint, lit }) {
  const m = new Model(),
    trim = new Model(),
    glass = new Model()
  const granite = 0x64726c,
    green = 0x387372
  m.box(0, 0.071, 0, 0.845, 0.145, 0.845, ink, 0.071, granite)
  m.disc(0, 0.211, 0, 0.427, 0.427, 0.148, granite, 8, tile, TAU / 16, 0, null, 0.648)
  m.disc(0, 0.425, 0, 0.222, 0.222, 0.312, jade, 10, ink)
  m.disc(0, 0.671, 0, 0.238, 0.238, 0.184, green, 8, jade, TAU / 16, 0, null, 1.66)
  m.box(0, 0.787, 0, 0.83, 0.093, 0.83, tile, 0.023, granite)
  m.box(0, 0.842, 0, 0.723, 0.049, 0.723, brass, 0.019, gold)
  for (const s of sides)
    for (const d of sides) {
      m.box(s * 0.278, 1.134, d * 0.278, 0.076, 0.603, 0.076, ink, 0.014, green)
      for (const y of [0.907, 1.366]) m.box(s * 0.278, y, d * 0.278, 0.092, 0.057, 0.092, brass, 0.007)
    }
  for (let k = 0; k < 4; k++) {
    const a = (TAU * k) / 4
    const point = (x, y) => [
      Math.cos(a) * x + 0.294 * Math.sin(a),
      1.14 + y,
      0.294 * Math.cos(a) - x * Math.sin(a),
    ]
    for (let i = 0; i < 16; i++) {
      const end = (j) => point(0.176 * Math.cos((j * TAU) / 16), 0.176 * Math.sin((j * TAU) / 16))
      m.rod(end(i), end(i + 1), 0.012, 0.013, brass, 5)
    }
    for (const s of sides)
      for (const d of sides)
        m.rod(point(s * 0.125, d * 0.125), point(s * 0.252, d * 0.249), 0.014, 0.014, jade, 5)
  }
  glass.box(0, 1.138, 0, 0.543, 0.533, 0.543, 0xffdd83, 0.017)
  const inside = glass.mesh(root, lit.clone(), false)
  m.box(0, 1.435, 0, 0.849, 0.076, 0.849, ink, 0.03, green)
  const roof = (r, y, h) =>
    Array.from({ length: 20 }, (_, i) => {
      const a = TAU * (i / 20 + 1 / 8),
        x = Math.cos(a),
        z = Math.sin(a),
        f = r / Math.max(Math.abs(x), Math.abs(z))
      return [x * f, y + h * (Math.abs(x * z) * 2) ** 8, z * f]
    })
  m.loft(roof(0.566, 1.45, 0.124), roof(0.557, 1.501, 0.124), brass, gold)
  m.loft(roof(0.56, 1.495, 0.124), roof(0.35, 1.613, 0.05), tile, green, 0.14)
  m.loft(roof(0.35, 1.61, 0.05), roof(0.13, 1.826, 0), green, ink, 0.17)
  m.disc(0, 1.853, 0, 0.142, 0.142, 0.064, brass, 9, gold)
  m.ball(0, 1.951, 0, 0.097, 0.117, 0.097, jade)
  trim.ball(0, 2.079, 0, 0.042, 0.066, 0.042, gold)
  m.mesh(root, paint)
  trim.mesh(root, lit, false)
  const light = glow(root, 0xff9c16, 3.911, 0, true)
  light.position.y = 1.142
  const warm = glow(root, 0xff5b0d, 1.745, 0)
  warm.position.y = 1.178
  const dark = new T.Color(0x382e52),
    bright = new T.Color(0xfffde3)
  return (t, won) => {
    const fill = smooth(clamp((won - 0.342) / 0.438))
    inside.material.color.lerpColors(dark, bright, fill)
    light.material.opacity = fill * (0.921 + 0.141 * Math.sin(5.14 * t))
    warm.material.opacity = fill * (1.643 + 0.121 * Math.cos(4.028 * t))
  }
}

// Folded wings unfurl with the flower. The butterflies spiral clear of
// the stamens, then drift over the island as long as the player stays.
export function butterflies(root, { lit, paint }) {
  const shape = new Model()
  shape.face(
    [
      [0, 0, 0],
      [0.019, 0.15, 0],
      [0.149, 0.204, 0.014],
      [0.178, 0.184, 0.014],
      [0.129, 0.071, 0],
    ],
    0xffbf22,
  )
  shape.face(
    [
      [0.129, 0.071, 0],
      [0.178, 0.184, 0.014],
      [0.213, 0.207, 0.026],
      [0.185, 0.099, 0.009],
    ],
    0xd35626,
  )
  shape.face(
    [
      [0, 0, 0],
      [0.112, 0.055, 0],
      [0.141, -0.043, 0.021],
      [0.075, -0.088, 0.011],
      [0.048, -0.066, 0],
    ],
    0xff8c32,
  )
  shape.ball(0.101, 0.13, 0.014, 0.026, 0.031, 0.009, 0xfffcdd)
  const geom = shape.geometry()
  const bugs = Array.from({ length: 3 }, (_, i) => {
    const g = group(root)
    const m = new Model()
    m.rod([0, -0.071, 0.009], [0, 0.126, 0.012], 0.012, 0.025, 0x522b2a, 6)
    m.mesh(g, paint, false)
    const wings = sides.map((s) => {
      const wing = new T.Mesh(geom, lit)
      wing.scale.x = s
      g.add(wing)
      return wing
    })
    return { g, wings, phase: (i * TAU) / 3 }
  })
  return (time, won) => {
    for (const [i, { g, wings, phase }] of bugs.entries()) {
      const age = Math.max(0, won - 0.451 - 0.174 * i)
      g.visible = !!age
      if (!age) continue
      const lift = smooth(clamp(age / 1.61))
      const a = phase + 1.251 * age
      g.position.set(
        (0.668 + 0.53 * Math.cos(a * 0.49)) * lift * Math.cos(a),
        0.943 + lift * (1.331 + 0.371 * Math.sin(a)) + 0.112 * Math.cos(time * 4.138 + phase),
        0.696 * Math.sin(a) * lift,
      )
      g.scale.setScalar(0.663 * smooth(clamp(age / 0.474)))
      g.rotation.set(-0.247, 0.347 * Math.cos(a), 0.47 * Math.sin(time * 1.891))
      for (const [j, wing] of wings.entries())
        wing.rotation.y = sides[j] * (0.333 + 0.832 * Math.sin(time * 23.9 + phase))
    }
  }
}

// A little paper heart opens above the fox when the lamp lights.
export function thanks(root, { lit }) {
  const m = new Model(),
    g = group(root)
  for (const s of sides) {
    const rim = [
      [0, 0.073],
      [0.057, 0.128],
      [0.127, 0.128],
      [0.174, 0.081],
      [0.174, 0.023],
      [0.15, -0.026],
      [0, -0.167],
    ]
    const fold = [s * 0.067, 0.019, 0.058]
    for (let i = 1; i < rim.length; i++) {
      const point = (j) => [rim[j][0] * s, rim[j][1], 0]
      m.face(
        [point(i - 1), point(i), fold],
        i <= 2 ? 0xffb18a : i < 4 ? 0xff5d47 : s > 0 ? 0xf32e36 : 0xe12246,
      )
      m.rod(point(i - 1), point(i), 0.009, 0.009, 0xffefb8, 5)
    }
    m.face([fold, [0, -0.167, 0], [0, 0.073, 0]], s > 0 ? 0xff5142 : 0xff8251)
  }
  m.mesh(g, lit, false)
  glow(g, 0xff7732, 0.878, 0.521)
  return (time, won, view) => {
    g.visible = won > 1.187 && won < 6.498
    if (!g.visible) return
    const age = won - 1.187
    g.position.set(-0.279, 1.684 + 0.103 * Math.sin(time * 3.09) + 0.123 * Math.max(0, age - 3), 0)
    g.rotation.set(-view.pitch, view.az, 0.116 * Math.sin(time * 3.341), 'YXZ')
    g.scale.setScalar(
      smooth(clamp(age * 2.83)) * smooth(clamp(5.3 - age)) * (1 + 0.139 * Math.sin(time * 6.79)),
    )
  }
}
