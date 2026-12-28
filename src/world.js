// Y is height. Only the direction of the visible depth axis in ZW changes.
// Walking in a section preserves the missing coordinate exactly.
export const HALF_PI = Math.PI / 2
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const mix = (a, b, f) => a + (b - a) * f
export const smooth = (t) => t * t * (3 - 2 * t)
export const damp = (a, b, dt, speed = 10) => mix(a, b, 1 - Math.exp(-dt * speed))
export const start = { x: -3.68, z: 1.55, w: 0, y: 0 }
export const gate = { x: 4.54, z: -0.83, w: 0, y: 0.84 }
export const radius = 0.165
export const sunReach = 0.66

export function section(p, angle) {
  const c = Math.abs(angle) === HALF_PI ? 0 : Math.cos(angle),
    s = Math.sin(angle)
  const offset = p.w * c - p.z * s
  return {
    c,
    s,
    offset,
    z0: -s * offset,
    w0: c * offset,
    depth: (z, w) => z * c + w * s,
    separation: (z, w) => w * c - z * s - offset,
  }
}

// Clip the section line to an axis-aligned rectangle in the ZW plane.
export function span(cut, z1, z2, w1, w2) {
  const { c, s, z0, w0 } = cut
  if (c === 0 && (z0 < z1 || z0 > z2)) return null
  if (s === 0 && (w0 < w1 || w0 > w2)) return null
  const a = Math.max(c === 0 ? -Infinity : (z1 - z0) / c, s === 0 ? -Infinity : (w1 - w0) / s)
  const b = Math.min(c === 0 ? Infinity : (z2 - z0) / c, s === 0 ? Infinity : (w2 - w0) / s)
  return b > a + 1e-6 ? [a, b] : null
}

// One continuous garden. All navigation, visible cliffs, steps and bridges
// share these bounds. Bridges have finite width in BOTH depth directions.
export const grounds = []
function bed(id, x1, x2, z1, z2, w1, w2, y = 0, style = 'green') {
  grounds.push({ id, x1, x2, z1, z2, w1, w2, y, style })
}
bed('garden', -5.8, 1.71, -2.75, 2.75, -1.37, 1.37)
bed('moon', 3.04, 6.12, -2.65, 1.94, -1.37, 1.37, gate.y)
bed('bamboo', -5.8, 1.46, -2.75, 2.75, -5.27, -2.73, 0, 'blue')
bed('dawn', -1.43, 1.23, -2.62, 2.75, 2.73, 5.27, 0, 'rose')
bed('hill', 3.59, 6.12, -2.65, 2.75, 2.73, 5.27, gate.y, 'rose')
export const stair = { left: 1.23, right: 3.59, back: -1.64, front: -0.055, farW: 4.29, edgeW: 5.27 }
const steps = 7
for (let i = 0; i < steps; i++) {
  // The missing three treads are still there, but only on the far
  // side in W. A Z section through the middle of the bank sees a gap.
  const edge = (n) => mix(stair.left, stair.right, n / steps)
  const narrow = i >= 2 && i <= 4
  bed(
    'stair' + i,
    edge(i),
    edge(i + 1),
    stair.back,
    stair.front,
    narrow ? stair.farW : 2.73,
    stair.edgeW,
    ((i + 1) * gate.y) / steps,
    'step',
  )
}
export const links = [
  { x: -3.68, z: 1.55, side: -1, y: 0, dx: 0.88, dz: 0.86 },
  { x: 0, z: -0.75, side: -1, y: 0, dx: 0.85, dz: 0.56 },
  { x: 0, z: 0.75, side: 1, y: 0, dx: 0.85, dz: 0.56 },
  { x: gate.x, z: gate.z, side: 1, y: gate.y, dx: 0.86, dz: 0.88 },
]
for (const [i, { x, z, side, y, dx, dz }] of links.entries()) {
  bed('link' + i, x - dx, x + dx, z - dz, z + dz, side < 0 ? -2.73 : 1.37, side < 0 ? -1.37 : 2.73, y, 'link')
}

export const walls = [
  [-1.22, -1.08, -1.62, 1.62],
  [1.08, 1.22, -1.62, 1.62],
  [-1.22, 1.22, -1.62, -1.48],
  [-1.22, 1.22, 1.48, 1.62],
].map(([x1, x2, z1, z2]) => ({ x1, x2, z1, z2, w1: -1.38, w2: 1.38 }))
// The gate's two piers stand either side of the opening.
walls.push(
  { x1: 3.18, x2: 3.62, z1: -1.12, z2: -0.56, w1: -0.64, w2: 0.64 },
  { x1: 5.46, x2: 5.92, z1: -1.12, z2: -0.56, w1: -0.64, w2: 0.64 },
)
export const trees = [
  { x: -4.7, z: -1.35, w: 0, r: 0.34, kind: 'maple' },
  { x: 5.78, z: -1.98, w: 0, r: 0.2, kind: 'pine' },
  { x: -5.22, z: -1.88, w: -4, r: 0.33, kind: 'bamboo' },
  { x: 0.63, z: 1.91, w: -4, r: 0.27, kind: 'bamboo' },
  { x: -0.83, z: -1.62, w: 4, r: 0.26, kind: 'cherry' },
  { x: 5.6, z: 1.95, w: 4, r: 0.24, kind: 'pine' },
]
export const lamps = [
  [-5.19, 0.67, 0],
  [-1.85, -1.61, 0],
  [1.37, 2.26, 0],
  [3.47, 1.18, 0],
  [5.65, 1.18, 0],
  [-4.86, 1.48, -4],
  [0.97, -1.82, -4],
  [-1.61, -2.17, -4],
  [-1.02, 1.97, 4],
  [5.7, -1.84, 4],
  [3.78, 2.37, 4],
]
const obstacles = [...trees, ...lamps.map(([x, z, w]) => ({ x, z, w, r: 0.18 }))]
// A bridge has a real width in X and extends along W. Its Z edges
// determine whether it is present in that slice at all. A foot can
// overhang those edges. The same applies to the inner edges of steps.
const footSupport = grounds.map((b) => ({
  ...b,
  z1: b.z1 - (b.style === 'link' || b.style === 'step' ? radius : 0),
  z2: b.z2 + (b.style === 'link' || b.style === 'step' ? radius : 0),
  w1: b.w1 - (b.w1 === stair.farW ? radius : 0),
}))
function floor(x, z, w, beds = grounds) {
  let top = -Infinity
  for (let i = 0; i < beds.length; i++) {
    const b = beds[i]
    if (x >= b.x1 && x <= b.x2 && z >= b.z1 && z <= b.z2 && w >= b.w1 && w <= b.w2) top = Math.max(b.y, top)
  }
  return top
}

// A conservative foot on the union of solids keeps the hare on the rim
// even in a very thin section. No fall reset and no invisible teleports.
export const height = groundHeight(grounds, footSupport, walls, obstacles)
export function groundHeight(beds, support = beds, barriers = [], props = []) {
  return (x, z, w) => {
    const r = radius,
      y = floor(x, z, w, beds)
    if (!Number.isFinite(y)) return null
    for (const a of barriers)
      if (x > a.x1 - r && x < a.x2 + r && z > a.z1 - r && z < a.z2 + r && w > a.w1 - r && w < a.w2 + r)
        return null
    for (const a of props) if ((x - a.x) ** 2 + (z - a.z) ** 2 + (w - a.w) ** 2 < (r + a.r) ** 2) return null
    if (
      floor(x - r, z, w, beds) < y - 0.17 ||
      floor(x + r, z, w, beds) < y - 0.17 ||
      floor(x, z - r, w, support) < y - 0.17 ||
      floor(x, z + r, w, support) < y - 0.17 ||
      floor(x, z, w - r, support) < y - 0.17 ||
      floor(x, z, w + r, support) < y - 0.17
    )
      return null
    return y
  }
}
export function walk(p, axis, dx, du, at = height) {
  const u = axis ? 'w' : 'z'
  const startX = p.x,
    startU = p[u]
  const n = Math.max(1, Math.ceil(Math.hypot(dx, du) / 0.05))
  for (let i = 0; i < n; i++) {
    const step = (a, b) => {
      const x = p.x + a,
        d = p[u] + b
      const y = at(x, axis ? p.z : d, axis ? d : p.w)
      if (y === null || Math.abs(y - p.y) > 0.17) return false
      p.x = x
      p[u] = d
      p.y = y
      return true
    }
    if (!step(dx / n, du / n)) {
      step(dx / n, 0)
      step(0, du / n)
    }
  }
  return Math.hypot(p.x - startX, p[u] - startU)
}

export function inside(p) {
  return Math.abs(p.x) < 1.07 && Math.abs(p.z) < 1.47 && Math.abs(p.w) < 1.37
}
export function takesLight(p) {
  return Math.hypot(p.x, p.z, p.w) < sunReach
}
export function reachesGate(p) {
  return Math.hypot(p.x - gate.x, p.z - gate.z, p.w) < 0.73
}

// A click can only route through the visible section, with the same
// collision tests used by manual movement. Search out from the actual
// player position so narrow links don't depend on a global grid origin.
export function route(p, axis, targetX, targetU, at = height) {
  const u = axis ? 'w' : 'z',
    cell = 0.12,
    width = 217,
    mid = 108
  const top = (x, d) => at(x, axis ? p.z : d, axis ? d : p.w)
  const source = { x: p.x, u: p[u] },
    goal = { x: targetX, u: targetU }
  function clear(a, b) {
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.u - a.u) / 0.018))
    let prev = top(a.x, a.u)
    for (let i = 1; i <= n; i++) {
      const y = top(mix(a.x, b.x, i / n), mix(a.u, b.u, i / n))
      if (y == null || Math.abs(y - prev) > 0.17) return false
      prev = y
    }
    return true
  }
  // Disc clicks should land exactly on their centers. Straight approaches
  // don't need to inherit the search grid's eight possible headings.
  if (clear(source, goal)) return [goal]
  const total = width * width,
    root = mid * (width + 1)
  const prev = new Int32Array(total),
    queue = new Int32Array(total)
  const X = (i) => p.x + ((i % width) - mid) * cell
  const U = (i) => p[u] + (Math.floor(i / width) - mid) * cell
  const dist = (i) => (X(i) - targetX) ** 2 + (U(i) - targetU) ** 2
  const valid = (i) => top(X(i), U(i)) !== null
  queue[0] = root
  prev[root] = -1
  let nearest = root,
    front = 0,
    last = 1,
    best = dist(root)
  while (front < last && best > 0.008) {
    const i = queue[front++]
    for (const delta of [1, -1, width, -width, width + 1, width - 1, 1 - width, -1 - width]) {
      const j = i + delta
      if (prev[j] || j < 0 || j >= total) continue
      if (!valid(j)) {
        prev[j] = -2
        continue
      }
      if (Math.abs(delta) > 1 && Math.abs(delta) !== width) {
        const d = delta > 0 ? width : -width
        if (!valid(i + d) || !valid(j - d)) continue
      }
      // Two grid points can straddle the very edge of a round post.
      // Test the intervening segment before merging collinear steps.
      if (!clear({ x: X(i), u: U(i) }, { x: X(j), u: U(j) })) continue
      prev[j] = i
      queue[last++] = j
      const cost = dist(j)
      if (cost < best) {
        best = cost
        nearest = j
      }
    }
  }
  if (best > 0.58 ** 2) return []
  const line = []
  let lastDir
  for (let i = nearest; i !== root; i = prev[i]) {
    const dir = i - prev[i]
    if (dir !== lastDir) line.push({ x: X(i), u: U(i) })
    lastDir = dir
  }
  line.reverse()
  if (clear(line.at(-1) ?? source, goal)) line.push(goal)
  const path = []
  for (let i = 0; i < line.length; ) {
    let j = line.length - 1
    while (j > i && !clear(path.at(-1) ?? source, line[j])) j--
    path.push(line[j])
    i = j + 1
  }
  return path
}
