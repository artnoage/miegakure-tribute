import * as T from 'three'
import { Model, group, TAU, random, tint, blend, add } from './geometry.js'
import { shadow, glow, ring } from './light.js'
import { accents } from './architecture.js'
import { waterY } from './render.js'
import { clamp } from './world.js'
import { stars, shore, nearestOnThread } from './loom.js'
import { lantern } from './belfry.js'

const { gold, brass, ink, ivory } = accents
const sides = [-1, 1]
const bronze = 0x9c532c,
  navy = 0x1e2044
function radial(a, r, y) {
  return [r * Math.cos(a), y, r * Math.sin(a)]
}
function star(m, center, n, r, h, col, minor = 0.38, angle = 0) {
  const pt = (i) => add(center, radial(angle + (Math.PI * i) / n, r * (i % 2 ? minor : 1), 0))
  const tip = add(center, [0, h, 0])
  for (let i = 0; i < 2 * n; i++) m.face([pt(i), tip, pt(i + 1)], tint(col, i % 2 ? 0.59 : 1.04))
}
function base(screen, parent, index, rng) {
  const { color } = stars[index],
    m = new Model(),
    line = new Model()
  const slab = (y, r, h, c, top = c) => m.disc(0, y, 0, r, r, h, c, 64, top)
  slab(-0.56, 1.71, 0.974, navy)
  // The cut has an inlaid brass compass rose and a ring of stone voussoirs.
  for (let i = 0; i < 32; i++) {
    const a = (TAU * i) / 32
    const l = radial(a - 0.094, 1.815, -0.27),
      r = radial(a + 0.094, 1.815, -0.27)
    const p = [l, r, radial(a + 0.094, 1.546, -0.27), radial(a - 0.094, 1.546, -0.27)]
    const d = rng(0.59, 1.04)
    const stone = blend(0x15122e, 0x346177, rng(0.12, 0.88))
    m.loft(
      p.map(([x, y, z]) => [x, y - d, z]),
      p,
      stone,
      tint(stone, 1.7),
      0.26,
    )
    if (i % 2 === 0) {
      const xy = (u, h) => radial(u, 1.813, h)
      m.face([xy(a - 0.044, -0.287), xy(a, -0.52), xy(a + 0.044, -0.287)], brass)
      line.face([xy(a - 0.022, -0.303), xy(a, -0.45), xy(a + 0.022, -0.303)], color)
    }
  }
  slab(-0.256, 1.839, 0.038, bronze, gold)
  slab(-0.148, 1.803, 0.165, 0x224661)
  slab(-0.056, 1.806, 0.038, brass, gold)
  slab(-0.024, 1.741, 0.054, ink, blend(0x174c60, color, 0.076))
  slab(0.006, 1.296, 0.036, bronze, 0xf6bf65)
  slab(0.026, 1.247, 0.018, navy, blend(0x242244, color, 0.058))
  slab(0.038, 0.63, 0.016, brass, 0x535568)
  for (const [r, w] of [
    [1.82, 0.019],
    [1.551, 0.012],
    [1.414, 0.027],
    [1.154, 0.013],
    [0.639, 0.032],
    [0.248, 0.021],
  ]) {
    const c = ring(parent, r, w, r > 1.3 ? color : gold, 0.89)
    c.position.y = r === 1.82 ? -0.054 : 0.052
  }
  star(line, [0, 0.052, 0], 8, 1.076, 0.016, 0xe7a857, 0.186)
  star(line, [0, 0.059, 0], 8, 0.792, 0.016, ivory, 0.282, Math.PI / 8)
  for (let i = 0; i < 64; i++) {
    const a = (TAU * i) / 64
    const p = (angle, r) => radial(angle, r, 0.055)
    const r = i % 8 ? 1.57 : 1.422
    line.face(
      [p(a - 0.009, 1.694), p(a - 0.012, r), p(a + 0.012, r), p(a + 0.009, 1.694)],
      i % 8 ? gold : ivory,
    )
    if (i % 4 === 0) {
      star(line, p(a, 1.345), 4, 0.069, 0.023, color, 0.41, a)
      m.disc(...radial(a, 1.735, 0.017), 0.051, 0.051, 0.056, bronze, 8, gold)
    }
  }
  const plants = [0x31735c, 0x406995, 0xa34261, 0x056d77, 0x643a90]
  for (let i = 0; i < 9; i++) {
    const a = i * 2.39 + index
    const pos = radial(a, 1.636, 0.006)
    for (let j = 0; j < 15; j++) {
      const b = j * 2.399,
        c = rng(0.12, 0.28),
        h = rng(0.086, 0.26)
      m.face(
        [add(pos, radial(b - 1.6, 0.044, 0)), add(pos, radial(b, c, h)), add(pos, radial(b + 1.6, 0.043, 0))],
        blend(plants[index], color, rng(0, 0.307)),
      )
      if (j % 6 === 0) {
        const tip = add(pos, radial(b, c * 0.86, h * 1.14))
        m.rod(pos, tip, 0.008, 0.004, 0x4ea075, 5)
        line.ball(...tip, 0.03, 0.044, 0.03, blend(color, ivory, rng()), 5, 3)
      }
    }
  }
  m.mesh(parent, screen.earth)
  line.mesh(parent, screen.lit, false)
  const wash = ring(parent, 1.811, 0.04, color, 0.82)
  wash.position.y = -0.146
  const halo = glow(parent, color, 2.964, 0.246)
  halo.position.y = 0.12
  const wake = ring(parent, 2.08, 0.012, color, 0.49)
  wake.position.y = waterY + 0.058
  return (time, active) => {
    const t = (time * 0.285 + index * 0.17) % 1
    wake.scale.setScalar(1 + t * 0.28)
    wake.material.opacity = (active ? 0.64 : 0.23) * (1 - t)
    halo.material.opacity = (active ? 0.156 : 0.085) + 0.056 * Math.cos(time * 3 + index)
    wash.material.opacity = active ? 0.98 : 0.39
  }
}

function astrolabe(parent, screen) {
  const g = group(parent, -0.71, 0, -0.974)
  const m = new Model(),
    trim = new Model()
  const y = 1.871
  for (const [h, r, w, c] of [
    [0.092, 0.554, 0.165, ink],
    [0.199, 0.483, 0.052, brass],
    [0.249, 0.43, 0.045, 0x3f785c],
    [0.316, 0.337, 0.091, bronze],
    [0.401, 0.291, 0.07, gold],
    [0.561, 0.213, 0.272, navy],
    [0.737, 0.33, 0.109, brass],
  ]) {
    m.disc(0, h, 0, r, r, w, c, 12, tint(c, 1.41))
  }
  m.arch(0, y, 0, 1.09, 0.127, 0.144, bronze, Math.PI, TAU)
  m.arch(0, y, 0.077, 1.067, 0.041, 0.018, gold, Math.PI, TAU)
  m.rod([-1.187, y, 0], [1.187, y, 0], 0.024, 0.024, brass, 8)
  for (const s of sides) {
    m.ball(1.134 * s, y, 0, 0.104, 0.104, 0.104, gold, 10, 7)
    m.rod([s * 0.251, 0.438, 0], [s * 0.696, 1.063, 0], 0.047, 0.062, brass, 9)
    m.disc(0.462 * s, 0.951, 0, 0.082, 0.082, 0.213, gold, 8)
  }
  m.mesh(g, screen.paint)
  const orbits = []
  for (let i = 0; i < 3; i++) {
    const frame = group(g, 0, y, 0)
    const circ = new Model(),
      inlay = new Model()
    const r = 1 - 0.153 * i
    circ.arch(0, 0, 0, r, i === 1 ? 0.101 : 0.081, 0.082, i === 1 ? 0x337476 : brass, 0, TAU, 64)
    inlay.arch(0, 0, 0.047, r - 0.027, 0.013, 0.012, gold, 0, TAU, 64)
    for (let j = 0; j < 32; j++) {
      const a = (j * TAU) / 32
      const pt = (d) => [d * Math.cos(a), d * Math.sin(a), 0.048]
      inlay.rod(pt(r - 0.014), pt(r + (j % 4 ? 0.023 : 0.072)), 0.01, 0.01, ivory, 4)
      if (j % 8 === 0) circ.ball(...pt(r), 0.067, 0.067, 0.067, gold)
    }
    circ.mesh(frame, screen.paint)
    inlay.mesh(frame, screen.lit, false)
    const gem = group(frame, r, 0, 0)
    const core = new Model(),
      c = [0xff8e47, 0x86ffff, 0xffcb70][i]
    core.ball(0, 0, 0, 0.086, 0.086, 0.086, c)
    core.mesh(gem, screen.lit, false)
    glow(gem, c, 0.64, 0.64)
    orbits.push(frame)
  }
  const fire = group(g, 0, y, 0)
  trim.ball(0, 0, 0, 0.334, 0.334, 0.334, 0xffc442, 22, 12)
  for (let i = 0; i < 16; i++) {
    const a = (TAU * i) / 16,
      pt = (r) => [Math.cos(a) * r, Math.sin(a) * r, 0]
    trim.rod(pt(0.307), pt(i % 2 ? 0.419 : 0.527), 0.057, 0.001, ivory, 6)
  }
  trim.mesh(fire, screen.lit, false)
  const flame = glow(fire, 0xff912e, 2.89, 0.94)
  glow(fire, 0xffe98b, 1.001, 1.12).position.z = 0.274
  return (time, won) => {
    for (const [i, o] of orbits.entries()) {
      o.rotation.set(
        0.19 + i * 0.623 + 0.22 * Math.sin(time * 0.59 + i),
        0.424 * Math.sin(time * 0.419 + i) + i * 0.58,
        (i % 2 ? -1 : 1) * time * (0.17 + 0.083 * i),
      )
    }
    fire.rotation.z = time * 0.342
    flame.material.opacity = (won ? 1.27 : 0.785) + 0.112 * Math.sin(2 * time)
  }
}
function lunarArch(parent, screen) {
  const g = group(parent, 0.3, 0, -1)
  const m = new Model(),
    trim = new Model()
  m.arch(0, 1.432, 0, 1.11, 0.195, 0.213, 0x215675, 0, TAU, 64)
  for (const s of sides) {
    m.arch(0, 1.432, 0.116 * s, 1.213, 0.051, 0.049, brass, 0, TAU, 64)
    trim.arch(0, 1.432, 0.117 * s, 1.036, 0.022, 0.031, ivory, 0, TAU, 64)
    for (const [h, w, r, c] of [
      [0.077, 0.156, 0.341, ink],
      [0.167, 0.04, 0.282, brass],
      [0.483, 0.566, 0.183, 0x2d6877],
      [0.755, 0.093, 0.226, brass],
    ]) {
      m.disc(s * 0.823, h, 0, r, r, w, c, 8, tint(c, 1.37))
    }
    const l = group(g, s * 1.246, 1.235, 0.028)
    l.scale.setScalar(0.744)
    lantern(l, screen.paint, screen.lit, false)
  }
  // Two arcs sharing a pair of cusps form a solid crescent.
  const center = group(g, 0, 1.56, 0)
  const crescent = new Model()
  for (let i = 0; i < 42; i++) {
    function row(q) {
      const a = 1.235 + q * (TAU - 2.47),
        b = 1.739 + q * (TAU - 3.478)
      const outer = [0.759 * Math.cos(a), 0.759 * Math.sin(a)]
      const inner = [0.373 + 0.729 * Math.cos(b), 0.729 * Math.sin(b)]
      return [
        [...outer, -0.075],
        [...inner, -0.075],
        [...inner, 0.075],
        [...outer, 0.075],
      ]
    }
    crescent.loft(row(i / 42), row((i + 1) / 42), 0xffecb2)
  }
  crescent.mesh(center, screen.lit, false)
  glow(center, 0xffbb4a, 3.456, 0.726)
  const needle = group(center, 0.302, 0, 0.098)
  const jewel = new Model()
  star(jewel, [0, 0, 0], 5, 0.249, 0.073, 0xc0fcff, 0.436)
  jewel.mesh(needle, screen.lit, false)
  needle.rotation.x = 1.57
  glow(needle, 0x64d6ff, 0.767, 0.92)
  m.mesh(g, screen.paint)
  trim.mesh(g, screen.lit, false)
  center.rotation.z = 0.659
  return (time) => {
    center.position.y = 1.576 + 0.061 * Math.cos(time * 1.688)
    needle.rotation.y = time * 0.43
  }
}
function blossom(parent, screen, index) {
  const { color } = stars[index]
  const g = group(parent, 0, 0.031, -1.167)
  const stem = new Model(),
    trim = new Model()
  const etch = [0, 0, 5, 3, 7][index]
  for (let j = 0; j < 3; j++) {
    const r = 0.429 - 0.071 * j
    stem.disc(0, 0.083 + j * 0.146, 0, r, r, 0.169, [ink, bronze, gold][j], 8)
  }
  for (const s of sides) {
    stem.arch(
      0,
      1.521,
      0,
      1.017,
      0.087,
      0.109,
      brass,
      s > 0 ? -Math.PI / 2 : -Math.PI * 0.912,
      s > 0 ? -0.093 * Math.PI : -0.5 * Math.PI,
      24,
    )
    for (let i = 0; i < 5; i++) {
      const p = [s * (0.437 + 0.176 * i), 0.087, 0],
        q = [s * (0.485 + 0.174 * i), 0.29 + 0.111 * i, 0]
      stem.rod(p, q, 0.149, 0.087, blend(0x175970, color, 0.193), 5)
      trim.rod(q, add(q, [s * 0.042, 0.213, 0]), 0.084, 0.001, color, 5)
    }
  }
  const jewel = group(g, 0, 1.59, 0)
  const facets = new Model()
  for (let i = 0; i < etch; i++) {
    const a = (TAU * i) / etch
    const pt = (delta, r, h) => radial(a + delta, r, h)
    const center = pt(0, 0.157, 0.046)
    for (const s of sides) {
      const edge = pt((s * 1.343) / etch, 0.747, 0.133),
        tip = pt(0, 1.149, 0.021)
      const ridge = pt(0, 0.684, 0.436)
      facets.face([center, ridge, edge], blend(color, ivory, s > 0 ? 0.47 : 0.127))
      facets.face([edge, ridge, tip], tint(color, s > 0 ? 0.98 : 0.57))
      facets.face([center, edge, pt((s * Math.PI) / etch, 0.42, 0.012)], tint(color, 0.462))
      facets.rail([center, edge, tip], 0.015, gold, 5)
    }
  }
  facets.ball(0, 0.299, 0, 0.276, 0.277, 0.276, 0xffe499, 8, 5)
  facets.mesh(jewel, screen.lit, false)
  glow(jewel, color, 3.819, 0.724)
  stem.mesh(g, screen.paint)
  trim.mesh(g, screen.lit, false)
  return (time) => {
    jewel.rotation.x = 1.262 + 0.123 * Math.sin(time * 1.423)
    jewel.rotation.y = time * 0.183 + index
    jewel.position.y = 1.609 + 0.141 * Math.cos(time * 1.26)
  }
}
function island(screen, index, rng) {
  const g = group(screen.scene)
  const update = base(screen, g, index, rng)
  const ornament =
    index === 0 ? astrolabe(g, screen) : index === 1 ? lunarArch(g, screen) : blossom(g, screen, index)
  const ping = ring(g, 0.686, 0.043, ivory)
  const light = glow(g, stars[index].color, 3.22, 0.74)
  light.position.y = 0.36
  const motes = new Model()
  for (let i = 0; i < 32; i++) {
    const r = rng(0.012, 0.036)
    motes.ball(
      ...radial(rng(0, TAU), rng(0.868, 1.529), rng(0.117, 2.04)),
      r,
      r * 1.4,
      r,
      stars[index].color,
      4,
      3,
    )
  }
  const dust = motes.mesh(g, screen.lit, false)
  return (game, time) => {
    const disc = game.discs[index]
    g.visible = disc.r > 0.015
    if (!g.visible) return
    g.position.set(disc.x, 0, disc.u)
    g.scale.set(disc.r / shore, Math.min(1, disc.r * 0.922), disc.r / shore)
    const target = game.link && game.at !== index && (game.link.a === index || game.link.b === index)
    const pulse = game.flash?.i === index ? clamp(1 - game.flash.time / 1.49) : 0
    const t = (time * 0.656) % 1
    ping.visible = !!(pulse || target)
    ping.position.y = 0.09 + 0.17 * t
    ping.material.opacity = pulse || 1 - t
    ping.scale.setScalar(pulse ? 1 + (1 - pulse) * 1.417 : 0.88 + 0.834 * t)
    light.material.opacity = 0.126 + pulse * 0.624 + (target ? 0.16 + 0.071 * Math.sin(time * 3) : 0)
    dust.rotation.y = time * 0.209
    dust.position.y = 0.071 * Math.sin(1.62 * time)
    update(time, target || game.at === index)
    ornament(time, game.won)
  }
}

// A luminous warp, with pale glass treads as its weft. Length and heading
// are derived from the projections used by the collision controller.
function lightBridge(screen, rng) {
  const g = group(screen.scene)
  const m = new Model()
  const color = 0x9fe5ff
  m.box(0, -0.116, 0, 1.119, 0.171, 1, 0x2963a2, 0.009, 0x2a88a6)
  const glass = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
    side: T.DoubleSide,
  })
  m.mesh(g, glass, false)
  const rail = new Model(),
    planks = new Model()
  for (let j = 0; j < 24; j++) {
    const u = (j + 0.5) / 24 - 0.5
    planks.box(
      0,
      -0.022,
      u,
      1.068,
      0.028,
      0.034,
      0x4ab7c7,
      0.009,
      blend(0x488ba9, 0xc0fbff, rng(0.036, 0.229)),
    )
    for (const s of sides) {
      rail.box(s * 0.514, 0.021, u, 0.054, 0.021, 0.036, color)
      rail.box(s * 0.433, 0.01, u, 0.022, 0.021, 0.029, ivory)
    }
    if (j % 2 === 0) {
      const p = [0, 0.011, u]
      rail.face(
        [add(p, [0, 0, -0.011]), add(p, [0.053, 0, 0]), add(p, [0, 0, 0.011]), add(p, [-0.053, 0, 0])],
        ivory,
      )
    }
  }
  for (const s of sides) {
    rail.box(s * 0.54, 0.008, 0, 0.013, 0.028, 1, ivory)
    rail.box(s * 0.582, -0.151, 0, 0.017, 0.022, 1, 0x45adc1)
  }
  const decking = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.83,
  })
  planks.mesh(g, decking, false)
  const frame = screen.lit.clone()
  rail.mesh(g, frame, false)
  const yarn = []
  for (let i = 0; i < 5; i++) {
    const geom = new T.BufferGeometry()
    const attr = new T.BufferAttribute(new Float32Array(65 * 3), 3)
    geom.setAttribute('position', attr)
    const mat = new T.LineBasicMaterial({
      color: [0x6efafd, 0xffedb5, 0xa0baff, 0x9bf9f9, 0xffbdec][i],
      transparent: true,
      opacity: 0.724,
    })
    const line = new T.Line(geom, mat)
    line.frustumCulled = false
    g.add(line)
    yarn.push(attr)
  }
  const motes = Array.from({ length: 11 }, () => glow(g, ivory, 0.299, 0.79))
  return (game, time) => {
    const e = game.link
    g.visible = !!e
    if (!e) return
    const a = game.discs[e.a],
      b = game.discs[e.b]
    const len = Math.hypot(a.x - b.x, a.u - b.u)
    g.position.set((a.x + b.x) / 2, 0, (a.u + b.u) / 2)
    g.rotation.y = Math.atan2(a.x - b.x, a.u - b.u)
    g.scale.z = len
    const lit = game.bits & e.bit
    frame.color.setRGB(...(lit ? [2.571, 0.87, 0.274] : [1, 1, 1]))
    glass.color.setRGB(...(lit ? [9.12, 0.716, 0.119] : [1, 1, 1]))
    decking.color.setRGB(...(lit ? [7.6, 1.174, 0.136] : [0.83, 1.08, 1.21]))
    for (const [i, attr] of yarn.entries()) {
      for (let j = 0; j < 65; j++) {
        const phase = TAU * (j / 29 + i * 0.117) + time * 1.092
        attr.setXYZ(j, 0.71 * Math.sin(phase), -0.143 + 0.151 * Math.cos(phase * 2), j / 64 - 0.5)
      }
      attr.needsUpdate = true
    }
    for (const [i, sprite] of motes.entries()) {
      const q = (((time * 0.151 + i / 11) % 1) - 0.5) * (game.at === e.a ? -1 : 1)
      sprite.position.set(0.475 * Math.sin(i + time * 0.851), 0.111 + 0.065 * Math.sin(time * 1.872 + i), q)
    }
  }
}
function stardust(screen, rng) {
  const m = new Model()
  const seed = Array.from({ length: 99 }, () => [rng(-12, 12), rng(-11, 11), rng(0.017, 0.089)])
  for (const [x, z, r] of seed) {
    star(m, [x, waterY + 0.052, z], 4, r * 1.61, 0.012, rng() < 0.5 ? 0xc2ecff : 0xffdd8f, 0.235)
  }
  const dust = m.mesh(screen.scene, screen.lit, false)
  const glints = seed
    .filter((_, i) => !(i % 5))
    .map(([x, z, r], i) => {
      const spark = glow(screen.scene, i % 2 ? 0xa4eaff : 0xffcf73, r * 11, 0.871)
      spark.position.set(x, waterY + 0.061, z)
      return spark
    })
  const trails = []
  for (let i = 0; i < 7; i++) {
    const tail = new Model()
    for (let j = 0; j < 47; j++) {
      const r = rng(0.012, 0.049) * (1 - 0.009 * j)
      tail.ball(
        Math.sin(j * 0.47 + i) * (0.28 + j * 0.011),
        -0.049 * j,
        Math.cos(j * 0.47 + i) * (0.28 + j * 0.011),
        r,
        r * 1.41,
        r,
        tint(stars[i % 5].color, 1 - 0.018 * j),
        5,
        3,
      )
    }
    const root = group(screen.scene)
    tail.mesh(root, screen.lit, false)
    glow(root, stars[i % 5].color, 0.836, 0.817)
    trails.push(root)
  }
  return (game, time) => {
    dust.position.y = 0.019 * Math.cos(time * 1.794)
    for (const [i, s] of glints.entries()) s.material.opacity = 0.435 + 0.373 * Math.sin(i + time * 2.52)
    for (const [i, s] of trails.entries()) {
      s.visible = !!game.won
      if (!s.visible) continue
      const a = (i / 7) * TAU + game.won * 0.711
      const start = stars[0]
      const f = clamp((game.won - i * 0.073) * 0.471)
      s.position.set(
        start.x + 1.846 * Math.sin(a),
        -1 + 4.283 * f + 0.363 * Math.cos(i + time),
        start.z + 1.846 * Math.cos(a),
      )
      s.rotation.y = time * 2.476
    }
  }
}
export function observatory(screen, game) {
  const rng = random(83839)
  const banks = stars.map((_, i) => island(screen, i, rng))
  const thread = lightBridge(screen, rng),
    dust = stardust(screen, rng)
  const shade = shadow(screen.scene, 1.087, 0.868, 0.618)
  function update(time) {
    for (const refresh of banks) refresh(game, time)
    shade.position.set(game.p.x, game.y + 0.012, game.depth)
    thread(game, time)
    dust(game, time)
  }
  function hit(close) {
    for (const { i, x, u, r } of game.discs) {
      if (r < 0.121 || i === game.at) continue
      if (close(x, 0.06, u, r * 0.75) || close(x, r * 0.852, u - r * 0.5, 0.636 * r)) return [x, u]
    }
  }
  function onPlane(x, u) {
    if (game.floor(x, u) !== null) return [x, u]
    for (const p of game.discs) {
      const d = Math.hypot(x - p.x, u - p.u)
      if (!p.r || d > p.r + 0.13) continue
      return [p.x, p.u]
    }
    if (game.link) {
      const a = game.discs[game.link.a],
        b = game.discs[game.link.b]
      const q = nearestOnThread(a, b, x, u)
      if (Math.hypot(x - q.x, u - q.u) < 0.734) return [q.x, q.u]
    }
    return null
  }
  return { update, hit, onPlane }
}
