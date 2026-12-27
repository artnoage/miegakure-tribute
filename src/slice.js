import * as T from 'three'
import { Triangles } from './geometry.js'

// A hyperprism is a convex XYZ mesh times [lo, hi] in W. Intersect it
// with z=z0+u cos(a), w=w0+u sin(a). Its two W faces cut the projected
// XYZ mesh with parallel planes. For every clipped edge, a triangle fan
// closes the corresponding cut. At 90 degrees extrude the XY section
// through the W interval directly so there is no division by cos(a).
const meet = (p, q, z) => {
  const t = (z - p[2]) / (q[2] - p[2])
  return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, z]
}
const same = (a, b) => a[0] === b[0] && a[1] === b[1]
function clip(poly, z, dir, cap, color, out) {
  const kept = []
  let p = poly[poly.length - 1],
    prev = (p[2] - z) * dir >= 0,
    first
  for (const q of poly) {
    const next = (q[2] - z) * dir >= 0
    if (next !== prev) {
      const r = meet(p, q, z)
      kept.push(r)
      if (!first) first = r
      else if (cap[0]) {
        if (!same(cap[0], first) && !same(cap[0], r)) out.tri(cap[0], first, r, color)
      } else cap[0] = first
    }
    if (next) kept.push(q)
    p = q
    prev = next
  }
  return kept
}

function crossSection(body, z, out) {
  const { a, b, faces, points, lo, hi, color, shade } = body
  if (z < a || z > b || b === a) return
  let base0, base1
  for (let i = 0; i < faces.length; i++) {
    const f = faces[i]
    let p = points[f[f.length - 1]],
      r = null
    for (const j of f) {
      const q = points[j]
      if (z === b ? p[2] < z !== q[2] < z : p[2] > z !== q[2] > z) {
        const v = meet(p, q, z)
        if (r) {
          const A = [r[0], r[1], lo],
            B = [v[0], v[1], lo],
            C = [r[0], r[1], hi],
            D = [v[0], v[1], hi]
          const col = shade?.[i] || color
          out.tri(A, B, C, col)
          out.tri(C, B, D, col)
          if (base0) {
            if (!same(base0, A) && !same(base0, B)) {
              out.tri(base0, A, B, color)
              out.tri(base1, C, D, color)
            }
          } else {
            base0 = A
            base1 = C
          }
          break
        }
        r = v
      }
      p = q
    }
  }
}

export function project(parts, cut, out) {
  out.end = 0
  const { c, s, z0, w0 } = cut
  for (const body of parts) {
    if (!c) {
      crossSection(body, z0, out)
      continue
    }
    const { lo, hi, a, b, color, points, faces, shade } = body
    if (s === 0 && (w0 < lo || w0 > hi)) continue
    const l = s === 0 ? -Infinity : (lo - w0) / s,
      h = s === 0 ? Infinity : (hi - w0) / s
    if (a >= z0 + h * c || b <= z0 + l * c) continue
    const left = a < z0 + l * c,
      right = b > z0 + h * c,
      capA = [],
      capB = []
    const verts = s === 0 ? points : points.map((p) => [p[0], p[1], (p[2] - z0) / c])
    for (let i = 0; i < faces.length; i++) {
      const f = faces[i],
        k = shade?.[i] || color
      if (!(left || right)) {
        for (let j = 2; j < f.length; j++) out.tri(verts[f[0]], verts[f[j - 1]], verts[f[j]], k)
        continue
      }
      let poly = f.map((j) => verts[j])
      if (left) poly = clip(poly, l, 1, capA, color, out)
      if (right && poly.length) poly = clip(poly, h, -1, capB, color, out)
      for (let j = 2; j < poly.length; j++) out.tri(poly[0], poly[j - 1], poly[j], k)
    }
  }
  return out
}

export function sliced(scene, model, mat, shadow = true) {
  const out = new Triangles(true)
  const mesh = new T.Mesh(out.geo, mat)
  mesh.castShadow = shadow
  mesh.receiveShadow = true
  scene.add(mesh)
  return {
    mesh,
    update(cut) {
      project(model.parts, cut, out).finish()
      mesh.visible = out.end !== 0
    },
  }
}

// Small ornaments use a round support in ZW. This is the exact section
// center and radius of an ellipse. Scale the attached detail into the cut.
export function oval(cut, z, w, rz, rw) {
  const { c, s } = cut
  const dz = z - cut.z0,
    dw = w - cut.w0
  const r2 = rz * rz * s * s + rw * rw * c * c
  const d = dw * c - dz * s,
    q = 1 - (d * d) / r2
  if (q <= 0) return null
  return {
    u: (dz * c * rw * rw + dw * s * rz * rz) / r2,
    r: Math.sqrt(q),
    depth: rz * rw * Math.sqrt(q / r2),
  }
}
