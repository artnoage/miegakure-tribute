import { clamp, mix, damp, smooth, span, section, grounds, HALF_PI, inside } from './world.js'
const homeAz = -0.371
const quarter = Math.PI / 2

// Frame both ends of a turn, blending between them instead of chasing
// the bounding box of every transient sliver that crosses the plane.
export class Framing {
  az = homeAz
  targetAz = homeAz
  pitch = 0.612
  targetPitch = 0.612
  zoom = 1
  pose = null
  constructor(surface) {
    this.surface = surface
    this.format()
    window.addEventListener('resize', () => this.format())
  }
  format() {
    this.defaultAz = this.surface.env.aspect.value < 0.72 ? -1.045 : homeAz
    this.defaultPitch = this.surface.env.aspect.value < 0.72 ? 0.811 : 0.612
    this.home()
    this.az = this.targetAz
    this.pitch = this.targetPitch
    this.pose = null
  }
  drag(dx, dy) {
    this.targetAz -= dx * 0.006
    this.targetPitch = clamp(this.targetPitch + dy * 0.004, 0.31, 1.21)
  }
  rotate(direction) {
    this.targetAz =
      this.defaultAz + quarter * (Math.round((this.targetAz - this.defaultAz) / quarter) + direction)
  }
  home() {
    // Keep an orbit across north from unwinding several full revolutions.
    const tau = 2 * Math.PI
    this.az -= tau * Math.round((this.az - this.defaultAz) / tau)
    this.targetAz = this.defaultAz
    this.targetPitch = this.defaultPitch
    this.zoom = 1
  }
  // Directions on the keyboard continue to follow the projected edges.
  axes(dx, du) {
    const n = Math.round(this.az / quarter)
    const c = Math.round(Math.cos(n * quarter)),
      s = Math.round(Math.sin(n * quarter))
    return [dx * c + du * s, -dx * s + du * c]
  }
  endFrame(p, axis) {
    const az = this.az,
      portrait = this.surface.env.aspect.value < 0.9
    const pitch = this.pitch + (axis ? 0.073 : 0)
    const co = Math.cos(az),
      si = Math.sin(az),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch)
    const cut = section(p, axis ? HALF_PI : 0)
    let l = Infinity,
      r = -Infinity,
      b = Infinity,
      t = -Infinity
    function include(x, y, u, radius = 0) {
      const h = co * x - si * u,
        v = cp * y - sp * (x * si + u * co)
      l = Math.min(l, h - radius)
      r = Math.max(r, h + radius)
      b = Math.min(b, v - radius)
      t = Math.max(t, v + radius)
    }
    for (const bed of grounds) {
      const bounds = span(cut, bed.z1, bed.z2, bed.w1, bed.w2)
      if (!bounds) continue
      for (const x of [bed.x1, bed.x2])
        for (const u of bounds) {
          include(x, -0.78, u)
          include(x, bed.y + 0.35, u)
        }
    }
    const a = axis ? Math.abs(p.z) : 0
    if (axis || Math.abs(p.w) < 1.37) {
      include(0, a < 0.2 ? 3.47 : 2.84, 0, 0.31)
      if (a < 1.53) include(4.54, 3.8, axis ? 0 : -0.84, 0.77)
      if (!axis || Math.abs(p.z + 1.35) < 0.68) include(-4.75, 3.58, axis ? 0 : -1.43, 0.88)
    }
    if (!axis && p.w < -2.72) include(-5.3, 3.14, -1.92, 0.47)
    if (!axis && p.w > 2.72) include(-0.78, 3, -1.67, 0.66)
    include(p.x, p.y + 1.38, axis ? p.w : p.z, 0.32)
    const aspect = this.surface.env.aspect.value
    const remote = Math.abs(p.w) > 2.72
    if (axis) {
      // Headroom for upper-bank foliage and the elevated gate.
      include(0.5, 3.89, -4.14, 0.42)
      include(5.58, 4.14, -1, 0.38)
    } else if (remote) {
      if (p.w < 0) include(-5.17, 4.27, -2.32, 0.68)
      else include(-0.56, 3.85, -1.7, 0.7)
    }
    const room = axis ? 1.255 : remote ? 1.397 : 1.31
    const size = Math.max(
      (t - b) * room,
      ((r - l) * (portrait ? 1.065 : 1.204)) / aspect,
      axis ? 10.83 : 7.69,
    )
    const zoom = this.zoom
    const f = clamp((zoom - 1) * 0.84, 0, 0.92)
    const midX = mix((l + r) / 2, co * p.x - si * (axis ? p.w : p.z), f)
    const midV = mix(
      (b + t) / 2 - (axis ? 0.03 : remote ? 0.16 : 0.17),
      cp * (p.y + 0.6) - sp * (p.x * si + (axis ? p.w : p.z) * co),
      f,
    )
    return { x: midX * co, z: -midX * si, y: midV / cp, size: size / zoom }
  }
  frame(p, dt, amount, won, quiet = false) {
    this.az = damp(this.az, this.targetAz, dt, quiet ? 30 : 9)
    this.pitch = damp(this.pitch, this.targetPitch, dt, 12)
    const blend = smooth(amount),
      a = this.endFrame(p, false),
      b = this.endFrame(p, true)
    const result = { az: this.az, pitch: this.pitch + 0.073 * blend }
    for (const k of ['x', 'y', 'z', 'size']) result[k] = mix(a[k], b[k], blend)
    result.size += Math.sin(Math.PI * amount) * 0.79
    // Within the locked room a steeper look separates the sun from
    // the two floor inlays in screen space.
    const inner = inside(p) ? 1 - blend : 0
    if (inner > 0) {
      result.pitch = mix(
        result.pitch,
        Math.min(1.2, this.pitch + (this.defaultAz === homeAz ? 0.24 : 0.067)),
        inner,
      )
      result.az -= this.defaultAz === homeAz ? 0.294 * inner : 0
      result.size = mix(result.size, Math.max(7.86, 5.67 / this.surface.env.aspect.value) / this.zoom, inner)
      result.x = mix(result.x, 0, inner)
      result.y = mix(result.y, 1.05, inner)
      result.z = mix(result.z, 0, inner)
    }
    if (won > 0) {
      const f = smooth(clamp(won / 2))
      const narrow = this.surface.env.aspect.value < 1
      result.x = mix(result.x, narrow ? 4.44 : 2.96, f)
      result.y = mix(result.y, narrow ? 2.45 : 1.52, f)
      result.z = mix(result.z, -0.29, f)
      result.size = mix(result.size, narrow ? 10.53 : 7.24, f)
      result.pitch = mix(result.pitch, 0.398, f)
      result.az = mix(result.az, homeAz + 0.135, f)
    }
    if (!this.pose) this.pose = result
    for (const k of ['x', 'y', 'z', 'size']) this.pose[k] = damp(this.pose[k], result[k], dt, quiet ? 42 : 16)
    this.pose.az = result.az
    this.pose.pitch = result.pitch
    return this.pose
  }
}
