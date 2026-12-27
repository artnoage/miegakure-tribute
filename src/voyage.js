import * as T from 'three'
import { group, Model, TAU, tint, blend, between } from './geometry.js'
import { clamp, smooth, mix } from './world.js'
import { glow, ring, shadow } from './light.js'
import { waterY } from './render.js'
import { oval } from './slice.js'
import { lantern } from './belfry.js'
import { koi, slide, cell, channel, same } from './ferry.js'
import { accents } from './architecture.js'

const { brass, gold, ink, red } = accents
const sides = [-1, 1]
const rice = 0xfff5ce,
  fold = 0xedccb1,
  coral = 0xdb3c2a
const mint = 0x9cfff0
function ferry(root, screen) {
  const folds = new Model(),
    hull = new Model(),
    trim = new Model()
  const paper = screen.paint.clone()
  paper.emissive.setHex(0xb09d8d)
  // Each exposed corner has two folded faces, a gold crease, a red lining
  // and a tucked-under tip. The planked seat sits between the high prows.
  for (const s of sides) {
    const tip = [0, 0.641, s * 1.449]
    const keel = [0, -0.846, s * 0.796]
    const crest = [0, 0.298, s * 0.954]
    for (const a of sides) {
      const low = [a * 0.509, -0.779, s * 0.619],
        rail = [a * 0.799, 0.023, s * 0.605],
        lip = [a * 0.461, 0.289, s * 0.978],
        mid = [a * 0.39, -0.342, s * 0.904]
      folds.face([keel, tip, mid], fold)
      folds.face([keel, mid, low], 0xf3cb98)
      folds.face([mid, lip, tip], rice)
      folds.face([mid, lip, rail], 0xffedb5)
      folds.face([mid, rail, low], 0xfff2d3)
      folds.face([rail, lip, crest], 0xd7854e)
      folds.face([crest, lip, tip], 0xffdfa1)
      folds.face([tip, crest, [0, 0.111, s * 0.574]], 0xffe6a8)
      hull.rail([rail, lip, tip], 0.022, brass, 5)
      trim.rail([rail, lip, tip], 0.013, gold, 5)
      hull.rail([tip, mid, low], 0.012, red, 4)
      hull.face([crest, rail, [0, 0.023, s * 0.533]], coral)
    }
    const a = [s * 0.799, 0.023, 0.605],
      b = [s * 0.799, 0.023, -0.605],
      c = [s * 0.509, -0.779, -0.619],
      d = [s * 0.509, -0.779, 0.619],
      e = [s * 0.662, -0.386, 0]
    folds.face([a, b, e], rice)
    folds.face([b, c, e], 0xffdda8)
    folds.face([a, d, e], 0xfed196)
    folds.face([d, c, e], 0xffecc4)
    hull.rail([a, b], 0.025, coral, 6)
    for (const f of [0.09, 0.77, 0.84]) hull.rail([between(a, d, f), between(b, c, f)], 0.015, brass, 5)
    const arc = (r, angle) => [
      s * (0.673 + r * 0.36 * Math.sin(angle)),
      -0.36 + r * Math.sin(angle),
      r * Math.cos(angle),
    ]
    for (const r of [0.151, 0.186]) {
      trim.rail(
        Array.from({ length: 17 }, (_, i) => arc(r, (TAU * i) / 16)),
        0.013,
        gold,
        5,
      )
    }
    hull.rod([s * 0.643, -0.36, 0], [s * 0.681, -0.36, 0], 0.115, 0.115, red, 12)
    hull.disc(0, 0.141, s * 0.943, 0.11, 0.11, 0.154, brass, 8)
  }
  hull.box(0, -0.124, 0, 1.416, 0.271, 1.27, 0x972d2b, 0.14, 0xc8482e)
  for (let i = 0; i < 7; i++) {
    hull.box(0, 0.026, (i - 3) * 0.153, 1.406, 0.041, 0.14, 0xd66a35, 0.031, i % 2 ? 0xe2924b : 0xf2a254)
  }
  hull.disc(0, 0.048, 0, 0.496, 0.496, 0.025, ink, 20)
  hull.disc(0, 0.066, 0, 0.461, 0.461, 0.014, gold, 20)
  hull.disc(0, 0.079, 0, 0.422, 0.422, 0.013, 0x1d7068, 20)
  for (let i = 0; i < 8; i++) {
    const a = (TAU * (i + 0.5)) / 8
    trim.disc(0.348 * Math.cos(a), 0.089, 0.348 * Math.sin(a), 0.041, 0.041, 0.01, 0xffefb5, 4)
  }
  hull.rod([0.64, -0.15, -0.474], [0.77, 1.08, -0.63], 0.033, 0.026, 0x8e452b, 8)
  hull.rod([0.75, 1.069, -0.63], [1.188, 1.072, -0.63], 0.028, 0.018, brass, 8)
  const light = group(root, 1.026, 0.755, -0.63)
  lantern(light, screen.paint, screen.lit, true)
  light.scale.setScalar(0.78)
  folds.mesh(root, paper)
  hull.mesh(root, screen.paint)
  trim.mesh(root, screen.lit, false)
  const shade = shadow(root, 1.96, 2.38, 0.57)
  shade.position.y = waterY + 0.058
  return light
}

// A ribbon of narrowing rings makes the body, fins and split tail. A
// travelling bend runs from the gills to the tips with each swimming stroke.
function spirit(root, k, screen) {
  const m = new Model()
  const amber = k.bit === 1,
    scale = amber ? 0xffaa24 : 0x42ffde,
    fin = amber ? 0xff6818 : 0x00bcd7
  const white = 0xfff9d1
  const sections = [
    [-0.506, 0.023],
    [-0.475, 0.085],
    [-0.328, 0.158],
    [-0.192, 0.191],
    [-0.013, 0.177],
    [0.166, 0.149],
    [0.36, 0.097],
    [0.481, 0.046],
    [0.521, 0.044],
  ]
  const point = (z, r, a) => [Math.cos(a) * r, Math.sin(a) * r * 0.91 + 0.026 * Math.cos(z * 4), z]
  for (let j = 1; j < sections.length; j++) {
    const [z, r] = sections[j - 1],
      [u, q] = sections[j]
    for (let i = 0; i < 14; i++) {
      const a = (TAU * i) / 14,
        b = a + TAU / 14
      const patch =
        ((j === 2 || j === 3) && i > 1 && i < 6) ||
        (j === 5 && i < 4) ||
        (j === 6 && i > 3 && i < 8) ||
        (j === 7 && i > 2 && i < 5)
      const col =
        i > 7
          ? blend(white, scale, 0.17)
          : patch
            ? fin
            : (j === 4 && i > 2 && i < 7) || i === 1
              ? white
              : scale
      m.face(
        [point(z, r, a), point(u, q, a), point(u, q, b), point(z, r, b)],
        tint(col, 0.73 + 0.27 * Math.sin(a)),
      )
    }
  }
  for (const s of sides) {
    const side = s * 0.135
    m.ball(side, 0.055, -0.33, 0.038, 0.042, 0.042, white)
    m.ball(s * 0.153, 0.062, -0.344, 0.029, 0.03, 0.032, 0x191936)
    m.ball(s * 0.162, 0.078, -0.358, 0.012, 0.014, 0.017, 0xffffff, 6, 5)
    m.rail(
      [
        [s * 0.044, -0.032, -0.481],
        [s * 0.133, -0.063, -0.543],
        [s * 0.216, -0.105, -0.485],
      ],
      0.009,
      white,
      5,
    )
    for (const [base, ends] of [
      [
        [s * 0.134, -0.008, -0.144],
        [
          [s * 0.34, 0.031, -0.072],
          [s * 0.4, 0.043, 0.074],
          [s * 0.367, 0.024, 0.153],
          [s * 0.283, -0.039, 0.123],
          [s * 0.148, -0.045, 0.081],
        ],
      ],
      [
        [s * 0.039, 0.011, 0.467],
        [
          [s * 0.117, 0.062, 0.57],
          [s * 0.238, 0.091, 0.738],
          [s * 0.255, 0.121, 0.867],
          [s * 0.117, 0.08, 0.8],
          [0, 0.041, 0.694],
        ],
      ],
    ]) {
      for (let j = 1; j < ends.length; j++)
        m.face([base, ends[j - 1], ends[j]], blend(fin, white, 0.082 + j * 0.121))
      m.rail([base, ...ends.slice(0, 3)], 0.012, white, 5)
    }
  }
  for (let i = 0; i < 4; i++) {
    const z = -0.147 + i * 0.097
    m.face(
      [
        [0, 0.165 - i * 0.013, z],
        [0, 0.238 - i * 0.013, z + 0.172],
        [0, 0.118 - i * 0.016, z + 0.12],
      ],
      blend(fin, white, i * 0.22),
    )
  }
  const fishMat = screen.lit.clone()
  fishMat.onBeforeCompile = (shader) => {
    shader.uniforms.swim = screen.env.time
    shader.vertexShader =
      'uniform float swim;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float tail=smoothstep(-.4,.84,position.z);
      transformed.x+=.23*tail*sin(7.*swim-4.*position.z+${k.bit}.);
      transformed.y+=.038*tail*cos(9.*swim-position.z);
    `,
      )
  }
  fishMat.customProgramCacheKey = () => 'koi' + k.bit
  m.mesh(root, fishMat, false)
  glow(root, scale, 1.61, 0.64)
  const gleam = glow(root, scale, 0.78, 0.68)
  gleam.position.set(0, 0.006, 0.476)
}

// The two open ends of the current are also click targets. A dashed thread
// connects each one to the ferry, making the length of a trip visible.
function beacon(scene, lit) {
  const anchor = group(scene)
  const edge = ring(anchor, 0.472, 0.036, mint, 0.95)
  const inner = ring(anchor, 0.394, 0.012, mint, 0.68)
  const marker = group(anchor),
    m = new Model()
  for (const z of [-0.09, 0.076]) {
    for (const s of sides)
      m.face(
        [
          [s * 0.226, 0, z - 0.103],
          [0, 0, z + 0.126],
          [0, 0, z + 0.028],
          [s * 0.226, 0, z - 0.195],
        ],
        0xffffce,
      )
  }
  m.mesh(marker, lit, false)
  glow(anchor, 0x63ffe5, 1.6, 0.67)

  const gem = new T.OctahedronGeometry(0.043, 0)
  const mat = new T.MeshBasicMaterial({ color: mint })
  const guide = new T.InstancedMesh(gem, mat, 28)
  guide.frustumCulled = false
  scene.add(guide)
  const temp = new T.Object3D()
  return {
    anchor,
    update(u, end, t, dir, highlight, az) {
      anchor.visible = guide.visible = end !== null
      if (!anchor.visible) return
      // Near the far prow a water-level marker can be hidden behind the
      // hull. Move it sideways in X only, never along the sailing axis.
      const si = Math.sin(az),
        co = Math.cos(az)
      const dist = Math.abs(end - u)
      const back = smooth(clamp((-dir * co - 0.42) * 2.1))
      const x =
        dist < cell + 0.01
          ? (back * Math.sign(co) * (si > 0 ? -dir : dir) * Math.max(0, 1.524 - Math.abs(si) * dist)) /
            Math.max(0.5, Math.abs(co))
          : 0
      anchor.position.set(x, waterY + 0.068, end)
      marker.rotation.y = dir < 0 ? Math.PI : 0
      marker.position.z = 0.044 * dir * Math.sin(t * 3.1)
      marker.position.y = 0.024
      edge.scale.setScalar(1 + 0.052 * Math.sin(t * 3.1))
      edge.material.color.setHex(highlight ? gold : mint)
      inner.material.opacity = 0.61 + 0.37 * Math.sin(t * 3.1)
      const n = Math.max(1, Math.floor((Math.abs(u - end) - 1.4) / 0.264))

      guide.count = n
      for (let i = 0; i < n; i++) {
        temp.position.set(
          x * (0.57 + (0.43 * (i + ((t * 0.91) % 1))) / n),
          waterY + 0.052,
          u + dir * 1.02 + (dir * (Math.abs(u - end) - 1.59) * (i + ((t * 0.91) % 1))) / n,
        )
        temp.scale.setScalar(0.78 + 0.36 * Math.sin(i * 0.68 - 4.1 * t))
        temp.updateMatrix()
        guide.setMatrixAt(i, temp.matrix)
      }
      guide.instanceMatrix.needsUpdate = true
    },
  }
}

export function voyage(screen) {
  const boat = group(screen.scene)
  const sailLight = ferry(boat, screen)
  const ripples = Array.from({ length: 3 }, () => ring(screen.scene, 1, 0.009, mint, 0.3))
  const marks = sides.map(() => beacon(screen.scene, screen.lit))
  const fish = koi.map((k) => {
    const model = group(screen.scene)
    spirit(model, k, screen)
    const pool = ring(screen.scene, 0.69, 0.023, k.color, 0.87)
    const gleam = glow(screen.scene, k.color, 2.46, 0.39)
    const waves = ring(screen.scene, 0.78, 0.015, k.color, 0.41)
    return { model, k, pool, gleam, waves }
  })
  const rider = shadow(screen.scene, 0.79, 0.55, 0.57)
  function update(game, t, suggest, az) {
    const { cut, p, aboard, trip, won } = game
    const pos = game.position
    const hit = oval(cut, pos.z, pos.w, 1.14, 1.14)
    const u = cut.depth(pos.z, pos.w)
    screen.env.boat.value.set(0, hit ? u : 90)
    const bob = 0.033 * Math.sin(game.arrived * 2.7)
    boat.visible = !!hit
    if (hit) {
      boat.position.set(0, bob, hit.u)
      boat.scale.setScalar(smooth(clamp(hit.r * 1.74)))
      boat.rotation.x = 0.034 * Math.sin(t * 2.7) + (trip?.dir ?? 0) * 0.113 * Math.sin((trip?.t ?? 0) * TAU)
      boat.rotation.z = 0.025 * Math.sin(t * 1.81)
      sailLight.rotation.z = Math.sin(t * 1.4) * 0.078
    }
    const riderDepth = cut.depth(p.z, p.w)
    rider.visible = !game.dock
    rider.position.set(
      p.x,
      aboard ? 0.102 + bob : Math.abs(p.x - 4.42) < 0.91 && Math.abs(p.z + 1.72) < 0.91 ? 0.142 : 0.087,
      riderDepth,
    )
    for (const [i, r] of ripples.entries()) {
      r.visible = !!hit
      const f = (t * 0.45 + i / 3) % 1
      r.position.set(0, waterY + 0.032, u - (trip?.dir ?? 0) * f * 1.24)
      r.scale.set(0.69 + f * 0.79, 0.94 + f * 1.01, 1)
      r.material.opacity = (trip ? 0.6 : 0.29) * Math.sin(f * Math.PI)
    }
    for (const [i, mark] of marks.entries()) {
      const dir = sides[i]
      const move = aboard && !game.busy ? slide(game.boat, game.axis, dir) : null
      const end = move ? move.stop[channel(game.axis)] * cell : null
      mark.update(u, end, t, dir, move && suggest && same(move.stop, suggest), az)
    }
    for (const { model, k, pool, gleam, waves } of fish) {
      const got = game.fish & k.bit
      const spot = oval(cut, k.z * cell, k.w * cell, 0.91, 0.91)
      const chasing = !!got && !!hit
      pool.visible = gleam.visible = waves.visible = !got && !!spot
      model.visible = got ? chasing || !!won : !!spot
      if (!model.visible) continue
      const leap = clamp(won / 1.76)
      const phase = 2.24 * leap + t * 1.112 + (k.bit === 1 ? Math.PI : 0)
      const side = k.side
      const radius = got ? 0.424 : 0.539
      const pickup = chasing && same(game.boat, k) ? smooth(clamp(game.arrived / 0.79)) : 1
      const f = got ? pickup : 0
      const poolX = side * (k.bit === 1 ? 2.07 : 2.446)
      const x = mix(poolX, side * 1.42, f) + Math.cos(phase) * radius
      const z = (got ? u : spot.u) + Math.sin(phase) * radius * 1.22
      const h = waterY + 0.272 + 0.101 * Math.sin(phase * 2) + Math.sin(Math.PI * pickup) * 1.3
      const lift = smooth(leap)
      model.position.set(
        mix(x, p.x + Math.cos(phase) * 1.083, lift),
        mix(h, 1.35 + 0.33 * Math.cos(phase * 2) + Math.sin(leap * Math.PI) * 1.23, lift),
        mix(z, riderDepth + 0.36 + Math.sin(phase) * 0.628, lift),
      )
      model.rotation.y = -phase + Math.PI
      model.rotation.x = 0.23 * Math.cos(phase * 2) + 0.32 * Math.sin(pickup * TAU)
      model.scale.setScalar(
        (got ? 1 : smooth(clamp(spot.r * 1.83))) * mix(1.03, 0.754, f) * (1 + 0.34 * lift),
      )
      if (!got) {
        const v = (t * 0.56 + k.bit * 0.5) % 1
        pool.position.set(poolX, waterY + 0.063, spot.u)
        gleam.position.copy(pool.position)
        waves.position.copy(pool.position)
        waves.material.opacity = 0.66 * (1 - v)
        waves.scale.setScalar(0.91 + 0.72 * v)
      }
    }
  }
  return { boat, fish, marks, update }
}
