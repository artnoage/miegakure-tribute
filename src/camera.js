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
    if (this.ferry) {
      this.defaultAz = this.surface.env.aspect.value < 0.8 ? -0.413 : -0.386
      this.defaultPitch = this.surface.env.aspect.value < 0.8 ? 0.797 : 0.564
    }
    if (this.lesson) {
      this.defaultAz = this.lesson.fox ? -0.294 : -0.466
      this.defaultPitch = this.surface.env.aspect.value < 0.9 ? 0.754 : 0.573
    }
    if (this.advanced) {
      const narrow = this.surface.env.aspect.value < 0.9
      this.defaultAz = this.loom ? (narrow ? -0.458 : 0.257) : narrow ? -0.248 : -0.29
      this.defaultPitch = narrow ? 0.833 : this.loom ? 0.596 : 0.574
    }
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
    if (this.lesson) {
      const aspect = this.surface.env.aspect.value,
        fox = this.lesson.fox
      const u = axis ? p.w : p.z
      for (const bed of this.lesson.grounds) {
        const bounds = span(cut, bed.z1, bed.z2, bed.w1, bed.w2)
        if (!bounds) continue
        for (const x of [bed.x1, bed.x2])
          for (const v of bounds) {
            include(x, -0.815, v, 0.099)
            include(x, 0.387, v, 0.082)
          }
      }
      if (axis || Math.abs(p.w) < 1.42) {
        if (fox) {
          include(-3.23, 2.964, axis ? -0.19 : -1.18, 0.897)
          include(3.12, 2.11, axis ? 0 : -1.15, 0.518)
        } else {
          include(-2.436, 3.55, axis ? 0 : -1.163, 1.023)
          if (!axis || Math.abs(p.z + 0.52) < 0.466) include(3.01, 3.223, axis ? 0 : -0.522, 0.126)
        }
      }
      if (!fox && (axis || p.w <= -3.04)) include(1.47, 2.324, axis ? -4.38 : 0, 0.643)
      include(p.x, 1.414, u, 0.32)
      const focus = clamp((this.zoom - 1) * 0.92)
      const height = this.surface.gl.domElement.clientHeight
      const short = clamp((629 - height) / 334)
      const tablet = clamp((1210 - height * aspect) / 340)
      const size = Math.max(
        (t - b) * (portrait ? 1.812 : 1.335 + short * 0.255 + 0.131 * tablet),
        ((r - l) * (portrait ? 1.068 : 1.208)) / aspect,
        6.43 + short * 1.72,
      )
      const midX = mix((l + r) * 0.5, p.x * co - u * si, focus)
      const midV = mix(
        (b + t) * 0.5 - size * (portrait ? 0.051 : 0.043 + 0.03 * short),
        cp * 0.629 - sp * (p.x * si + u * co),
        focus,
      )
      return { x: midX * co, z: -midX * si, y: midV / cp, size: size / this.zoom }
    }
    if (this.ferry) {
      // The camera fits the ends of the lake even when an island has left
      // the slice. All launchable pools stay in shot while the boat moves.
      const aspect = this.surface.env.aspect.value
      const sailing = this.ferry.aboard
      const shallow = clamp((508 - this.surface.gl.domElement.clientHeight) / 196)
      const atBell = axis ? Math.abs(p.z + 1.72) < 1.86 : Math.abs(p.w) < 1.72
      const atPier = axis ? p.z >= -2.2 && p.z <= 3.64 : Math.abs(p.w) < 1.38
      for (const s of [-1, 1]) {
        for (const x of [-1.34, 1.34]) include(x, -0.71, s * 5.45, 0.31)
        for (const x of [-0.86, 0.86]) include(x, 1.51, s * 4.32, 0.19)
      }
      if (axis && Math.abs(p.z - 2.16) < 1.36) include(4.64, 2.77, -4.32, 0.37)
      if (!axis && Math.abs(p.w + 2.16) < 1.36) include(4.64, 1.27, -4.32, 0.55)
      if (atPier) {
        for (const u of axis ? [-1.37, 1.37] : [-2.2, 3.64]) include(-6.19, -0.7, u, 0.17)
        if (!axis || Math.abs(p.z + 0.81) < 1.12) include(-5.04, 3.68, axis ? 0 : -0.81, 1.19)
      }
      if (atBell) {
        for (const u of axis ? [-1.37, 1.37] : [-3.67, 1.66]) include(6.11, -0.72, u, 0.24)
        include(4.42, 4.54, axis ? 0 : -1.72, 0.46)
        include(6.16, 3.08, axis ? -1.4 : -3.51, 0.27)
      }
      include(p.x, p.y + 1.61, axis ? p.w : p.z, 0.28)
      const close = aspect < 0.8
      const fitWidth = close && sailing ? 11.84 : close ? 14.19 : 14.81
      const size = Math.max(
        fitWidth / aspect,
        ((r - l) * (close ? 1.067 : 1.101)) / aspect,
        (t - b) * (close ? 1.42 : 1.304 + 0.096 * shallow),
        (sailing ? 10.43 : 10.26) + 1.15 * shallow,
      )
      const focus = clamp((this.zoom - 1) * 0.84, 0, 0.96)
      const auto = close && sailing ? 0.67 : sailing ? 0.46 : 0.082
      const midX = mix((l + r) * 0.5 * (1 - auto), co * p.x - si * (axis ? p.w : p.z), focus)
      const midV = mix(
        (b + t) * 0.5 - (close ? 0.04 : 0.13 + 0.351 * shallow),
        cp * 0.64 - sp * (p.x * si + (axis ? p.w : p.z) * co),
        focus,
      )
      return { x: midX * co, z: -midX * si, y: midV / cp, size: size / this.zoom }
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
  advancedFrame(p, dt, won, quiet) {
    const game = this.advanced
    const aspect = this.surface.env.aspect.value
    const height = this.surface.gl.domElement.clientHeight
    const narrow = aspect < 0.9,
      small = clamp((590 - height) / 245)
    const az = this.az,
      pitch = this.pitch
    const co = Math.cos(az),
      si = Math.sin(az),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch)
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
    const u = game.cut.depth(p.z, p.w)
    if (this.loom) {
      for (const q of game.discs) {
        if (!q.r) continue
        // Give a newly appearing sliver gradually more influence over
        // framing. Every shore wide enough to land on gets full weight.
        const reveal = smooth(clamp(q.r / 0.987))
        const x = mix(p.x, q.x, reveal),
          depth = mix(u, q.u, reveal)
        include(x, -0.32, depth, q.r)
        include(
          x - (q.i === 0 ? 0.34 : 0),
          Math.min(3.128, q.r * 2.83),
          depth - q.r * 0.613,
          Math.min(q.r, 0.423),
        )
      }
    } else {
      for (const bed of game.grounds) {
        const limits = span(game.cut, bed.z1, bed.z2, bed.w1, bed.w2)
        if (!limits) continue
        for (const x of [bed.x1, bed.x2]) {
          for (const d of limits) {
            include(x, -0.75, d, 0.089)
            include(x, 0.69, d, 0.117)
          }
        }
      }
      if (game.cut.c > 0.57) {
        include(0, 4.52, -2.36, 0.1)
        for (const s of [-1, 1]) include(5.32 * s, 3.57, -2.66, 0.714)
      } else {
        include(p.x, 2.994, 0)
      }
    }
    include(p.x, 1.523, u, 0.339)
    const fit = narrow ? 1.058 : this.loom ? 1.321 : 1.101
    const size = Math.max(
      (t - b) * (narrow ? (this.loom ? 1.908 : 1.774) : 1.318 + small * 0.365),
      ((r - l) * fit) / aspect,
      this.loom ? 7.63 : 8.562,
    )
    const focus = clamp((this.zoom - 1) * 0.928)
    const chart = this.loom && !narrow ? -0.071 * size * aspect : 0
    const midX = mix((l + r) * 0.5 + chart, p.x * co - u * si, focus)
    const midV = mix(
      (b + t) * 0.5 - size * (narrow ? (this.loom ? 0.004 : 0.021) : 0.027),
      cp * 0.68 - sp * (p.x * si + u * co),
      focus,
    )
    const result = { az, pitch, x: midX * co, z: -midX * si, y: midV / cp, size: size / this.zoom }
    if (won > 0) {
      const f = smooth(clamp(won / (quiet ? 0.24 : 1.96)))
      const x = this.loom ? -2.36 : 0,
        z = this.loom ? 3.25 : -1.91
      result.az = mix(az, this.loom ? 0.11 : -0.198, f)
      result.pitch = mix(pitch, 0.322, f)
      result.x = mix(result.x, x - (narrow ? 0 : Math.min(2.42, aspect * 1.528)), f)
      result.y = mix(result.y, narrow ? (this.loom ? 2.656 : 3.543) : this.loom ? 1.323 : 1.851, f)
      result.z = mix(result.z, z - 0.36, f)
      result.size = mix(
        result.size,
        narrow ? Math.max(9.26, (this.loom ? 5.51 : 7.486) / aspect) : this.loom ? 6.176 : 7.544,
        f,
      )
    }
    if (!this.pose) this.pose = result
    for (const k of ['x', 'y', 'z', 'size']) this.pose[k] = damp(this.pose[k], result[k], dt, quiet ? 42 : 9)
    this.pose.az = result.az
    this.pose.pitch = result.pitch
    return this.pose
  }
  frame(p, dt, amount, won, quiet = false) {
    this.az = damp(this.az, this.targetAz, dt, quiet ? 30 : 9)
    this.pitch = damp(this.pitch, this.targetPitch, dt, 12)
    if (this.advanced) return this.advancedFrame(p, dt, won, quiet)
    const blend = smooth(amount),
      a = this.endFrame(p, false),
      b = this.endFrame(p, true)
    const result = { az: this.az, pitch: this.pitch + 0.073 * blend }
    for (const k of ['x', 'y', 'z', 'size']) result[k] = mix(a[k], b[k], blend)
    result.size += Math.sin(Math.PI * amount) * 0.79
    // Within the locked room a steeper look separates the sun from
    // the two floor inlays in screen space.
    const inner = !this.lesson && !this.ferry && inside(p) ? 1 - blend : 0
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
    if (won > 0 && this.lesson) {
      const f = smooth(clamp(won / (quiet ? 0.24 : 1.694)))
      const aspect = this.surface.env.aspect.value
      const close = aspect < 0.9,
        fox = this.lesson.fox
      const shift = close ? 0 : Math.min(2.224, aspect * 1.021)
      result.x = mix(result.x, (fox ? 2.283 : 1.436) - shift, f)
      result.y = mix(result.y, close ? 1.753 : 0.92, f)
      result.z = mix(result.z, fox ? -0.487 : this.lesson.axis ? -4.016 : 0, f)
      result.size = mix(
        result.size,
        close ? Math.max(6.07, 4.379 / aspect) : Math.max(4.883, 6.692 / aspect),
        f,
      )
      result.pitch = mix(result.pitch, fox ? 0.293 : 0.424, f)
      result.az = mix(result.az, fox ? -0.218 : -0.167, f)
    } else if (won > 0) {
      const f = smooth(clamp(won / 2))
      const narrow = this.surface.env.aspect.value < 1
      result.x = mix(result.x, narrow ? 4.44 : 2.96, f)
      result.y = mix(result.y, narrow ? 2.45 : 1.52, f)
      result.z = mix(result.z, -0.29, f)
      result.size = mix(result.size, narrow ? 10.53 : 7.24, f)
      result.pitch = mix(result.pitch, 0.398, f)
      result.az = mix(result.az, homeAz + 0.135, f)
      if (this.ferry) {
        result.x = mix(result.x, narrow ? 4.42 : 2.81, f)
        result.y = mix(result.y, narrow ? 2.82 : 1.53, f)
        result.z = mix(result.z, -0.683, f)
        result.pitch = mix(result.pitch, 0.35, f)
        result.size = mix(
          result.size,
          narrow ? Math.max(10.47, 5.21 / this.surface.env.aspect.value) : 7.805,
          f,
        )
      }
    }
    if (!this.pose) this.pose = result
    for (const k of ['x', 'y', 'z', 'size']) this.pose[k] = damp(this.pose[k], result[k], dt, quiet ? 42 : 16)
    this.pose.az = result.az
    this.pose.pitch = result.pitch
    return this.pose
  }
}
