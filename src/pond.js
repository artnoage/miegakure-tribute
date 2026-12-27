import * as T from 'three'
import { Model, TAU, random, group, tint, blend, add, between } from './geometry.js'
import { clamp, smooth } from './world.js'
import { oval } from './slice.js'
import { glow, ring } from './light.js'
import { leafPrint } from './garden.js'
import { waterY } from './render.js'

// An open pad has a radial notch and a gently raised rim.
function pad(m, x, y, z, r, phi, rng) {
  const c = blend(0x1e6650, 0x829a44, rng())
  const n = 19
  const p = (a, d, h) => [x + r * d * Math.cos(a), y + h, z + r * d * Math.sin(a)]
  for (let j = 0; j < n; j++) {
    const a = phi + (j * (TAU - 0.35)) / n,
      b = phi + ((j + 1) * (TAU - 0.35)) / n
    const h = 0.01 + 0.016 * Math.cos(a * 4)
    m.face([p(a, 0, 0), p(a, 1, h), p(b, 1, 0.01 + 0.016 * Math.cos(b * 4))], tint(c, rng(0.91, 1.12)))
    if (j % 2) m.face([p(a, 0, 0.006), p(a, 0.89, h + 0.006), p(a + 0.043, 0.75, h + 0.006)], tint(c, 1.19))
  }
}

function lotus(m, x, y, z, r, white) {
  const C = white ? 0xffead0 : 0xff9fbb,
    B = white ? 0xffcc79 : 0xd54d78
  for (let j = 0; j < 20; j++) {
    const a = j * 2.39,
      k = j / 20,
      reach = r * (1.12 - k * 0.78),
      h = r * (0.53 + k * 0.65)
    const p = (t, w, v) => [
      x + t * reach * Math.cos(a) - w * r * Math.sin(a),
      y + v * h,
      z + t * reach * Math.sin(a) + w * r * Math.cos(a),
    ]
    const base = p(0.14, 0, 0.073),
      top = p(1, 0, 1),
      middle = p(0.57, 0, 0.274)
    for (const s of [-1, 1]) {
      const flank = p(0.64, s * 0.236, 0.45)
      m.face([base, middle, flank], blend(B, C, k))
      m.face([middle, flank, top], blend(C, 0xfff9e9, k))
    }
  }
  m.ball(x, y + 0.376 * r, z, r * 0.37, r * 0.35, r * 0.37, 0xffaf29, 9, 5)
}

export function shoal(parent, rng, mat, rocks, n, rad, white) {
  const m = new Model()
  const spots = []
  for (let i = 0; i < n; i++) {
    let r = rng(0.11, 0.318),
      x,
      z
    for (let k = 0; k < 14; k++) {
      const a = rng(0, TAU),
        d = rad * Math.sqrt(rng())
      x = d * Math.cos(a)
      z = d * Math.sin(a) * 0.67
      if (spots.every(([u, v, q]) => Math.hypot(u - x, v - z) > r + q - 0.04)) break
      if (k === 13) r = 0
    }
    if (!r) continue
    spots.push([x, z, r])
    pad(m, x, 0.022 + rng(0.006, 0.018), z, r, rng(0, TAU), rng)
    if (i === 0 || (i === 3 && rad > 1.24)) lotus(m, x, 0.039, z, Math.max(0.112, 0.76 * r), white)
  }
  if (rocks) {
    for (let i = 0; i < 6; i++) {
      const t = i * 2.4,
        r = i === 0 ? 0.37 : rng(0.082, 0.209),
        d = i === 0 ? 0 : rng(0.28, 0.65)
      m.ball(
        Math.cos(t) * d,
        -0.04,
        Math.sin(t) * d,
        r,
        r * rng(0.74, 1.6),
        r * 0.92,
        blend(0x334753, 0x717467, rng(0.09, 0.83)),
        7,
        5,
        t,
        0.34,
        rng,
      )
    }
    for (let i = 0; i < 39; i++) {
      const t = i * 2.399,
        x = 0.35 * Math.cos(t),
        z = 0.32 * Math.sin(t)
      const tip = [x * 1.52 + rng(-0.17, 0.17), rng(0.22, 0.74), z * 1.61]
      m.face([[x - 0.036, 0, z], [x + 0.038, 0, z + 0.023], tip], blend(0x2a713c, 0xa0ae4f, rng()))
      if (i % 6 === 0) m.rod(between([x, 0, z], tip, 0.9), add(tip, [0, 0.09, 0]), 0.023, 0.022, 0xa96928, 6)
    }
  }
  m.mesh(parent, mat)
}

export function paper(parent, paint, lit) {
  const m = new Model(),
    b = new Model()
  const ivory = 0xffecad,
    vermilion = 0xc44624
  m.box(0, 0.032, 0, 0.388, 0.064, 0.388, 0x71322b, 0.021, vermilion)
  for (const a of [-1, 1])
    for (const d of [-1, 1]) {
      m.box(0.134 * a, 0.191, 0.134 * d, 0.019, 0.283, 0.019, vermilion)
    }
  m.box(0, 0.341, 0, 0.308, 0.038, 0.308, vermilion, 0.009)
  b.box(0, 0.183, 0, 0.264, 0.316, 0.264, ivory, 0.015)
  for (const side of [-1, 1]) m.disc(0, 0.18, 0.135 * side, 0.02, 0.012, 0.104, 0xffaa4b, 5)
  m.mesh(parent, paint, false)
  b.mesh(parent, lit, false)
  glow(parent, 0xff7c1d, 1.45, 0.99).position.y = 0.186
}

export function pond(screen) {
  const { scene, paint, lit, earth } = screen,
    rng = random(88611)
  const clumps = [
    // center X,Z,W, spread, pads, stones
    [-6.28, -0.35, 0, 1.3, 18, true],
    [-6.64, 1.42, 0, 0.79, 8, false],
    [-2.56, 3.54, 0, 0.84, 8, false],
    [0.67, 3.42, 0, 0.71, 6, false],
    [5.36, 2.77, 0, 1.18, 13, true],
    [6.68, 1.78, 0, 0.75, 5, false],
    [3.05, -3.39, 0, 0.85, 6, false],
    [2.43, -1.23, 0, 0.5, 5, false],
    [-4.18, -3.34, -4, 1.02, 13, true],
    [-0.3, 3.21, -4, 1.05, 10, false],
    [-6.36, 0.71, -4, 0.79, 7, true],
    [2.22, 0.05, -4, 0.97, 9, true],
    [-1.98, -0.84, 4, 0.93, 10, false],
    [0.26, 3.12, 4, 0.62, 6, false],
    [6.69, -1.36, 4, 1.04, 10, true],
    [2.83, 1.32, 4, 0.9, 8, false],
    [3.85, -3.31, 4, 0.86, 8, false],
    [-1.86, 0.8, 5.75, 0.83, 9, true],
    [5.8, -1.41, 5.88, 0.75, 7, false],
    [-3.02, 1.36, -5.91, 0.73, 8, false],
    [1.93, -1.41, -5.79, 0.65, 6, false],
  ].map(([x, z, w, rad, n, rocks]) => {
    const g = group(scene)
    shoal(g, rng, earth, rocks, n, rad, w < 0 || rng() < 0.23)
    const ripple = ring(g, 0.81, 0.016, 0xe6ffff, 0.34)
    ripple.position.y = 0.015
    return { g, ripple, x, z, w, rad, n, phase: rng() }
  })
  const lanterns = [
    [-6.66, -1.35],
    [-6.64, 2.59],
    [2.47, 1.26],
    [3.54, 0.8],
    [2.88, -1.68],
    [0.5, -3.54],
    [-3.73, 3.42],
    [-0.91, 4.35],
  ].map(([x, z]) => {
    const g = group(scene)
    paper(g, paint, lit)
    g.rotation.y = rng(0, TAU)
    return { g, x, z, phase: rng(0, TAU) }
  })
  const floating = Array.from({ length: 13 }, () => {
    const g = group(scene)
    paper(g, paint, lit)
    return { g, x: rng(1.5, 10), z: rng(-5.4, -2.97), v: rng(0.137, 0.202), phase: rng(0, TAU) }
  })
  return {
    update(time, cut, win) {
      for (const { g, x, z, w, ripple, rad, phase } of clumps) {
        const hit = oval(cut, z, w, rad + 0.41, w === 0 ? 1.62 : 1.75)
        g.visible = !!hit
        if (!hit) continue
        const t = (time * 0.25 + phase) % 1
        g.position.set(x, waterY + 0.008, hit.u)
        g.scale.setScalar(smooth(clamp(hit.r * 1.45)))
        g.rotation.y = 0.041 * Math.sin(time * 0.49 + phase)
        ripple.scale.setScalar(t * rad * 1.67 + 0.12)
        ripple.material.opacity = 0.29 * Math.sin(Math.PI * t)
      }
      for (const { g, x, z, phase } of lanterns) {
        const hit = oval(cut, z, -4, 0.41, 1.47)
        g.visible = !!hit
        if (!hit) continue
        g.scale.setScalar(hit.r)
        g.position.set(
          x + 0.068 * Math.cos(time * 0.343 + phase),
          waterY + 0.019 + 0.02 * Math.sin(time * 1.8 + phase),
          hit.u,
        )
        g.rotation.z = 0.046 * Math.sin(time * 1.56 + phase)
      }
      for (const { g, x, z, phase, v } of floating) {
        g.visible = win > 1.4
        if (!g.visible) continue
        const t = ((win - 1.42) * v + phase / TAU) % 1
        g.position.set(x + 0.56 * Math.sin(phase + t * 2.77), -0.69 + 8 * t, z - 0.17 * t)
        g.rotation.set(0.16 * Math.sin(phase + t * 5), t * 1.125 + phase, 0.108 * Math.sin(phase + t * 8))
        g.scale.setScalar(smooth(clamp((win - 1.4) * 0.68)) * Math.sin(Math.PI * t) * 0.82)
      }
    },
  }
}

// A single instanced draw carries the leaves on the breeze. The little
// lights congregate in the shade of the bamboo and scatter at sunrise.
export function breeze(screen) {
  const rng = random(3571),
    temp = new T.Object3D(),
    motemap = leafPrint('maple')
  const leaves = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      side: T.DoubleSide,
      map: motemap,
      alphaTest: 0.47,
    }),
    66,
  )
  const seeds = []
  for (let i = 0; i < leaves.count; i++) {
    seeds.push([rng(), rng(-2.87, 2.63), rng(0.084, 0.195), rng(0.093, 0.179)])
    const col = i % 3 === 0 ? 0xffd24b : i % 3 === 1 ? 0xf98629 : 0xe5400f
    leaves.setColorAt(i, new T.Color(col))
  }
  leaves.frustumCulled = false
  const blossom = leaves.clone()
  blossom.material = leaves.material.clone()
  blossom.material.map = leafPrint('cherry')
  blossom.instanceColor = null
  blossom.material.color.setHex(0xffdae1)
  screen.scene.add(leaves, blossom)

  const stars = new T.InstancedMesh(
    new T.OctahedronGeometry(0.026, 0),
    new T.MeshBasicMaterial({
      color: 0xffe691,
      transparent: true,
      opacity: 0.91,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    170,
  )
  stars.frustumCulled = false
  screen.scene.add(stars)
  const starParams = Array.from({ length: stars.count }, () => [
    rng(-6.47, 6.52),
    rng(-3.23, 3.31),
    rng(),
    rng(0, TAU),
  ])
  function update(time, cut, won) {
    for (const [mesh, x, z, w] of [
      [leaves, -4.71, -1.31, 0],
      [blossom, -0.83, -1.62, 4],
    ]) {
      const hit = oval(cut, z, w, 1.51, 1.64)
      mesh.visible = !!hit
      if (!hit) continue
      for (let i = 0; i < mesh.count; i++) {
        const [phase, d, size, vel] = seeds[i],
          t = (time * vel + phase) % 1
        const u = (t - 0.5) * 8 + 2.32 * Math.sin(i * 17)
        temp.position.set(
          x + u,
          3.76 * (1 - t) + 0.25 + 0.14 * Math.cos(i + t * 13),
          hit.u + d + 0.32 * Math.sin(i + t * 7),
        )
        temp.rotation.set(0.72 * Math.sin(i + t * 22), i + t * 7, t * 14 + i)
        temp.scale.setScalar(size * hit.r * Math.sin(t * Math.PI) * 0.79)
        temp.updateMatrix()
        mesh.setMatrixAt(i, temp.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    }
    const night = screen.env.night.value
    for (let i = 0; i < stars.count; i++) {
      const [x, z, r, a] = starParams[i],
        t = (time * (0.05 + r * 0.085) + a / TAU) % 1
      const flash = 0.5 + 0.5 * Math.sin(time * 2.04 + a * 9)
      const active = won ? 2 : night > 0.43 ? 1.36 : 0.73
      const y = t * 2.725 - 0.093
      temp.position.set(x + 0.38 * Math.cos(4 * t + a), y, z + 0.27 * Math.sin(time * 0.7 + a))
      temp.scale.set(0.7, 1.23, 0.7).multiplyScalar((0.12 + flash * 0.99) * Math.sin(t * Math.PI) * active)
      temp.rotation.set(0, time + a, 0.27)
      temp.updateMatrix()
      stars.setMatrixAt(i, temp.matrix)
    }
    stars.instanceMatrix.needsUpdate = true
  }
  return { update }
}
