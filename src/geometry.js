import * as T from 'three'
import { mix } from './world.js'

export const TAU = Math.PI * 2
export function random(seed = 37) {
  let s = seed | 0
  return (a = 0, b = 1) => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0
    return mix(a, b, (s >>> 0) / 4294967296)
  }
}
const palette = new Map()
export function tint(key, light = 1) {
  if (typeof key === 'number') {
    if (!palette.has(key)) palette.set(key, new T.Color(key).toArray())
    key = palette.get(key)
  }
  return light === 1 ? key : [key[0] * light, key[1] * light, key[2] * light]
}
export const blend = (a, b, t) => tint(a).map((v, i) => mix(v, tint(b)[i], t))
export const add = (a, b) => a.map((v, i) => v + b[i])
export const sub = (a, b) => a.map((v, i) => v - b[i])
export const scale = (a, s) => a.map((v) => v * s)
export const unit = (a) => scale(a, 1 / (Math.hypot(...a) || 1))
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const between = (a, b, t) => a.map((v, i) => mix(v, b[i], t))

export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent?.add(g)
  return g
}

// Components consist of convex polyhedra. In the garden each one sweeps
// out a solid in W. On the hare and the foliage we keep its 3D surface.
export class Model {
  parts = []
  constructor(w = 0, half = 1.37) {
    this.width(w, half)
  }
  width(w, half) {
    this.lo = w - half
    this.hi = w + half
    return this
  }
  solid(points, faces, color, shade = null) {
    let a = Infinity,
      b = -Infinity
    for (const p of points) {
      a = Math.min(a, p[2])
      b = Math.max(b, p[2])
    }
    this.parts.push({ points, faces, color: tint(color), shade, lo: this.lo, hi: this.hi, a, b })
  }
  face(points, color) {
    this.solid(points, [points.map((_, i) => i)], color)
  }
  loft(a, b, color, top = color, sideShade = 0) {
    const n = a.length,
      fs = [],
      sh = []
    fs.push(
      a.map((_, i) => n - 1 - i),
      b.map((_, i) => n + i),
    )
    sh.push(tint(color, 0.74), tint(top))
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      fs.push([i, j, j + n, i + n])
      sh.push(tint(color, 1 + sideShade * Math.sin(56 * i)))
    }
    this.solid(a.concat(b), fs, color, sh)
  }
  box(x, y, z, dx, dy, dz, color, bevel = 0, top = color, leanX = 0, leanZ = 0) {
    const a = dx / 2,
      b = dz / 2,
      c = Math.min(a * 0.95, b * 0.95, bevel)
    const ring =
      c > 0
        ? [
            [-a + c, -b],
            [a - c, -b],
            [a, -b + c],
            [a, b - c],
            [a - c, b],
            [-a + c, b],
            [-a, b - c],
            [-a, -b + c],
          ]
        : [
            [-a, -b],
            [a, -b],
            [a, b],
            [-a, b],
          ]
    this.loft(
      ring.map(([i, j]) => [x + i, y - dy / 2, z + j]),
      ring.map(([i, j]) => [x + i + leanX, y + dy / 2, z + j + leanZ]),
      color,
      top,
    )
  }
  // An irregular polygonal fieldstone or flattened cylinder.
  disc(x, y, z, rx, rz, h, col, n = 12, top = col, twist = 0, wobble = 0, rng = Math.random, upper = 1) {
    const a = [],
      b = []
    for (let i = 0; i < n; i++) {
      const t = (TAU * i) / n + twist,
        v = 1 + (wobble ? (rng() - 0.5) * wobble : 0)
      const u = rx * Math.cos(t) * v,
        w = rz * Math.sin(t) * v
      a.push([x + u, y - h / 2, z + w])
      b.push([x + u * upper, y + h / 2, z + w * upper])
    }
    this.loft(a, b, col, top, wobble * 0.25)
  }
  // Tapered pole, arbitrary direction.
  rod(a, b, r, s, color, n = 8, shade = 0, offset = 0) {
    const axis = unit(sub(b, a))
    const dx = unit(cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])),
      dy = cross(axis, dx)
    const q = [],
      p = []
    for (let i = 0; i < n; i++) {
      const t = (i * TAU) / n + offset,
        d = add(scale(dx, Math.cos(t)), scale(dy, Math.sin(t)))
      q.push(add(a, scale(d, r)))
      p.push(add(b, scale(d, s)))
    }
    this.loft(q, p, color, color, shade)
  }
  rail(pts, r, col, n = 7, caps = false) {
    for (let i = 1; i < pts.length; i++) {
      this.rod(pts[i - 1], pts[i], r, r, col, n)
      if (caps && i < pts.length - 1) this.ball(...pts[i], r, r, r, col, n, 4)
    }
  }
  ball(x, y, z, rx, ry, rz, col, n = 9, m = 6, rot = 0, irregular = 0, rng = Math.random) {
    const points = [],
      faces = [],
      sh = []
    for (let i = 0; i <= m; i++) {
      const a = (i / m - 0.5) * Math.PI
      for (let j = 0; j < n; j++) {
        const b = (TAU * j) / n + rot,
          k = 1 + (irregular ? (rng() - 0.5) * irregular : 0)
        points.push([
          x + rx * k * Math.cos(a) * Math.cos(b),
          y + ry * k * Math.sin(a),
          z + rz * k * Math.cos(a) * Math.sin(b),
        ])
        if (i > 0) {
          const h = (i - 1) * n + j,
            l = (i - 1) * n + ((j + 1) % n)
          faces.push(i === 1 ? [h, h + n, l + n] : i === m ? [h, h + n, l] : [h, h + n, l + n, l])
          sh.push(tint(col, 1 + Math.sin(j * 957 + i * 527) * irregular * 0.45))
        }
      }
    }
    this.solid(points, faces, col, sh)
  }
  // Arc on a vertical wall, with a square-section moulding.
  arch(x, y, z, r, thick, depth, col, a = 0, b = TAU, n = 48) {
    const row = (t) =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([dr, dz]) => [
        x + (r + (dr * thick) / 2) * Math.cos(t),
        y + (r + (dr * thick) / 2) * Math.sin(t),
        z + (dz * depth) / 2,
      ])
    for (let i = 0; i < n; i++) this.loft(row(mix(a, b, i / n)), row(mix(a, b, (i + 1) / n)), col)
  }
  geometry() {
    const out = new Triangles()
    for (const { points, faces, color, shade } of this.parts) {
      for (let i = 0; i < faces.length; i++) {
        const f = faces[i]
        for (let j = 2; j < f.length; j++)
          out.tri(points[f[0]], points[f[j - 1]], points[f[j]], shade?.[i] || color)
      }
    }
    return out.finish()
  }
  mesh(parent, mat, shadow = true) {
    const mesh = new T.Mesh(this.geometry(), mat)
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
}

// Reuse the GPU buffers through a turn. Positions and colors are unindexed:
// facets shade independently and every fresh cut has its own cap triangles.
export class Triangles {
  constructor(dynamic = false) {
    this.geo = new T.BufferGeometry()
    this.dynamic = dynamic
    this.pos = new Float32Array(9216)
    this.col = new Float32Array(9216)
    this.end = 0
  }
  tri(a, b, c, k) {
    let i = this.end
    if (i + 9 > this.pos.length) {
      const p = new Float32Array(this.pos.length * 2),
        o = new Float32Array(this.pos.length * 2)
      p.set(this.pos)
      o.set(this.col)
      this.pos = p
      this.col = o
    }
    const p = this.pos,
      o = this.col
    p[i] = a[0]
    p[i + 1] = a[1]
    p[i + 2] = a[2]
    p[i + 3] = b[0]
    p[i + 4] = b[1]
    p[i + 5] = b[2]
    p[i + 6] = c[0]
    p[i + 7] = c[1]
    p[i + 8] = c[2]
    o[i] = o[i + 3] = o[i + 6] = k[0]
    o[i + 1] = o[i + 4] = o[i + 7] = k[1]
    o[i + 2] = o[i + 5] = o[i + 8] = k[2]
    this.end = i + 9
  }
  finish() {
    const g = this.geo
    if (g.attributes.position?.array !== this.pos) {
      if (g.attributes.position) g.dispose()
      for (const [key, data] of [
        ['position', this.pos],
        ['color', this.col],
      ]) {
        const a = new T.BufferAttribute(this.dynamic ? data : data.slice(0, this.end), 3)
        if (this.dynamic) a.setUsage(T.DynamicDrawUsage)
        g.setAttribute(key, a)
      }
    } else
      for (const a of Object.values(g.attributes)) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, this.end)
        a.needsUpdate = true
      }
    g.setDrawRange(0, this.end / 3)
    if (this.dynamic) g.boundingSphere = new T.Sphere(new T.Vector3(), 22)
    return g
  }
}
