import * as T from 'three'
import { Model, group, TAU, random, blend, tint } from './geometry.js'
import { accents, land } from './architecture.js'
import { sliced, oval } from './slice.js'
import { millTrees, kites, millBeds, millGoal } from './advanced.js'
import { clamp, smooth, span, mix } from './world.js'
import { glow, ring, landing, shadow } from './light.js'
import { cover, lantern, tree, leafMaterial } from './garden.js'
import { paper, shoal } from './pond.js'
import { waterY } from './render.js'
import { paperKite, windmill } from './wind.js'
const { ink, lacquer, brass, gold, jade, ivory } = accents
const sides = [-1, 1]

function footways(rng) {
  const m = new Model()
  for (const bed of millBeds.filter((b) => b.style === 'plank')) {
    const { x1, x2, z1, z2, w1, w2 } = bed
    const cross = w1 * w2 > 0,
      w = (w1 + w2) * 0.5
    const x = (x1 + x2) * 0.5,
      z = (z1 + z2) * 0.5
    const l = cross ? x2 - x1 : z2 - z1,
      d = cross ? z2 - z1 : x2 - x1
    const box = (u, v, h, len, width, dy, c, top = c) =>
      m.box(
        x + (cross ? u : v),
        h,
        z + (cross ? v : u),
        cross ? len : width,
        dy,
        cross ? width : len,
        c,
        0.012,
        top,
      )
    m.width(w, (w2 - w1) / 2)
    box(0, 0, -0.179, l, d, 0.184, ink, brass)
    const n = cross ? 6 : 8
    for (let i = 0; i < n; i++) {
      const u = l * ((i + 0.5) / n - 0.5)
      box(u, 0, -0.064, l / n - 0.011, d, 0.134, lacquer, blend(0xc1471d, 0xf09739, rng(0.02, 0.81)))
      for (const s of sides) box(u, s * (d * 0.5 - 0.183), 0.006, 0.032, 0.036, 0.014, gold)
    }
    for (const s of sides) {
      const v = s * (d * 0.5 - 0.044)
      box(0, v, -0.229, l + 0.13, 0.118, 0.181, lacquer)
      box(0, v, 0.103, l + 0.09, 0.051, 0.056, brass, gold)
      for (const a of sides) {
        box(a * (l / 2 - 0.055), v, -0.27, 0.1, 0.11, 1.058, lacquer)
        box(a * (l / 2 - 0.055), v, 0.245, 0.139, 0.136, 0.078, brass, gold)
      }
    }
  }
  // Alternate stripes when looking down W carry the same season colors
  // as the stops on the slider.
  for (const b of millBeds.filter((bed) => bed.style !== 'plank')) {
    const z = (b.z1 + b.z2) / 2,
      xc = (b.x1 + b.x2) / 2
    for (const s of sides) {
      m.width(s * 2.83, 0.086)
      m.box(xc, 0.004, z, b.x2 - b.x1 - 0.12, 0.009, b.z2 - b.z1 - 0.11, s < 0 ? 0xf9a8b8 : 0xff9f37)
    }
    const center = Math.abs(xc) < 0.5
    for (const s of sides) {
      const z0 = Math.sign(z) * 2.04
      if (!center && Math.sign(xc) === s) continue
      const w = s * Math.sign(z) * 2.73 * (center ? 1 : -1)
      for (let i = 0; i < (center ? 5 : 3); i++) {
        const d = (center ? 1.81 : 1.26) - i * 0.381
        m.width(w, 0.527)
        m.disc(
          xc + s * d,
          0.013,
          z0 + rng(-0.066, 0.066),
          rng(0.205, 0.246),
          rng(0.241, 0.33),
          0.047,
          0x806253,
          7,
          tint(0xffcd86, rng(0.68, 1.04)),
          rng(0, TAU),
          0.243,
          rng,
        )
      }
    }
    if (!center) {
      for (let i = 0; i < 3; i++) {
        m.width(0, 0.655)
        m.disc(
          xc + rng(-0.057, 0.057),
          0.021,
          Math.sign(z) * (0.91 + i * 0.382),
          0.31,
          0.221,
          0.039,
          0x745458,
          7,
          tint(0xffebae, rng(0.67, 0.96)),
          i,
          0.2,
          rng,
        )
      }
    }
  }
  return m
}

function seasonLeaves(env) {
  const material = leafMaterial('maple', env),
    prior = material.onBeforeCompile
  material.customProgramCacheKey = () => 'maple-season'
  material.onBeforeCompile = (shader) => {
    prior(shader)
    shader.uniforms.season = env.season
    shader.vertexShader =
      'uniform float season;\n' +
      shader.vertexShader.replace(
        '#include <color_vertex>',
        `
      #include <color_vertex>
      float f=smoothstep(.04,1.1,color.r)*.61+.39*smoothstep(.004,.34,color.g);
      vec3 summer=mix(vec3(.021,.123,.052),vec3(.39,.61,.038),f*f);
      vec3 blossom=mix(vec3(.897,.135,.312),vec3(1.,.952,.845),f);
      vColor.rgb=mix(mix(summer,blossom,max(0.,-season)),color,max(0.,season));
    `,
      )
  }
  material.emissive.setHex(0x171006)
  return material
}
function wind(screen, rng) {
  const { scene, env } = screen
  const mesh = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial(), 133)
  const dot = new T.Object3D()
  const leaves = Array.from({ length: mesh.count }, () => [
    rng(0, 22),
    rng(-8, 8),
    rng(0, 1),
    rng(0.014, 0.047),
  ])
  mesh.frustumCulled = false
  scene.add(mesh)
  const spring = new T.Color(0xff7691),
    fall = new T.Color(0xff6818),
    summer = new T.Color(0xffdc57),
    c = new T.Color()
  return (time) => {
    const f = env.season.value
    c.copy(summer).lerp(f > 0 ? fall : spring, Math.abs(f))
    for (const [i, [x, z, a, r]] of leaves.entries()) {
      const y = 1 - ((time * 0.13 + a) % 1)
      const phase = time * 2.71 + x
      dot.position.set(
        ((x + 1.23 * time + 0.39 * Math.sin(phase * 0.63)) % 22) - 11,
        y * 4.74 - 0.86,
        z + 0.421 * Math.sin(phase * 0.65),
      )
      dot.rotation.set(phase, -phase * 0.69, phase * 0.24)
      dot.scale.set(r * 0.64, r * 1.52, r * 0.26)
      dot.updateMatrix()
      mesh.setMatrixAt(i, dot.matrix)
      mesh.setColorAt(i, i % 3 ? c : summer)
    }
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
  }
}
function pool(screen, rng) {
  const lights = []
  for (const s of sides) {
    for (const [x, z, r] of [
      [6.5, -2.36, 1.31],
      [6.62, 2.38, 0.95],
      [3.17, 4.27, 1.2],
      [1.631, 4.92, 0.8],
      [5.01, -4.12, 1.056],
    ]) {
      const g = group(screen.scene, s * x, waterY, z)
      shoal(g, rng, screen.paint, r > 1.17, 8, r, s < 0)
    }
    for (const [x, z] of [
      [2.56, 0.31],
      [2.43, -0.69],
      [5.42, 4.394],
      [6.972, 0.462],
      [1.16, 5.067],
      [3.18, -4.261],
    ]) {
      const g = group(screen.scene, x * s, waterY, z + rng(-0.12, 0.1))
      paper(g, screen.paint, screen.lit)
      g.rotation.y = rng(0, TAU)
      lights.push(g)
    }
  }
  return (time) => {
    for (const [i, g] of lights.entries()) {
      g.position.y = waterY + 0.079 + 0.037 * Math.sin(time * 1.77 + i)
      g.rotation.x = 0.079 * Math.sin(time * 1.2 + i)
      g.rotation.z = 0.064 * Math.cos(time * 0.9 - i)
    }
  }
}
function medallion(parent, screen) {
  const m = new Model(),
    inlay = new Model()
  m.disc(0, 0.021, 0, 0.802, 0.802, 0.063, ink, 32, brass)
  m.disc(0, 0.052, 0, 0.758, 0.758, 0.014, jade, 32)
  for (let i = 0; i < 16; i++) {
    const a = (TAU * i) / 16
    const point = (angle, d) => [Math.cos(angle) * d, 0.063, Math.sin(angle) * d]
    inlay.face(
      [point(a, 0.358), point(a - 0.138, 0.546), point(a + 0.174, 0.716), point(a + 0.17, 0.557)],
      i % 2 ? gold : ivory,
    )
  }
  m.mesh(parent, screen.paint)
  inlay.mesh(parent, screen.lit, false)
  ring(parent, 0.736, 0.011, gold).position.y = 0.073
}
export function millGarden(screen, game) {
  const { scene, paint, earth, lit, env } = screen,
    rng = random(4278)
  const banks = millBeds.filter((bed) => bed.style !== 'plank')
  const solid = [land(banks), footways(rng)].map((model) => sliced(scene, model, earth))
  const bankside = banks.map((b) => {
    const g = group(scene)
    cover(g, b, rng, paint)
    return { g, b }
  })
  const props = []
  function embed(x, z, rz, rw = 4.23, w = 0) {
    const g = group(scene)
    props.push({ x, z, w, rz, rw, g })
    return g
  }
  const leaves = seasonLeaves(env)
  for (const [x, z, size] of millTrees) {
    const g = group(embed(x, z, 0.81))
    tree(g, 'maple', rng, earth, leaves)
    g.scale.setScalar(size)
    g.rotation.y = x < 0 ? -1.27 : 0.66
  }
  for (const [x, z] of [
    [-1.534, 3.54],
    [-5.48, -1.13],
    [5.498, -1.21],
    [5.371, 2.793],
    [-1.631, -1.391],
    [1.626, -1.328],
  ]) {
    const g = group(embed(x, z, 0.491))
    g.scale.setScalar(0.805)
    lantern(g, paint, lit)
    glow(g, 0xffa430, 1.12, 0.62).position.y = 0.672
  }
  const tower = embed(0, -3.427, 0.778)
  const spin = windmill(tower, screen)
  const pad = landing(screen, { ...millGoal, y: 0, dz: 0.941 }, 0)
  const start = embed(0, 2.45, 0.84)
  medallion(start, screen)
  const take = kites.map(({ x, bit }) => {
    const mount = embed(x, 0, 0.721, 0.82)
    const halo = ring(mount, 0.472, 0.038, bit === 1 ? 0xffdb8b : 0x9ffff6)
    halo.position.y = 0.074
    const token = group(scene)
    const move = paperKite(token, screen, Math.sign(x))
    return { x, bit, mount, token, move, f: 0 }
  })
  const shade = shadow(scene, 1.04, 0.93, 0.56)
  const water = pool(screen, rng),
    air = wind(screen, rng)
  let previous = null,
    last = 0
  function update(time) {
    const { p, cut, won, bits } = game,
      dt = clamp(time - last, 0, 0.065)
    last = time
    env.season.value = (Math.cos(game.amount * Math.PI * 0.5) * p.w) / 3
    if (previous !== cut) {
      for (const obj of solid) obj.update(cut)
      for (const { b, g } of bankside) {
        const hit = span(cut, b.z1, b.z2, b.w1, b.w2)
        g.visible = !!hit
        if (hit) {
          g.position.set(b.x1, 0, (hit[0] + hit[1]) / 2)
          g.scale.z = (hit[1] - hit[0]) / (b.z2 - b.z1)
        }
      }
      for (const { g, x, z, w, rz, rw } of props) {
        const hit = oval(cut, z, w, rz, rw)
        g.visible = !!hit
        if (hit) {
          g.position.set(x, 0, hit.u)
          g.scale.setScalar(smooth(clamp(hit.r * 1.72)))
        }
      }
      previous = cut
    }
    spin(time, bits, won)
    pad.update(cut, p, time)
    pad.g.visible &&= Math.abs(cut.separation(millGoal.z, 0)) < 0.682
    for (const obj of take) {
      const { x, bit, token, mount, move } = obj,
        s = Math.sign(x)
      const caught = !!(bits & bit)
      obj.f = caught ? Math.min(1, obj.f + dt * 0.79) : 0
      mount.children[0].visible = !caught
      token.visible = caught ? tower.visible || obj.f < 1 : mount.visible
      if (!token.visible) continue
      const f = smooth(obj.f),
        v = time * 1.85 + bit
      const flight = clamp(won * 0.62)
      token.position.set(
        mix(x, s * (2.53 + 0.273 * Math.sin(v * 0.41) - flight * 0.38), f),
        mix(1.465, 3.13 + 0.364 * Math.sin(v * 0.5), f) + 0.134 * Math.sin(v) + 1.15 * Math.sin(Math.PI * f),
        mix(mount.position.z, tower.position.z + 0.616 + 0.53 * Math.cos(v * 0.78), f),
      )
      token.scale.setScalar(mix(mount.scale.x * 1.113, tower.scale.x * (0.97 + 0.16 * flight), f))
      move(time + bit * 2.13)
    }
    shade.position.set(p.x, game.y + 0.012, cut.depth(p.z, p.w))
    water(time)
    air(time)
  }
  function pickTarget(close) {
    for (const { x, bit, token, mount } of take) {
      const present = game.slidingSeason ? Math.abs(game.steering) <= 0.655 : mount.visible
      if (game.bits & bit || !present) continue
      const u = game.slidingSeason ? 0 : mount.position.z
      const y = game.slidingSeason ? 1.465 : token.position.y
      if (close(x, y, u, 0.863) || close(x, 0.4, u, 0.548)) return [x, u]
    }
    if (pad.g.visible && close(0, 0.12, pad.g.position.z, 0.732)) return [0, pad.g.position.z]
    if (
      !game.axis &&
      tower.visible &&
      (close(0, 1.457, tower.position.z, 0.914) || close(0, 2.52, tower.position.z + 1, 1.27))
    )
      return [0, millGoal.z]
  }
  return { update, hit: pickTarget, tower, take }
}
