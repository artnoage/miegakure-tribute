import * as T from 'three'
import { Model, group, TAU, random, tint } from './geometry.js'
import { clamp, smooth, span, mix } from './world.js'
import { oval, sliced } from './slice.js'
import { land, accents } from './architecture.js'
import { waterY } from './render.js'
import { shoal, paper } from './pond.js'
import { glow, ring, landing, shadow } from './light.js'
import { cover, tree, lantern, leafMaterial } from './garden.js'
import { torii, sleepingLotus, guardian, foxLantern, butterflies, thanks } from './shrine.js'

const { brass, gold, ink, bronze, lacquer, red } = accents
const sides = [-1, 1]

function footpath(game) {
  const m = new Model(),
    rng = random(248)
  const stone = (x, z, w, rz, rw, rx = 0.28) => {
    m.width(w, rw)
    m.disc(x, 0.015, z, rx, rz, 0.046, 0x948469, 8, tint(0xe4c99b, rng(0.69, 1.142)), rng(0, TAU), 0.292, rng)
  }
  if (game.fox) {
    const { x1, x2, z1, z2, w1, w2 } = game.layout.beds[2]
    const z = (z1 + z2) / 2,
      w = (w1 + w2) / 2
    const width = x2 - x1,
      depth = z2 - z1,
      half = (w2 - w1) / 2
    m.width(w, half)
    m.box(0, -0.17, z, width, 0.145, depth, ink)
    for (let i = 0; i < 8; i++) {
      const x = mix(x1, x2, (i + 0.5) / 8)
      m.box(x, -0.074, z, width / 8 - 0.012, 0.15, depth, bronze, 0.013, tint(0xe88254, rng(0.78, 1.13)))
    }
    for (const s of sides) {
      m.width(w + half * s * 0.921, 0.037)
      m.box(0, 0.204, z, width, 0.069, depth, red)
      m.width(w + half * s * 0.805, 0.014)
      m.box(0, 0.007, z, width, 0.013, depth, gold)
      for (const d of sides) {
        m.width(w + half * s * 0.921, 0.068)
        m.box(0.723 * d, 0.066, z, 0.127, 0.684, depth, lacquer)
        m.box(0.723 * d, 0.424, z, 0.145, 0.116, depth, brass, 0.012, gold)
      }
      for (let j = 0; j < 4; j++) stone(s * (1.927 - j * 0.113), 0.67, -0.921 - 0.42 * j, 0.53, 0.172, 0.236)
    }
    for (const [x, u] of [
      [-2.962, 1.073],
      [-2.677, 0.941],
      [1.934, -0.221],
      [1.791, -0.684],
    ])
      stone(x, u, 0, 0.179, 0.192, 0.213)
  } else {
    for (let j = 0; j < 6; j++) {
      const v = j / 5
      stone(
        mix(-1.704, 0.26, v),
        mix(1.23, 0.322, v) + 0.116 * Math.sin(j * 1.52),
        0,
        0.227,
        0.268,
        rng(0.21, 0.291),
      )
    }
    for (const w of [-0.865, -1.272, -3.267]) stone(1.041, 0.012, w, 0.609, 0.168, 0.363)
  }
  return m
}

// The luminous seed is tethered to the same point in both views. Once
// collected, it trails the hare, then flies into the lantern on arrival.
function firefly(screen, game) {
  const { scene, lit } = screen
  const root = group(scene)
  const main = new Model()
  main.ball(0, 0, 0, 0.154, 0.156, 0.154, 0xfffdca, 16, 12)
  main.mesh(root, lit, false)
  const halo = glow(root, 0xff9618, 1.73, 1.07, true)
  glow(root, 0xffca33, 0.941, 1.479, true)
  const tail = Array.from({ length: 6 }, (_, i) => glow(scene, 0xffab13, 0.28 - i * 0.025, 1.1))
  const light = new T.PointLight(0xff961c, 3.8, 3.64, 1.72)
  scene.add(light)
  const spot = game.layout.pads[0]
  return (time, goal) => {
    const { p, cut, taken, won } = game
    const hit = oval(cut, spot.z, spot.w, 0.8, 0.666)
    const pick = smooth(clamp(taken * 1.997)),
      fly = smooth(clamp(won / 0.655))
    const u = cut.depth(p.z, p.w)
    root.visible = !!(hit || taken)
    light.visible = root.visible
    for (const piece of tail) piece.visible = root.visible && !!taken && won < 0.76
    if (!root.visible) return
    for (const [i, g] of [root, ...tail].entries()) {
      if (!g.visible) continue
      const t = time - i * 0.091
      const portion = pick * (1 - fly)
      g.position.set(
        mix(
          mix(
            spot.x,
            p.x +
              mix(0.417, -0.417, smooth(clamp((p.x - 0.878) / 1.124)) * (1 - game.amount)) +
              0.064 * Math.sin(t * 4.22),
            pick,
          ),
          goal.position.x,
          fly,
        ),
        mix(0.714, 1.289, pick) + 0.137 * Math.cos(t * 3.12) + 0.483 * Math.sin(Math.PI * fly) - 0.126 * fly,
        mix(mix(hit?.u ?? u, u + 0.102 * Math.cos(t * 2.381), pick), goal.position.z, fly) +
          i * 0.052 * portion,
      )
      g.position.x += i * (p.x > 1.514 && game.axis === 0 ? -0.046 : 0.046) * portion
      g.position.y -= i * 0.054 * portion
    }
    root.scale.setScalar(mix(1, 0.829, pick) * (1 - fly))
    light.position.copy(root.position)
    light.position.z += 0.296 * fly
    light.intensity = mix(2.859, 4.59, fly)
    halo.material.opacity = 0.98 + 0.117 * Math.cos(4.326 * time)
  }
}

function guide({ scene, lit, gl }) {
  const g = group(scene)
  const halo = ring(g, 0.685, 0.039, 0xffec8d)
  halo.position.y = 0.095
  const pulse = ring(g, 0.709, 0.024, 0xffee8e)
  const arrow = group(g)
  const chevron = new Model()
  for (const s of sides) {
    const points = [
      [0, 0, 0.014],
      [s * 0.159, 0.128, 0.014],
      [s * 0.159, 0.205, 0.014],
      [0, 0.087, 0.014],
    ]
    chevron.face(points, 0xffed94)
    chevron.face(
      points.map(([x, y]) => [x * 1.246, y * 1.36 - 0.053, 0.001]),
      0x9b490e,
    )
  }
  chevron.mesh(arrow, lit, false)
  glow(arrow, 0xffbd3f, 0.669, 0.441).position.y = 0.119
  const sparks = new Model()
  for (let i = 0; i < 8; i++) {
    const a = (TAU * i) / 8,
      r = 0.685
    const [x, z] = [r * Math.sin(a), r * Math.cos(a)]
    sparks.rod([x, -0.062, z], [x, 0, z], 0.003, 0.036, 0xffc347, 5)
    sparks.rod([x, 0.061, z], [x, 0, z], 0.003, 0.036, 0xffffbf, 5)
  }
  const beads = sparks.mesh(g, lit, false)
  return {
    g,
    arrow,
    update(game, time, view) {
      const cue = game.cue
      g.visible = !game.turn && !game.won && !cue.turn
      if (!g.visible) return
      const q = cue.point
      const goal = q === game.layout.goal && cue.object !== 'gold ring'
      const high = goal
        ? game.fox
          ? 2.224
          : 1.817
        : game.fox && !game.taken && cue.step === 0
          ? 1.142
          : 0.613
      const u = game.axis ? q.w : q.z
      g.position.set(q.x, 0, u)
      const phase = (time * 0.793) % 1
      pulse.position.y = 0.107 + phase * 0.051
      pulse.material.opacity = (1 - phase) * 0.864
      pulse.scale.setScalar(1 + phase * 0.469)
      halo.material.opacity = 0.81 + 0.178 * Math.sin(time * 5)
      const size = clamp((view.size * 59) / gl.domElement.clientHeight, 1, 1.81)
      arrow.scale.setScalar(size)
      arrow.rotation.set(-view.pitch, view.az, 0, 'YXZ')
      arrow.position.y = high + 0.116 * (size - 1) + 0.069 * Math.sin(time * 3.57)
      beads.position.y = 0.168 + 0.021 * Math.sin(time * 5)
      beads.rotation.y = time * 0.307
    },
  }
}

// Stemmed blossoms drift in the morning. The evening garden has a
// procession of paper lights that lifts off as the fox's lantern catches.
function lake(screen, game, rng) {
  const { scene, earth, paint, lit } = screen
  const { fox } = game
  const islets = fox
    ? [
        [-4.52, -1.842, 1.02, 1],
        [4.398, 0.96, 0.817, 1],
        [0.043, 1.684, 0.537, 0],
        [-2.089, 2.526, 0.772, 0],
        [3.107, 2.546, 0.72, 0],
        [-4.377, 1.929, 0.791, 0],
        [1.664, -4.25, 0.871, 1],
      ]
    : [
        [-3.98, 0.239, 0.938, 1],
        [-3.76, 1.613, 0.76, 0],
        [-1.458, 2.465, 0.968, 0],
        [1.869, 2.617, 0.817, 0],
        [4.02, 1.114, 0.647, 0],
        [3.843, -1.02, 1.043, 1],
        [-1.832, -3.723, 0.897, 1],
        [3.724, -4.609, 0.916, 0],
      ]
  const blooms = islets.map(([x, z, r, rocks]) => {
    const g = group(scene, x, waterY + 0.011, z)
    shoal(g, rng, earth, !!rocks, Math.floor(r * 15), r, fox)
    const wave = ring(g, 0.721, 0.011, 0xbdfbff, 0.34)
    wave.position.y = 0.018
    return { g, wave, r, phase: rng(), remote: !fox && z < -3 }
  })
  const floats = fox
    ? [
        [-4.524, -0.32],
        [-3.339, 2.744],
        [-1.798, 2.777],
        [0.037, 0.327],
        [-0.198, 2.693],
        [3.458, 2.938],
        [4.857, 1.582],
        [4.714, -0.764],
        [0.469, -4.321],
        [-3.143, -4.99],
        [5.259, -3.37],
      ]
    : [
        [-2.977, 2.543],
        [-4.386, 1.339],
        [0.791, 2.574],
        [3.851, 2.182],
        [4.38, 0.359],
      ]
  const candles = floats.map(([x, z]) => {
    const g = group(scene)
    paper(g, paint, lit)
    return { g, x, z, a: rng(0, TAU) }
  })
  const motes = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial(), fox ? 129 : 142)
  motes.frustumCulled = false
  scene.add(motes)
  const seed = Array.from({ length: motes.count }, (_, i) => {
    motes.setColorAt(
      i,
      new T.Color(fox ? (i % 3 ? 0xffe898 : 0xff9743) : i % 3 === 0 ? 0xffec80 : i % 2 ? 0xffe3d3 : 0xff97ab),
    )
    return {
      x: rng(-5.13, 5.17),
      z: rng(-5.56, 3.445),
      phase: rng(),
      a: rng(0, TAU),
      size: rng(0.012, 0.036),
    }
  })
  const temp = new T.Object3D()
  return (time, goal) => {
    const win = game.won
    for (const { g, wave, phase, r, remote } of blooms) {
      if (remote) {
        g.scale.setScalar(smooth(clamp(game.amount * 1.52)))
        g.visible = game.amount > 0.01
      }
      const t = (time * 0.29 + phase) % 1
      wave.scale.setScalar(0.29 + t * r * 1.093)
      wave.material.opacity = 0.33 * Math.sin(t * Math.PI)
      g.rotation.y = 0.048 * Math.sin(time * 0.784 + phase)
    }
    for (const [i, { g, x, z, a }] of candles.entries()) {
      const rise = fox ? Math.max(0, win - 0.48 - i * 0.081) : 0
      const lift = rise * (0.577 + 0.023 * i)
      g.position.set(
        x + 0.068 * Math.cos(time * 0.653 + a) + lift * (x > 1 ? 0.142 : -0.162),
        waterY + 0.024 + 0.019 * Math.sin(time * 1.79 + a) + lift,
        z + 0.071 * Math.sin(a + time * 0.519),
      )
      g.rotation.set(0.05 * Math.cos(time + a), a + time * 0.113, 0.039 * Math.sin(time + a))
      g.visible = lift < 11
    }
    for (const [i, { x, z, phase, a, size }] of seed.entries()) {
      const t = (phase + time * (0.095 + phase * 0.066)) % 1
      const k = fox ? 0.699 + 0.277 * Math.cos(2.441 * time + a) : 1
      const y = fox ? -1 + 4.439 * t : 3.64 - t * 4.601
      const flight = clamp((win - (fox ? 0.467 : 0)) * 0.458)
      const burst = i % 2 === 0 && flight > 0 && flight < 1
      const angle = a + time * 1.76
      const d = (0.49 + phase * 2.65) * Math.sin(flight * 1.948)
      if (burst)
        temp.position.set(
          goal.position.x + d * Math.cos(angle),
          0.823 + flight * (phase * 3.29 + 1.184),
          goal.position.z + d * Math.sin(angle),
        )
      else temp.position.set(x + 0.376 * Math.sin(a + t * 5.204), y, z + 0.217 * Math.cos(time * 1.24 + a))
      const scale = burst ? 1.77 * Math.sin(Math.PI * flight) : k * Math.sin(Math.PI * t)
      temp.scale.set(fox ? 0.732 : 1.329, fox ? 1.483 : 0.561, 0.712).multiplyScalar(size * scale)
      temp.rotation.set(time * 1.31 + a, angle, a + time * 2.818)
      temp.updateMatrix()
      motes.setMatrixAt(i, temp.matrix)
    }
    motes.instanceMatrix.needsUpdate = true
  }
}

export function trainingGarden(screen, game) {
  const { scene, env, earth, paint, lit } = screen
  const { layout, fox } = game
  const rng = random(fox ? 291 : 3154)
  const beds = layout.beds.filter((b) => b.style !== 'passage')
  const landforms = [land(beds), footpath(game)].map((model) => sliced(scene, model, earth))
  const grass = beds
    .filter((b) => b.style !== 'link')
    .map((b) => {
      const g = group(scene)
      cover(g, b, rng, paint)
      return { b, g }
    })
  const props = []
  function embed(x, z, w, rz, rw) {
    const g = group(scene)
    props.push({ x, z, w, rz, rw, g })
    return g
  }
  for (const { x, z, w, kind, size } of layout.trees) {
    const g = group(embed(x, z, w, 0.73, 1.437))
    tree(g, kind, rng, earth, leafMaterial(kind, env))
    if (kind === 'pine') g.rotation.y = -0.419
    g.scale.setScalar(size)
  }
  for (const [x, z, w] of layout.lamps) {
    const g = group(embed(x, z, w, 0.539, 1.095))
    g.scale.setScalar(fox ? 0.772 : 0.893)
    lantern(g, paint, lit, false)
    glow(g, 0xff9d19, 1.351, 0.794).position.y = 0.641
  }
  const shade = shadow(scene, 1.034, 0.837, 0.581)
  const discs = layout.pads.map((l) => landing(screen, l, 0))
  const { x, z, w } = layout.goal
  const goal = embed(x, z, w, fox ? 0.753 : 1.021, fox ? 0.754 : 1.124)
  const finish = fox ? foxLantern(goal, screen) : sleepingLotus(goal, screen)
  const arch = fox ? null : torii(embed(1.04, -0.52, 0, 0.465, 1.324), screen)
  const friend = fox ? embed(layout.posts[0].x, layout.posts[0].z, 0, 0.914, 1.239) : null
  const greet = fox ? guardian(friend, screen) : null
  const celebrate = fox ? thanks(friend, screen) : butterflies(goal, screen)
  const spark = fox ? firefly(screen, game) : null
  const guideMark = guide(screen)
  const water = lake(screen, game, rng)
  let previous = null
  function update(time, view) {
    const { cut, p, won } = game
    if (previous !== cut) {
      for (const model of landforms) model.update(cut)
      for (const { g, b } of grass) {
        const hit = span(cut, b.z1, b.z2, b.w1, b.w2)
        g.visible = !!hit
        if (hit) {
          g.position.set(b.x1, 0, (hit[0] + hit[1]) / 2)
          g.scale.z = (hit[1] - hit[0]) / (b.z2 - b.z1)
        }
      }
      for (const prop of props) {
        const hit = oval(cut, prop.z, prop.w, prop.rz, prop.rw)
        const g = prop.g
        g.visible = !!hit
        if (hit) {
          g.position.set(prop.x, 0, hit.u)
          g.scale.setScalar(smooth(clamp(hit.r * 1.593)))
        }
      }
      previous = cut
    }
    shade.position.set(p.x, game.y + 0.012, cut.depth(p.z, p.w))
    for (const disc of discs) disc.update(cut, p, time)
    arch?.(time)
    finish(time, won)
    greet?.(time, won)
    celebrate(time, won, view)
    spark?.(time, goal)
    guideMark.update(game, time, view)
    water(time, goal)
  }
  function pickTarget(close) {
    const cue = game.cue
    const here = (q) => [q.x, game.axis ? q.w : q.z]
    if (cue.point) {
      const [a, u] = here(cue.point)
      const marker = guideMark.arrow.position.y
      if (close(a, 0.119, u, 0.817) || close(a, marker + 0.081, u, 0.357)) return [a, u]
      if (fox && !game.taken && close(a, 0.707, u, 0.578)) return [a, u]
    }
    if (goal.visible) {
      const u = goal.position.z
      for (const y of fox ? [0.267, 1.117, 1.811] : [0.367, 1.012]) if (close(x, y, u, 0.733)) return [x, u]
      if (friend?.visible) {
        // A thumb can land just below the paws or on the waving tail.
        // Leave the return disc clear, especially when viewed from above.
        const foxPos = friend.position
        if (
          close(foxPos.x, 0.207, foxPos.z, 0.827) ||
          close(foxPos.x, 0.923, foxPos.z, 0.795) ||
          close(foxPos.x + 0.617, 0.615, foxPos.z + 0.175, 0.521)
        )
          return [x, u]
      }
    }
    for (const { l, g } of discs) {
      if (g.visible && close(l.x, 0.066, g.position.z, 0.689)) return [l.x, g.position.z]
    }
  }
  return { update, hit: pickTarget, goal, friend, discs }
}
