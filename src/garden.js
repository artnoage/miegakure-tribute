import * as T from 'three'
import { Model, TAU, random, group, tint, blend, add, sub, unit, scale, between, cross } from './geometry.js'
import { trees, lamps, gate, grounds, stair, links, span, clamp, smooth } from './world.js'
import { cutaway } from './render.js'
import { oval } from './slice.js'
import { accents } from './architecture.js'

const { jade, tile, ink } = accents

// A small branch of actual cutout leaves, drawn once at startup.
export function leafPrint(type) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  g.translate(64, 68)
  if (type === 'maple') {
    g.strokeStyle = '#e6bc9d'
    for (const [x, y, a, s] of [
      [-36, 7, -0.9, 0.52],
      [29, 27, 1.5, 0.51],
      [0, -3, 0.15, 0.81],
    ]) {
      g.save()
      g.translate(x, y)
      g.rotate(a)
      g.scale(s, s)
      g.beginPath()
      g.moveTo(-2, 56)
      for (let j = 0; j <= 4; j++) {
        const angle = (j - 2) * 0.91,
          len = 64 - 6 * Math.abs(j - 2)
        for (const [t, h] of [
          [-0.5, 0.27],
          [-0.41, 0.63],
          [-0.23, 0.52],
          [-0.2, 0.81],
          [-0.09, 0.73],
          [0, 1.12],
          [0.08, 0.76],
          [0.21, 0.86],
          [0.19, 0.52],
          [0.39, 0.66],
          [0.5, 0.27],
        ]) {
          g.lineTo(Math.sin(angle + t) * len * h, Math.cos(angle + t) * -len * h)
        }
      }
      g.lineTo(3, 56)
      g.closePath()
      g.fillStyle = '#fffcf5'
      g.fill()
      g.lineWidth = 1.6
      for (let j = -2; j <= 2; j++) {
        g.beginPath()
        g.moveTo(0, 20)
        g.lineTo(Math.sin(j * 0.91) * 46, -Math.cos(j * 0.91) * 46)
        g.stroke()
      }
      g.restore()
    }
  } else if (type === 'cherry') {
    for (let i = 0; i < 5; i++) {
      g.save()
      g.rotate((i * TAU) / 5)
      g.beginPath()
      g.moveTo(0, 4)
      g.bezierCurveTo(-40, -20, -25, -63, -4, -57)
      g.lineTo(0, -51)
      g.lineTo(4, -57)
      g.bezierCurveTo(25, -63, 40, -20, 0, 4)
      g.fillStyle = '#fffefa'
      g.fill()
      g.restore()
    }
    g.fillStyle = '#ffcb73'
    g.beginPath()
    g.arc(0, 0, 11, 0, TAU)
    g.fill()
  } else {
    g.strokeStyle = '#ffffff'
    g.lineCap = 'round'
    for (let j = 0; j < 21; j++) {
      const a = j * 0.235 - 2.37
      g.lineWidth = 5
      g.beginPath()
      g.moveTo(0, 32)
      g.lineTo(Math.sin(a) * 58, 4 - Math.cos(a) * (49 + (j % 3) * 5))
      g.stroke()
    }
  }
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

export function leafMaterial(kind, env) {
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    flatShading: true,
    map: leafPrint(kind),
    alphaTest: 0.49,
    emissive: kind === 'maple' ? 0x421001 : kind === 'cherry' ? 0x421325 : 0x061208,
  })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = env.time
    shader.vertexShader =
      'uniform float windTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      transformed.x += .046*sin(position.x*1.6+position.y*1.4+windTime*1.65);
      transformed.y += .022*cos(3.2*position.x+2.3*position.z+windTime*2.7);
    `,
      )
  }
  cutaway(mat, env)
  return mat
}

export class Leaves {
  p = []
  c = []
  uv = []
  indices = []
  add(center, normal, spin, size, color) {
    const up = unit(normal),
      side = unit(cross([0, 0, 1], up)),
      t = cross(up, side)
    const a = scale(add(scale(side, Math.cos(spin)), scale(t, Math.sin(spin))), size / 2)
    const b = cross(up, a)
    const n = this.p.length / 3
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      this.p.push(...add(center, add(scale(a, x), scale(b, y))))
      this.c.push(...tint(color))
      this.uv.push((x + 1) / 2, (y + 1) / 2)
    }
    this.indices.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  mesh(parent, mat) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.indices)
    const leaves = new T.Mesh(g, mat)
    leaves.castShadow = true
    leaves.receiveShadow = true
    parent.add(leaves)
  }
}

export function tree(parent, kind, rng, wood, leaf) {
  const pine = kind === 'pine',
    cherry = kind === 'cherry'
  const m = new Model(),
    leaves = new Leaves()
  const bark = pine ? 0x624337 : 0x562e29
  const branch = (pts, radii) => {
    for (let i = 1; i < pts.length; i++) {
      const col = tint(bark, rng(0.64, 1.18))
      m.rod(pts[i - 1], pts[i], radii[i - 1], radii[i], col, 8, 0.21)
      if (i < pts.length - 1) {
        const r = radii[i]
        m.ball(...pts[i], r, r, r, col, 7, 4)
      }
    }
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + rng(-0.12, 0.12),
      x = Math.cos(a),
      z = Math.sin(a)
    branch(
      [
        [0.028, 0.45, 0],
        [0.31 * x, 0.058, 0.31 * z],
        [x * rng(0.48, 0.86), -0.026, z * rng(0.48, 0.76)],
      ],
      [0.157, 0.102, 0.016],
    )
  }
  // An old leaning trunk with several, uneven, flat crowns.
  const trunk = [
    [0, 0, 0],
    [0.11, 0.45, 0.047],
    [-0.065, 0.97, 0.16],
    [-0.262, 1.27, 0.023],
    [-0.174, 1.72, -0.06],
    [0.24, 2.13, -0.11],
    [0.29, 2.49, 0.117],
    [0.075, 2.99, 0.15],
    [-0.062, 3.54, 0.12],
  ]
  branch(trunk, [0.31, 0.24, 0.199, 0.173, 0.16, 0.122, 0.11, 0.074, 0.017])
  const crowns = [
    [2, -1.23, 1.91, 0.54, 0.87, 0.49],
    [3, -1.52, 2.3, -0.17, 0.85, 0.53],
    [3, -0.89, 2.16, -0.98, 1.07, 0.59],
    [3, 1.67, 1.87, 0.13, 0.81, 0.41],
    [4, 0.76, 2.12, 1.03, 0.86, 0.46],
    [4, 1.64, 2.41, -0.49, 1.13, 0.53],
    [5, -0.88, 2.88, 0.75, 0.93, 0.52],
    [5, -1.09, 3.13, -0.64, 1.07, 0.58],
    [5, 0.32, 2.88, -1.15, 0.84, 0.48],
    [6, 1.09, 3.13, 0.29, 1.06, 0.55],
    [7, -0.03, 3.68, 0.06, 1.17, 0.63],
  ]
  for (const [from, x, y, z, r, h] of crowns) {
    const center = [x, y, z],
      fork = between(trunk[from], center, 0.61)
    fork[1] -= rng(0.19, 0.42)
    fork[2] += rng(-0.24, 0.24)
    const knot = between(trunk[from], fork, 0.57)
    knot[1] += rng(-0.09, 0.16)
    branch([trunk[from], knot, fork, center], [0.104, 0.075, 0.05, 0.028])
    for (let i = 0; i < 11; i++) {
      const a = i * 2.399
      const end = add(center, [
        Math.cos(a) * r * rng(0.37, 0.84),
        rng(-0.4, 0.28) * h,
        Math.sin(a) * r * rng(0.37, 0.77),
      ])
      const start = between(fork, center, rng(0, 0.69)),
        mid = between(start, end, 0.68)
      mid[1] -= 0.13
      branch([start, mid, end], [0.027, 0.017, 0.007])
      // A tuft at the end of each branch creates an irregular silhouette.
      const lt = rng(-0.08, 0.15)
      for (let j = 0; j < (pine ? 38 : 29); j++) {
        const rad = Math.sqrt(rng()),
          az = rng(0, TAU)
        const dx = 0.43 * r * rad * Math.cos(az),
          dz = 0.36 * r * rad * Math.sin(az)
        const dy = h * (rng(-0.3, 0.54) + 0.28 - rad * 0.41) * (pine ? 0.72 : 1)
        const p = add(end, [dx, dy, dz])
        const v = clamp(0.4 + dy * 0.8 + (p[1] - y) * 0.39 + lt + rng(-0.15, 0.26))
        let col
        if (pine) col = blend(0x0b3434, 0x67934d, v * v)
        else if (cherry) col = blend(0xce3d56, 0xffeee6, v)
        else col = v < 0.5 ? blend(0x7d121d, 0xe73217, v * 2) : blend(0xe92f13, 0xffa229, (v - 0.5) * 1.76)
        const normal = [dx * 2 + rng(-0.95, 0.95), rng(0.25, 1.5), dz * 2 + rng(-0.95, 0.95)]
        leaves.add(p, normal, rng(-3, 3), rng(0.16, 0.332) * (cherry ? 0.71 : 1), tint(col, rng(0.82, 1.24)))
      }
    }
  }
  m.mesh(parent, wood)
  leaves.mesh(parent, leaf)
}

function bamboo(parent, rng, mat) {
  const m = new Model()
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4,
      r = rng(0.02, 0.43),
      h = rng(1.76, 3.77),
      x = Math.cos(a),
      z = Math.sin(a)
    const end = [x * r * 2.3, h, z * r * 2.3],
      base = [x * r, 0, z * r]
    const col = blend(0x175659, 0x7c9f49, rng(0.04, 0.78))
    const n = Math.floor(h / 0.32)
    for (let j = 0; j < n; j++) {
      const p = between(base, end, j / n),
        q = between(base, end, (j + 1) / n)
      m.rod(p, q, 0.038, 0.033, col, 7)
      m.rod(p, between(p, q, 0.093), 0.048, 0.044, 0xb0bf6a, 7)
      if (j < n * 0.4) continue
      const b = j * 2.39 + a
      const twig = add(p, [0.4 * Math.cos(b), 0.39, 0.46 * Math.sin(b)])
      m.rod(p, twig, 0.017, 0.007, col, 5)
      for (let k = 0; k < 8; k++) {
        const o = between(p, twig, rng(0.22, 1)),
          v = k * 2.39
        const tip = add(o, [Math.cos(v) * rng(0.28, 0.61), rng(-0.18, 0.39), Math.sin(v) * 0.36])
        const mid = between(o, tip, 0.45)
        m.face(
          [o, add(mid, [0.031, 0.066, 0.028]), tip, add(mid, [-0.031, 0.02, -0.029])],
          blend(0x12615a, 0x85b450, rng(0.11, 0.96)),
        )
      }
    }
  }
  m.mesh(parent, mat)
}

// Hanging rice-paper lamps and stone lanterns have warm unlit panes.
export function lantern(parent, paint, lit, blue = false) {
  const m = new Model(),
    light = new Model()
  m.box(0, 0.061, 0, 0.427, 0.122, 0.427, 0x515c60, 0.043, 0x858979)
  m.disc(0, 0.178, 0, 0.158, 0.158, 0.124, 0x465659, 8, 0x687363, 0, 0, null, 0.75)
  m.disc(0, 0.325, 0, 0.098, 0.098, 0.244, 0x687069, 8)
  m.box(0, 0.447, 0, 0.397, 0.088, 0.397, 0x545e5d, 0.023, 0x93917c)
  for (const a of [-0.135, 0.135])
    for (const b of [-0.135, 0.135]) m.box(a, 0.627, b, 0.041, 0.301, 0.041, ink)
  light.box(0, 0.627, 0, 0.258, 0.262, 0.258, blue ? 0xbcfcff : 0xffe69b, 0.017)
  m.box(0, 0.785, 0, 0.497, 0.06, 0.497, tile, 0.019, jade)
  m.disc(0, 0.896, 0, 0.326, 0.326, 0.177, 0x3e555a, 4, jade, TAU / 8, 0, null, 0.288)
  m.ball(0, 1.033, 0, 0.059, 0.089, 0.059, 0x737871, 7, 6)
  m.mesh(parent, paint)
  light.mesh(parent, lit, false)
}

export function greenwood(screen) {
  const { scene, env, paint, earth, lit } = screen
  const plants = [],
    rng = random(6543)
  for (const t of trees) {
    const { x, z, w, kind } = t,
      g = group(scene)
    const size = kind === 'maple' ? 0.98 : kind === 'cherry' ? 0.783 : kind === 'pine' ? 0.514 : 0.93
    const model = group(g)
    if (kind === 'bamboo') bamboo(model, rng, earth)
    else tree(model, kind, rng, earth, leafMaterial(kind, env))
    if (kind === 'pine') model.rotation.y = -0.55
    model.scale.setScalar(size)
    plants.push({ x, y: x > 3 ? gate.y : 0, z, w, rz: 0.67, rw: 1.55, g })
  }
  for (const [x, z, w] of lamps) {
    const g = group(scene)
    lantern(g, earth, lit, w < 0)
    plants.push({ x, y: x > 3 ? gate.y : 0, z, w, rz: 0.56, rw: 1.36, g })
  }
  const beds = []
  for (const b of grounds.filter((site) => site.style !== 'link' && site.style !== 'step')) {
    const root = group(scene)
    cover(root, b, rng, paint)
    beds.push({ root, b })
  }
  return {
    plants,
    update(cut) {
      for (const { x, y, z, w, rz, rw, g } of plants) {
        const hit = oval(cut, z, w, rz, rw)
        g.visible = !!hit
        if (hit) {
          const k = smooth(clamp(hit.r * 1.67))
          g.position.set(x, y, hit.u)
          g.scale.set(k, k, k * (1 + cut.s * 0.1))
        }
      }
      for (const { root, b } of beds) {
        const hit = span(cut, b.z1, b.z2, b.w1, b.w2)
        root.visible = !!hit
        if (hit) {
          root.position.set(b.x1, b.y, (hit[0] + hit[1]) / 2)
          root.scale.z = (hit[1] - hit[0]) / (b.z2 - b.z1)
        }
      }
    },
  }
}

// Groundcover is attached to the visible top of each bank. Its long
// dimension follows the bank's cut, including between the two main views.
export function cover(parent, b, rng, mat) {
  const m = new Model(),
    width = b.x2 - b.x1,
    d = (b.z2 - b.z1) / 2
  const blue = b.style === 'blue',
    rose = b.style === 'rose'
  const green = blue ? 0x237476 : rose ? 0x798339 : 0x588337
  const deep = blue ? 0x123d51 : rose ? 0x464928 : 0x254e36
  const bright = blue ? 0x76bd9e : rose ? 0xf9bd57 : 0xd9d04c
  const nextColor = () => blend(green, bright, rng(0, 0.84))
  const flowerColors = blue
    ? [0xc7e8ff, 0xb9c0ff, 0xffd57f]
    : rose
      ? [0xffebe1, 0xffacb7, 0xf86551]
      : [0xffefb5, 0xfbb02a, 0xff7443, 0xfffaf0]
  const grass = (x, z, h, thickness = 0.016) => {
    const a = rng(0, TAU),
      lean = h * rng(0.16, 0.88)
    const dx = Math.cos(a),
      dz = Math.sin(a)
    m.face(
      [
        [x - thickness * dz, -0.007, z + thickness * dx],
        [x + thickness * dz, -0.007, z - thickness * dx],
        [x + dx * lean, h, z + dz * lean],
      ],
      nextColor(),
    )
  }
  function leaf(o, a, rise, len, w, c) {
    const t = [Math.cos(a), 0, Math.sin(a)],
      v = [-t[2] * w, 0, t[0] * w]
    const end = add(add(o, scale(t, len)), [0, rise, 0])
    const mid = between(o, end, 0.54)
    mid[1] += len * 0.34
    m.face([o, add(mid, v), end, sub(mid, v)], c)
  }
  function fern(x, z, y, r, n = 13) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.39
      leaf(
        [x, y, z],
        a,
        r * rng(0.29, 1.58),
        rng(0.45, 1.27) * r,
        r * 0.174,
        blend(deep, green, rng(0.33, 1.43)),
      )
    }
  }
  function bush(x, z, r) {
    m.ball(x, 0.04, z, r, r * 0.75, r * 0.86, deep, 8, 4, 0, 0.24, rng)
    for (let i = 0; i < 64; i++) {
      const a = i * 2.3999,
        s = Math.sqrt(rng()),
        h = r * 0.84 * Math.sqrt(1 - s * s),
        dx = r * s * Math.cos(a),
        dz = r * s * Math.sin(a)
      const p = [x + dx, 0.015 + h, z + dz]
      leaf(
        p,
        a + rng(-1, 1),
        rng(0.045, 0.157),
        r * rng(0.27, 0.69),
        r * rng(0.11, 0.29),
        blend(deep, green, rng(0.015, 1.03) + h * 0.65),
      )
    }
  }
  function flower(x, z, size, c) {
    const h = rng(0.123, 0.288) * size
    const a = rng(0, TAU),
      dx = h * 0.25 * Math.cos(a),
      dz = h * 0.25 * Math.sin(a)
    m.rod([x, -0.017, z], [x + dx, h, z + dz], 0.009, 0.006, green, 3)
    const r = size * rng(0.03, 0.057)
    for (let j = 0; j < 5; j++) {
      const t = (j * TAU) / 5 + a
      const center = [x + dx, h, z + dz]
      leaf(center, t, r * 0.55, r * 1.35, r * 0.47, c)
    }
    m.disc(x + dx, h + 0.018, z + dz, r * 0.46, r * 0.46, 0.018, 0xffae26, 5, 0xffd54e)
  }
  function rock(x, z, r) {
    m.ball(
      x,
      0.01,
      z,
      r,
      r * rng(0.39, 1.09),
      r * 0.81,
      blend(0x263e4b, 0x909081, rng(0.12, 0.75)),
      7,
      4,
      rng(0, 6),
      0.42,
      rng,
    )
  }
  function vine(x, edge, len, n = 3) {
    for (let j = 0; j < n; j++) {
      const a = x + rng(-0.12, 0.12),
        h = len * rng(0.4, 1.08)
      let last = [a, 0.042, edge * (d - 0.11)]
      for (let k = 0; k < 8; k++) {
        const tip = [
          a + Math.sin(k * 1.63 + j) * 0.051,
          (-k * h) / 7,
          edge * (d + 0.099 - 0.04 * Math.sin(k)),
        ]
        m.rod(last, tip, 0.01, 0.009, deep, 4)
        const s = k % 2 === 0 ? 1 : -1,
          r = rng(0.056, 0.097)
        m.face(
          [
            tip,
            add(tip, [s * r * 0.97, -r * 0.17, 0.023 * edge]),
            add(tip, [s * r, -r * 1.32, 0.014 * edge]),
            add(tip, [-s * r * 0.19, -r, 0.023 * edge]),
          ],
          tint(nextColor(), 0.78),
        )
        last = tip
      }
    }
  }
  const linkXs = links.filter((l) => l.x >= b.x1 && l.x <= b.x2).map((l) => l.x - b.x1)
  const nearLink = (x) => linkXs.some((a) => Math.abs(a - x) < 0.86)
  const atStair = (x, z) =>
    ((b.id === 'dawn' && x > width - 0.39) || (b.id === 'hill' && x < 0.39)) &&
    z > stair.back - 0.27 &&
    z < stair.front + 0.3
  // Edge tufts are denser and taller than the center meadow.
  for (let i = 0; i < width * d * 94; i++) {
    const x = rng(0.033, width - 0.033),
      z = rng(-d + 0.033, d - 0.033)
    const rim = Math.min(d - Math.abs(z), x, width - x)
    if (atStair(x, z)) continue
    const h = rng(0.018, 0.049) + (rim < 0.26 && !nearLink(x) ? rng(0.02, 0.127) : 0)
    const n = rim < 0.21 ? 6 : 2
    for (let j = 0; j < n; j++)
      grass(x + rng(-0.054, 0.054), z + rng(-0.042, 0.042), h * rng(0.7, 1.4), rng(0.007, 0.017))
    if (i % 4 === 0) {
      const r = rng(0.014, 0.081)
      m.face(
        [
          [x - r, 0.003, z],
          [x, 0.003, z + r * 0.53],
          [x + r, 0.003, z],
          [x + r * 0.34, 0.003, z - r * 0.45],
        ],
        tint(nextColor(), 0.76),
      )
    }
  }
  // Clumps, not even rows. Keep bridge mouths clear in the W view.
  for (const s of [-1, 1]) {
    for (let i = 0; i < width * 2.63; i++) {
      const x = rng(0.1, width - 0.12),
        z = s * (d - rng(0.07, 0.34))
      const clear = nearLink(x)
      if (!clear || i % 3 === 0) fern(x, z, 0, clear ? 0.082 : rng(0.14, 0.308))
      if (!clear && i % 4 === 1) rock(x, z, rng(0.105, 0.276))
      if (!clear && i % 3 === 1) vine(x, s, rng(0.31, 0.88))
    }
    for (let i = 0; i < 12; i++) {
      const z = rng(-d + 0.08, d - 0.08),
        x = s < 0 ? rng(0.08, 0.27) : width - rng(0.08, 0.27)
      if (atStair(x, z)) continue
      fern(x, z, 0, rng(0.117, 0.265))
      if (i % 3 === 0) rock(x, z, rng(0.075, 0.2))
    }
  }
  // Larger groups frame each composition and leave the path unobstructed.
  const groups = {
    blossom: [
      [0.49, -1.34, 0.4],
      [1.61, -1.48, 0.46],
      [0.34, 0.352, 0.28],
      [2.46, 1.67, 0.23],
      [5.87, 1.51, 0.32],
      [6.46, -1.32, 0.42],
      [3.27, -1.56, 0.31],
    ],
    lotus: [
      [0.35, 0.17, 0.27],
      [0.73, -1.03, 0.256],
      [3.57, -1.08, 0.32],
      [3.78, 0.74, 0.255],
    ],
    firefly: [
      [0.55, -1.68, 0.37],
      [0.36, -0.37, 0.229],
      [1.15, 1.76, 0.188],
      [2.75, 1.62, 0.29],
    ],
    fox: [
      [0.42, 1.66, 0.28],
      [2.67, 1.11, 0.38],
      [2.82, -0.04, 0.264],
      [1.3, -1.73, 0.218],
    ],

    terrace: [
      [0.28, 1.204, 0.261],
      [3.32, 1.128, 0.33],
      [1.194, -1.34, 0.207],
      [2.726, -1.29, 0.214],
    ],
    mill: [
      [0.361, -1.137, 0.381],
      [3.491, -1.271, 0.347],
      [3.587, 1.255, 0.239],
      [0.421, 1.336, 0.205],
    ],
    craneSouth: [
      [0.32, 0.904, 0.281],
      [2.49, 0.98, 0.256],
      [0.34, -0.85, 0.267],
    ],
    carpSouth: [
      [2.452, 0.771, 0.312],
      [0.392, 0.965, 0.283],
      [2.48, -0.908, 0.207],
    ],
    craneNorth: [
      [0.298, -0.94, 0.343],
      [2.313, -0.934, 0.288],
      [0.43, 0.93, 0.184],
    ],
    carpNorth: [
      [2.518, -0.914, 0.397],
      [0.326, -0.883, 0.287],
      [2.431, 0.882, 0.233],
    ],
    iris: [
      [0.36, 2.4, 0.31],
      [2.53, -2.16, 0.54],
      [0.46, -1.62, 0.37],
      [2.81, 0.03, 0.225],
    ],
    temple: [
      [0.47, -2.23, 0.25],
      [2.61, 1.89, 0.38],
      [0.52, 2.22, 0.31],
    ],
    garden: [
      [0.59, -1.7, 0.45],
      [1.73, -1.73, 0.46],
      [2.46, -2.14, 0.36],
      [0.36, 0.26, 0.39],
      [0.57, 2.24, 0.285],
      [3.47, 2.36, 0.31],
      [6.88, -2.37, 0.33],
      [6.51, 2.44, 0.19],
    ],
    moon: [
      [0.51, -1.68, 0.34],
      [2.35, -1.77, 0.44],
      [2.74, 0.81, 0.24],
      [0.24, 1.47, 0.224],
    ],
    bamboo: [
      [0.78, -1.75, 0.48],
      [1.32, -1.25, 0.39],
      [2.03, -1.79, 0.57],
      [3.67, -1.82, 0.32],
      [5.49, 1.84, 0.46],
      [6.65, 1.46, 0.38],
      [0.65, 0.43, 0.251],
    ],
    dawn: [
      [0.52, -1.6, 0.47],
      [1.25, -2.1, 0.38],
      [0.37, 1.49, 0.27],
    ],
    hill: [
      [2, 1.87, 0.42],
      [0.43, -1.63, 0.37],
      [2.16, -1.17, 0.23],
    ],
  }
  for (const [x, z, r] of groups[b.id]) {
    rock(x, z, r * 0.855)
    bush(x + r * 0.36, z + r * 0.37, r)
    fern(x - r * 0.36, z + r * 0.55, 0.011, r * 0.67, 17)
    for (let i = 0; i < 4; i++) rock(x + r * rng(-1, 1), z + r * rng(-1, 1), r * rng(0.12, 0.37))
    const color = flowerColors[Math.floor(rng(0, flowerColors.length))]
    for (let i = 0; i < 12; i++) {
      const t = i * 0.83 + 1.12,
        offset = r * rng(0.77, 1.64)
      const x0 = x + Math.cos(t) * offset,
        z0 = z + Math.sin(t) * offset
      if (x0 > 0 && x0 < width && Math.abs(z0) < (b.z2 - b.z1) / 2 - 0.02)
        flower(x0, z0, rng(0.56, 1.49), color)
    }
  }
  m.mesh(parent, mat)
}
