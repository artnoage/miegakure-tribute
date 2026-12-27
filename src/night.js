import * as T from 'three'
import { Model, group, random, TAU, tint, blend, add, between } from './geometry.js'
import { clamp, smooth, span } from './world.js'
import { land, accents } from './architecture.js'
import { tree, Leaves, leafMaterial, lantern as stoneLight, cover } from './garden.js'
import { waterY } from './render.js'
import { oval, sliced } from './slice.js'
import { banks, cell, reefs, wisteria } from './ferry.js'
import { glow, ring } from './light.js'
import { paper, shoal } from './pond.js'
import { belfry, jetties, pavilion, lantern } from './belfry.js'
import { voyage } from './voyage.js'

const { ink, lacquer, brass, gold, jade, red } = accents
const sides = [-1, 1]
const edge = 2.5 * cell
function floweringVine(root, screen, rng) {
  const wood = new Model(),
    leaves = new Leaves(),
    silk = new Leaves()
  // Branches fork into flat shelves. Each flower raceme falls from one
  // of those shelves in a tapering spiral of individually moving petals.
  const path = (pts, size) => {
    for (let i = 1; i < pts.length; i++) {
      const col = blend(0x2e1a33, 0x793f3e, rng(0.08, 0.84))
      wood.rod(pts[i - 1], pts[i], size[i - 1], size[i], col, 8, 0.27)
      if (i !== pts.length - 1) wood.ball(...pts[i], size[i], size[i], size[i], col, 8, 5)
    }
  }
  for (let i = 0; i < 11; i++) {
    const a = (TAU * i) / 11
    path(
      [
        [0.056, 0.53, 0.04],
        [0.43 * Math.cos(a), 0.093, 0.43 * Math.sin(a)],
        [0.81 * Math.cos(a), -0.023, 0.72 * Math.sin(a)],
      ],
      [0.157, 0.092, 0.012],
    )
  }
  const trunk = [
    [0, 0, 0],
    [0.048, 0.61, 0.038],
    [-0.263, 1.128, -0.051],
    [-0.227, 1.71, 0.15],
    [0.157, 2.18, 0.104],
    [0.54, 2.66, -0.196],
    [0.44, 3.15, -0.15],
    [0.724, 3.58, -0.38],
  ]
  path(trunk, [0.33, 0.257, 0.231, 0.209, 0.168, 0.135, 0.08, 0.019])
  for (let j = 0; j < 3; j++) {
    const pts = [],
      radii = []
    for (let i = 0; i < 30; i++) {
      const n = i / 5,
        k = Math.floor(n),
        a = n * 2.7 + j * 2.1
      const r = 0.293 - i * 0.0053
      pts.push(add(between(trunk[k], trunk[k + 1], n - k), [Math.cos(a) * r, 0, Math.sin(a) * r]))
      radii.push(0.063 - i * 0.00175)
    }
    path(pts, radii)
  }
  const clusters = [
    [2, -1.34, 2.76, 0.39, 0.86],
    [2, -0.91, 2.38, -0.88, 0.97],
    [3, -0.17, 3.27, -0.63, 1.19],
    [3, 0.71, 2.86, 1.06, 1.15],
    [4, 1.79, 2.54, 0.22, 0.85],
    [5, 1.62, 3.37, -0.63, 0.88],
    [5, 0.77, 3.82, -0.235, 0.89],
    [4, -0.33, 3.27, 0.77, 0.71],
    [3, -0.97, 3.02, 1.1, 0.64],
    [5, 1.58, 3.02, 0.52, 0.71],
  ]
  for (const [index, x, y, z, r] of clusters) {
    const center = [x, y, z]
    const base = trunk[index],
      fork = add(between(base, center, 0.56), [0, -0.24, 0.05])
    path([base, fork, add(center, [-0.04, -0.18, 0.03]), center], [0.113, 0.087, 0.047, 0.021])
    for (let i = 0; i < 22; i++) {
      const a = i * 2.3999,
        d = r * rng(0.42, 0.91)
      const tip = add(center, [d * Math.cos(a), rng(-0.14, 0.11) - d * 0.143, d * 0.82 * Math.sin(a)])
      path([between(fork, center, rng(0.31, 0.9)), tip], [0.026, 0.009])
      const sun = rng(0.01, 0.89)
      for (let j = 0; j < 22; j++) {
        const theta = j * 2.39,
          rad = r * 0.41 * Math.sqrt(rng()),
          h = rng(-0.09, 0.24) - rad * 0.23
        const c = add(tip, [rad * Math.cos(theta), h, rad * Math.sin(theta)])
        const color =
          j % 4 === 0
            ? blend(0x123a50, 0x409a86, sun)
            : blend(0x672c96, 0xf5c1ef, clamp(0.24 + sun * 0.43 + h * 1.72))
        leaves.add(
          c,
          [rng(-0.87, 0.85), rng(0.55, 1.38), rng(-1, 1)],
          rng(0, TAU),
          rng(0.117, 0.256),
          tint(color, rng(0.76, 1.19)),
        )
      }
      const dx = rng(-0.138, 0.134),
        dz = rng(-0.11, 0.095)
      const len = rng(0.28, 1.23) * (1.09 - 0.32 * (1 - d))
      const q = blend(0x6224c1, 0xc353df, rng(0.21, 0.97))
      const num = Math.floor(len * 30 + 6)
      const point = (t) => add(tip, [dx * t + 0.034 * Math.sin(t * 4.82), -len * t, dz * t])
      wood.rod(tip, point(0.83), 0.011, 0.003, 0x844266, 4)
      for (let j = 0; j < num; j++) {
        const f = j / num,
          theta = j * 2.39,
          width = (1 - f) * 0.079 + 0.018
        const tile = add(point(f), [width * Math.cos(theta), rng(-0.041, 0.039), width * Math.sin(theta)])
        const col = blend(q, 0xffdfff, clamp(0.083 + f * f * 0.83 + rng(-0.09, 0.19)))
        silk.add(
          tile,
          [Math.cos(theta), 0.42, Math.sin(theta)],
          rng(0, 6),
          rng(0.111, 0.198) * (1 - 0.49 * f),
          col,
        )
      }
    }
  }
  wood.mesh(root, screen.earth)
  const leaf = leafMaterial('cherry', screen.env)
  leaf.emissive.setHex(0x160426)
  const flower = leafMaterial('cherry', screen.env)
  flower.emissive.setHex(0x330d54)
  leaves.mesh(root, leaf)
  silk.mesh(root, flower)
  for (const [x, y, z, k] of [
    [-1.42, 1.67, 0.59, 0.78],
    [-0.63, 1.91, 1.21, 0.66],
    [1.08, 1.72, 0.92, 1],
    [1.96, 1.62, -0.06, 0.75],
    [0.56, 2.16, -1.3, 0.96],
  ]) {
    const hanger = group(root, x, y, z)
    lantern(hanger, screen.paint, screen.lit, true)
    hanger.scale.setScalar(k)
    const thread = new Model()
    thread.rod([0, 0.42, 0], [0, 1.135, 0], 0.014, 0.011, ink, 6)
    thread.mesh(hanger, screen.paint)
  }
  const light = new T.PointLight(0xff743e, 3.61, 4.7, 1.38)
  light.position.set(0.66, 1.43, 0.782)
  root.add(light)
}

function reef(parent, screen, rng) {
  const m = new Model(),
    white = new Model()
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4,
      x = i ? Math.cos(a) * rng(0.484, 0.856) : 0,
      z = i ? Math.sin(a) * rng(0.24, 0.572) : 0
    const r = i ? rng(0.18, 0.355) : 0.59
    m.ball(
      x,
      -0.015,
      z,
      r * 1.1,
      r * rng(0.75, 1.36),
      r,
      blend(0x293d5d, 0x847789, rng(0.16, 0.76)),
      7,
      5,
      a,
      0.34,
      rng,
    )
  }
  m.disc(0.04, 0.319, 0, 0.532, 0.409, 0.667, 0x465269, 7, 0x788780, 0.057, 0.27, rng, 0.68)
  m.disc(0.04, 0.644, 0, 0.407, 0.313, 0.088, 0x376768, 7, 0x7d9961, 0.057, 0.29, rng, 0.927)
  for (const s of sides) {
    m.rod([s * 0.698, -0.097, 0.087], [s * 0.748, 0.851, 0.087], 0.068, 0.057, lacquer, 8)
    m.disc(s * 0.746, 0.817, 0.087, 0.071, 0.071, 0.083, brass, 8, gold)
    m.ball(s * 0.746, 0.896, 0.087, 0.047, 0.067, 0.047, red)
  }
  const pts = Array.from({ length: 21 }, (_, i) => {
    const x = i / 10 - 1
    return [x * 0.745, 0.614 + x * x * 0.124, 0.107 + (1 - x * x) * 0.254]
  })
  m.rail(pts, 0.041, 0xe39c42, 8)
  for (let i = 0; i < 21; i++) {
    const [x, y, z] = pts[i]
    m.rod([x - 0.018, y - 0.032, z], [x + 0.013, y + 0.032, z + 0.006], 0.043, 0.038, 0xffc267, 6)
    if (i % 4 === 2) {
      const f = (a, b) => [x + a, y - b, z + 0.04 + b * 0.34]
      white.face([f(-0.043, 0), f(0.025, 0), f(0.095, 0.136), f(0.021, 0.136)], 0xffe6c1)
      white.face([f(0.095, 0.136), f(0.02, 0.111), f(-0.068, 0.243), f(0.014, 0.243)], 0xfff6d2)
    }
  }
  m.mesh(parent, screen.earth)
  white.mesh(parent, screen.lit, false)
  const r = ring(parent, 0.896, 0.013, 0xffac79, 0.367)
  r.position.y = 0.044
  r.scale.y = 0.804
}

function pagoda(root, screen) {
  const m = new Model(),
    trim = new Model()
  for (let i = 0; i < 4; i++) {
    const h = i * 0.617,
      r = 0.724 - 0.117 * i
    m.box(0, h + 0.183, 0, r, 0.379, r, 0x524559, 0.049)
    for (const a of sides)
      for (const b of sides) {
        m.box(a * r * 0.49, h + 0.194, b * r * 0.49, 0.067, 0.318, 0.068, lacquer, 0.012)
        trim.box(a * r * 0.502, h + 0.217, 0, 0.022, 0.19, r * 0.535, 0xffc65c)
        trim.box(0, h + 0.217, b * r * 0.505, r * 0.531, 0.19, 0.021, 0xffc65c)
      }
    m.box(0, h + 0.36, 0, r * 1.56, 0.087, r * 1.56, brass, 0.012, ink)
    // Tiny swept roofs, with a different pitch on each of the four floors.
    for (let n = 0; n < 4; n++) {
      const point = (k, f) => {
        const q = r * (0.875 - 0.54 * f)
        const a = k * q,
          b = q
        return [[a, b, -a, -b][n], h + 0.394 + 0.239 * f + 0.093 * k ** 4 * (1 - f), [b, -a, -b, a][n]]
      }
      for (let j = 0; j < 10; j++) {
        const a = j / 5 - 1,
          b = (j + 1) / 5 - 1
        m.face([point(a, 0), point(b, 0), point(b, 1), point(a, 1)], 0x253850)
        m.rod(point(a, 0), point(a, 1), 0.012, 0.011, j === 0 ? brass : 0x326474, 5)
        m.rod(point(a, 0), point(b, 0), 0.014, 0.014, brass, 5)
        if (j === 0) m.ball(...point(a, 0), 0.027, 0.049, 0.027, gold, 7, 5)
      }
    }
  }
  m.rod([0, 2.45, 0], [0, 2.965, 0], 0.082, 0.006, brass, 8)
  for (let i = 0; i < 4; i++)
    m.disc(0, 2.49 + i * 0.084, 0, 0.135 - i * 0.02, 0.135 - i * 0.02, 0.049, gold, 9)
  m.mesh(root, screen.paint)
  trim.mesh(root, screen.lit, false)
  glow(root, 0xff6e1d, 2.27, 0.55).position.y = 0.936
}
function isle(root, screen, rng, kind) {
  const m = new Model()
  for (let i = 0; i < 11; i++) {
    const a = 2.4 * i,
      r = rng(0.33, 0.664)
    m.ball(
      Math.cos(a) * 0.95,
      -0.024,
      Math.sin(a) * 0.756,
      r,
      r * rng(0.56, 1.22),
      r,
      blend(0x192f4d, 0x6a6774, rng()),
      7,
      6,
      i,
      0.46,
      rng,
    )
  }
  m.disc(0, 0.29, 0, 1.122, 0.88, 0.67, 0x3c465e, 11, 0x397063, 0.04, 0.32, rng, 0.864)
  m.disc(0, 0.621, 0, 1.033, 0.819, 0.13, 0x23505b, 11, 0x619354, 0.04, 0.242, rng, 0.949)
  for (let i = 0; i < 26; i++) {
    const t = i * 2.4,
      r = rng(0.083, 0.218)
    const x = Math.cos(t) * 0.866,
      z = Math.sin(t) * 0.712
    m.ball(x, 0.656, z, r, r * 0.75, r, blend(0x193e44, 0x78a55d, rng()), 7, 4, t, 0.323, rng)
  }
  m.mesh(root, screen.earth)
  const prop = group(root, 0, 0.683, 0)
  if (kind === 'pagoda') pagoda(prop, screen)
  else if (kind === 'lamp') {
    stoneLight(prop, screen.paint, screen.lit, true)
    prop.scale.setScalar(1.43)
    glow(prop, 0x49fffe, 2, 0.61).position.y = 0.621
  } else {
    tree(prop, kind, rng, screen.earth, leafMaterial(kind, screen.env))
    prop.scale.setScalar(kind === 'pine' ? 0.57 : 0.681)
    const hanging = group(root, 0.891, 1.67, 0.23)
    lantern(hanging, screen.paint, screen.lit, false)
    hanging.scale.setScalar(0.81)
  }
  shoal(root, rng, screen.paint, false, 17, 1.9, true)
}

function boundary(scene, paint, lit) {
  const m = new Model(),
    trim = new Model()
  for (const s of sides) {
    for (const a of sides) {
      const x = a * 1.035,
        z = s * edge
      m.disc(x, 0.257, z, 0.083, 0.083, 0.723, ink, 8)
      m.disc(x, 0.55, z, 0.105, 0.105, 0.079, brass, 8, gold)
      m.disc(x, 0.337, z, 0.104, 0.104, 0.056, red, 8)
      m.disc(x, 0.644, z, 0.138, 0.138, 0.062, brass, 8)
      trim.disc(x, 0.771, z, 0.111, 0.111, 0.224, 0xffd477, 8)
      m.disc(x, 0.913, z, 0.192, 0.192, 0.124, 0x284c55, 6, jade, 0, 0, null, 0.289)
      glow(scene, 0xff8529, 1.35, 0.74).position.set(x, 0.76, z)
    }
    const cord = Array.from({ length: 23 }, (_, i) => [
      1.035 * (i / 11 - 1),
      0.115 + 0.365 * (i / 11 - 1) ** 2,
      s * edge,
    ])
    m.rail(cord, 0.024, brass, 6)
    for (let i = 1; i < 22; i += 4) trim.ball(...cord[i], 0.044, 0.056, 0.044, 0xffdb87)
  }
  m.mesh(scene, paint)
  trim.mesh(scene, lit, false)
}

export function nightGarden(screen) {
  const { scene, paint, lit, earth } = screen,
    rng = random(775)
  const models = [land(banks), jetties(), pavilion()].map((m) => sliced(scene, m, earth))
  const props = []
  function embed(x, y, z, w, rz, rw = rz) {
    const g = group(scene)
    props.push({ x, y, z, w, rz, rw, g })
    return g
  }
  const vine = embed(wisteria.x, 0, wisteria.z, 0, 1.02, 1.46)
  floweringVine(vine, screen, rng)
  const pine = embed(5.76, 0, 0.87, 0, 0.73, 1.39)
  tree(pine, 'pine', rng, earth, leafMaterial('pine', screen.env))
  pine.children.forEach((o) => o.scale.setScalar(0.378))
  const grass = banks.map((b) => {
    const g = group(scene)
    cover(g, b, rng, paint)
    return { g, b }
  })
  for (const [x, z, c] of [
    [-5.73, 2.77, true],
    [-3.23, 1.069, false],
    [3.32, 0.81, false],
    [5.61, -3.085, false],
  ]) {
    const g = embed(x, 0, z, 0, 0.52, 1.369)
    stoneLight(g, paint, lit, c)
    glow(g, c ? 0x8befff : 0xff9a22, 1.78, 0.78).position.y = 0.663
  }
  for (const r of reefs) reef(embed(0, waterY, cell * r.z, cell * r.w, 1.08), screen, rng)
  for (const [x, z, w, kind] of [
    [-4.26, -1, -2, 'cherry'],
    [4.64, 1, -1.713, 'pagoda'],
    [4.38, -1, 2, 'maple'],
    [-4.34, 1, 2, 'lamp'],
    [-4.69, -2, 1.1, 'pagoda'],
    [4.66, 2, 0.95, 'cherry'],
    [4.64, -2, -1, 'lamp'],
    [-4.78, 2, -1, 'pine'],
    [4.87, 0, -1, 'pine'],
    [-4.7, 0, 1.16, 'lamp'],
  ])
    isle(embed(x, waterY, z * cell, w * cell, 1.382), screen, rng, kind)
  const fence = group(scene, 0, waterY)
  boundary(fence, paint, lit)
  // Floating lights frame even the outlying cuts, clear of the main channel.
  const flotilla = []
  for (const [x, z, r, rock] of [
    [-6.49, 2.83, 1.32, true],
    [-4.13, 4.35, 1.16, false],
    [3.38, 2.68, 1.32, true],
    [6.02, 1.86, 1.24, false],
    [2.99, -4.73, 0.973, false],
    [-2.8, -3.292, 1.25, true],
    [6.68, -2.631, 0.932, true],
    [-6.72, -1.457, 1.2, false],
  ]) {
    const g = group(scene, x, waterY, z)
    shoal(g, rng, paint, rock, 16, r, true)
  }
  for (const [x, z] of [
    [-2.21, -0.03],
    [-3.912, 4.21],
    [2.716, 1.763],
    [6.47, 1.76],
    [-6.784, 1.93],
    [2.39, -4.175],
    [-2.347, -4.23],
    [4.67, 3.717],
    [-5.369, -3.62],
    [-3.26, 5.16],
    [7.718, -0.07],
    [-6.061, 4.31],
    [3.405, 4.838],
    [-7.128, 3.26],
    [2.376, 3.73],
    [1.751, -5.02],
  ]) {
    const g = group(scene)
    paper(g, paint, lit)
    g.scale.setScalar(rng(0.73, 1.12))
    flotilla.push({ x, z, g, phase: rng(0, TAU) })
  }
  const temple = belfry(screen),
    craft = voyage(screen)
  const stars = new T.InstancedMesh(
    new T.OctahedronGeometry(0.019, 0),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.91,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    310,
  )
  stars.frustumCulled = false
  scene.add(stars)
  const seeds = Array.from({ length: stars.count }, (_, i) => {
    stars.setColorAt(i, new T.Color(i % 4 === 0 ? 0x8cfafa : 0xffdb91))
    return [rng(-7.651, 7.621), rng(-5.539, 5.162), rng(), rng(0, TAU)]
  })
  const temp = new T.Object3D()
  let previous = null
  function update(game, t, suggest, az) {
    const { cut, won } = game
    if (previous !== cut) {
      for (const m of models) m.update(cut)
      for (const { g, b } of grass) {
        const hit = span(cut, b.z1, b.z2, b.w1, b.w2)
        g.visible = !!hit
        if (!hit) continue
        g.position.set(b.x1, 0, (hit[0] + hit[1]) * 0.5)
        g.scale.z = (hit[1] - hit[0]) / (b.z2 - b.z1)
      }
      for (const { x, y, z, w, rz, rw, g } of props) {
        const hit = oval(cut, z, w, rz, rw)
        g.visible = !!hit
        if (!hit) continue
        g.position.set(x, y, hit.u)
        const k = smooth(clamp(hit.r * 1.52))
        g.scale.set(k, k, k * (0.772 + 0.228 * hit.r))
      }
      // The chain spans the full width of the square lake in Z and W.
      const slice = span(cut, -edge, edge, -edge, edge)
      if (slice) {
        fence.position.z = (slice[0] + slice[1]) * 0.5
        fence.scale.z = (slice[1] - slice[0]) / (2 * edge)
      }
      previous = cut
    }
    for (const { x, z, g, phase } of flotilla) {
      g.position.set(
        x + 0.141 * Math.cos(phase + t * 0.473),
        waterY + 0.025 + 0.021 * Math.sin(t * 1.731 + phase),
        z + 0.12 * Math.sin(phase + t * 0.535),
      )
      g.rotation.set(0.046 * Math.sin(phase + t), phase + t * 0.104, 0.049 * Math.cos(t * 1.133 + phase))
    }
    for (const [i, [x, z, r, a]] of seeds.entries()) {
      const v = (t * (0.045 + r * 0.089) + a / TAU) % 1
      const f = won ? smooth(clamp(won * 0.56)) * Math.exp(-Math.max(0, won - 4)) * (i % 2 === 0 ? 1 : 0) : 0
      const size = Math.sin(Math.PI * v) * (0.746 + 0.62 * Math.sin(2.07 * t + a * 7.28)) * (1 + 1.6 * f)
      temp.position.set(
        x + 0.28 * Math.sin(a + v * 5) + (4.42 - x) * f * 0.69,
        waterY + 0.13 + v * (3.25 + 2.68 * f),
        z + 0.24 * Math.cos(a + t * 0.71) - z * f * 0.7,
      )
      temp.scale.set(0.73, 1.433, 0.73).multiplyScalar(size)
      temp.rotation.set(0, t + a, 0.23)
      temp.updateMatrix()
      stars.setMatrixAt(i, temp.matrix)
    }
    stars.instanceMatrix.needsUpdate = true
    temple.update(cut, t, game.fish === 3, won)
    craft.update(game, t, suggest, az)
  }
  return { models, temple, craft, update }
}
