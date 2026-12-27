import * as T from 'three'
import { Model, TAU, random, group } from './geometry.js'
import { gate, links, smooth, clamp, mix, inside, sunReach } from './world.js'
import { oval } from './slice.js'
import { accents } from './architecture.js'

export function radial(stops) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d'),
    f = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [x, a] of stops) f.addColorStop(x, 'rgba(255,255,255,' + a + ')')
  g.fillStyle = f
  g.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(c)
}
let glint, blur
export function glow(parent, color, size, opacity, through = false) {
  glint ??= radial([
    [0, 1],
    [0.12, 0.87],
    [0.31, 0.41],
    [0.57, 0.108],
    [0.86, 0.017],
    [1, 0],
  ])
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: glint,
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      depthTest: !through,
      blending: T.AdditiveBlending,
    }),
  )
  sprite.scale.set(size, size, 1)
  sprite.renderOrder = 3
  parent.add(sprite)
  return sprite
}
export function shadow(parent, w, d, opacity = 0.56) {
  blur ??= radial([
    [0, 1],
    [0.29, 0.87],
    [0.66, 0.35],
    [1, 0],
  ])
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      color: 0x19141b,
      map: blur,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -0.7,
    }),
  )
  mesh.rotation.x = -Math.PI / 2
  parent.add(mesh)
  return mesh
}
export function ring(parent, r, width, col, opacity = 1) {
  const mesh = new T.Mesh(
    new T.RingGeometry(r - width, r, 80),
    new T.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  mesh.rotation.x = -Math.PI / 2
  parent.add(mesh)
  return mesh
}
const { tile, brass, gold, jade, ink, ivory } = accents
export function landing(screen, l, w) {
  const g = group(screen.scene, l.x, l.y, 0),
    m = new Model(),
    trim = new Model()
  m.disc(0, 0.026, 0, 0.662, 0.662, 0.071, tile, 16, ink, TAU / 32)
  m.disc(0, 0.065, 0, 0.61, 0.61, 0.015, brass, 24, gold)
  m.disc(0, 0.076, 0, 0.564, 0.564, 0.017, ink, 24, jade)
  m.mesh(g, screen.earth)
  for (let i = 0; i < 8; i++) {
    const a = (TAU * i) / 8,
      r = i % 2 ? 0.288 : 0.49
    const p = (angle, d) => [Math.cos(angle) * d, 0.088, Math.sin(angle) * d]
    trim.face([p(a - 0.48, 0.148), p(a, r), p(a + 0.48, 0.148), p(a, 0.112)], i % 2 ? 0xffbe53 : 0xffe7a2)
    if (i % 2) trim.disc(...p(a, 0.414), 0.034, 0.034, 0.008, gold, 5)
  }
  trim.disc(0, 0.087, 0, 0.078, 0.078, 0.008, ivory, 12)
  trim.mesh(g, screen.lit, false)
  const circle = ring(g, 0.674, 0.022, 0xffef9e)
  circle.position.y = 0.077
  const pulse = ring(g, 0.685, 0.018, 0xffeb9c)
  const halo = glow(g, 0xffbd3d, 1.58, 0.26)
  halo.position.y = 0.125
  const ao = shadow(g, 1.8, 1.8, 0.4)
  ao.position.y = 0.012
  return {
    g,
    l,
    w,
    update(cut, p, time) {
      const hit = oval(cut, l.z, w, l.dz - 0.088, 1.325)
      g.visible = !!hit
      if (!hit) return
      const r = hit.r
      g.position.z = hit.u
      g.scale.set(r, 1, r)
      const close = Math.hypot(p.x - l.x, p.w - w, p.z - l.z) < 0.89
      const wave = (time * 0.56) % 1
      circle.material.opacity = close ? 0.9 : 0.47 + 0.28 * Math.sin(time * 3)
      pulse.position.y = 0.084 + 0.22 * wave
      pulse.material.opacity = (close ? 0.65 : 0.25) * (1 - wave)
      pulse.scale.setScalar(1 + 0.26 * wave)
      halo.material.opacity = (close ? 0.29 : 0.14) + 0.087 * Math.sin(time * 3)
    },
  }
}

function sunDisk(screen) {
  const g = group(screen.scene)
  const bulb = new T.Mesh(new T.SphereGeometry(0.291, 35, 18), new T.MeshBasicMaterial({ color: 0xfff9c4 }))
  g.add(bulb)
  const sun = new Model()
  for (let j = 0; j < 20; j++) {
    const t = (j * TAU) / 20,
      r = j % 2 ? 0.42 : 0.525
    sun.face(
      [
        [0.313 * Math.cos(t - 0.097), 0.313 * Math.sin(t - 0.097), 0],
        [r * Math.cos(t), r * Math.sin(t), 0],
        [0.313 * Math.cos(t + 0.097), 0.313 * Math.sin(t + 0.097), 0],
      ],
      0xffdb55,
    )
  }
  const rays = sun.mesh(g, screen.lit, false)
  const halo1 = glow(g, 0xffb019, 2.52, 1.06, true),
    halo2 = glow(g, 0xff8525, 4.13, 0.53, true)
  const shine = glow(g, 0xffb41b, 1.2, 0.92)
  const light = new T.PointLight(0xff9a22, 5.1, 3.8, 1.5)
  screen.scene.add(light)
  const m = new Model(),
    rng = random(509)
  for (let i = 0; i < 28; i++) {
    const t = rng(0, TAU),
      r = rng(0.38, 0.8)
    m.ball(Math.cos(t) * r, rng(-0.54, 0.6), Math.sin(t) * r, 0.015, rng(0.015, 0.05), 0.015, 0xffe478, 4, 3)
  }
  const motes = m.mesh(g, screen.lit, false)
  const target = new T.Vector3(),
    orb = new T.Vector3(),
    entry = new T.Vector3()
  let previous = false
  return {
    g,
    update(p, cut, time, taken, won, view) {
      const has = taken > 0
      const hit = oval(cut, 0, 0, sunReach, sunReach)
      const v = hit?.r || 0
      const y = 1.28 + 0.059 * Math.sin(2.33 * time)
      const actor = cut.depth(p.z, p.w)
      if (!has) {
        orb.set(0, y, hit?.u || 0)
      } else {
        if (!previous) entry.copy(orb)
        const phase = time * 1.72
        const d = 0.57 + 0.081 * Math.cos(phase)
        const x = p.x + d * Math.cos(view.az),
          z = actor - d * Math.sin(view.az)
        // Rise clear of the brass crossbar, then settle alongside the hare.
        const lift = 0.46 * smooth(clamp(1.7 - Math.hypot(p.x, p.w))) * cut.c
        target.set(x, p.y + 1.23 + lift + 0.102 * Math.cos(time * 3), z)
        orb.lerpVectors(entry, target, smooth(clamp(taken / 0.62)))
        if (won > 0) {
          target.set(gate.x, gate.y + 1.189, gate.z + 0.11)
          orb.lerp(target, smooth(clamp((won - 0.28) / 1.32)))
        }
      }
      previous = has
      const scale = has
        ? mix(1, 0.52, smooth(clamp(taken / 0.58))) +
          0.27 * Math.exp(-taken * 6) +
          0.44 * smooth(clamp(won / 1.53))
        : v
      g.visible = scale > 0.002
      g.position.copy(orb)
      g.scale.setScalar(scale)
      light.position.copy(orb)
      const near = inside(p) ? 0.65 : 1
      light.intensity = g.visible ? (2.45 + 0.23 * Math.sin(time * 4)) * scale * near : 0
      halo1.material.opacity = ((has ? 0.65 : 0.84) + 0.104 * Math.sin(2.67 * time)) * near
      halo2.material.opacity = 0.385 * near + (won > 0 ? 0.15 * smooth(clamp(won / 2)) : 0)
      shine.scale.setScalar(1.07 + Math.sin(time * 3) * 0.06)
      motes.rotation.y = 0.72 * time
      rays.rotation.order = 'YXZ'
      rays.rotation.set(-view.pitch, view.az, 0.21 * time)
    },
  }
}

function moonPortal(screen) {
  const root = group(screen.scene, gate.x, gate.y + 1.047, 0)
  const shell = group(root)
  const disk = new T.Mesh(
    new T.CircleGeometry(0.99, 72),
    new T.ShaderMaterial({
      uniforms: { time: screen.env.time, progress: { value: 0 }, lit: { value: 0 } },
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
      varying vec2 p;
      uniform float progress,lit,time;
      void main(){
        float r=length(p);
        float a=atan(p.y,p.x);
        float h=sin(9.*r-2.*time+.6*sin(5.*a+3.*r+time))*0.5+.5;
        float m=smoothstep(.72,1.,r);
        vec3 col=mix(vec3(.006,.122,.163),vec3(.09,.56,.58),.37*h+m+.21*p.y);
        float haze=pow(r,12.);
        col+=haze*vec3(.23,.71,.64);
        col+=lit*vec3(.16,.11,.015)*h;
        col=mix(col,vec3(.735,.273,.026)+h*vec3(.29,.386,.155),progress);
        gl_FragColor=vec4(col,.77+.15*m+.079*progress);
        #include <colorspace_fragment>
      }`,
    }),
  )
  shell.add(disk)
  const moon = new Model()
  moon.arch(0, 0, 0.038, 0.82, 0.014, 0.015, 0xacebdc, 0, TAU, 60)
  for (let i = 0; i < 32; i++) {
    const a = (TAU * i) / 32
    moon.ball(Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0.035, 0.012, 0.012, 0.016, 0xb8ffec, 4, 3)
  }
  const dots = moon.mesh(shell, screen.lit, false)
  const crescent = new Model()
  for (let i = 0; i < 22; i++) {
    const a = 0.87,
      b = TAU + 0.04
    const row = (t) => {
      const v = mix(a, b, t),
        r = 0.085 * Math.sin(Math.PI * t)
      return [
        [-r, -0.017],
        [r, -0.017],
        [r, 0.017],
        [-r, 0.017],
      ].map(([dr, dz]) => [(0.373 + dr) * Math.cos(v), (0.373 + dr) * Math.sin(v), 0.072 + dz])
    }
    crescent.loft(row(i / 22), row((i + 1) / 22), 0xffecb2)
  }
  const icon = crescent.mesh(shell, screen.lit, false)
  const glowMoon = glow(shell, 0x6fffe0, 1.9, 0.45)
  glowMoon.position.z = 0.19
  return {
    root,
    update(cut, time, lit, won) {
      const hit = oval(cut, gate.z, 0, 0.225, 1.195)
      root.visible = !!hit && cut.c > 0.07
      if (!root.visible) return
      root.position.z = hit.u
      shell.scale.setScalar(smooth(clamp(hit.r * 1.72)) * smooth(clamp(cut.c * 1.52)))
      dots.rotation.z = time * 0.129
      icon.rotation.z = Math.sin(time * 1.08) * 0.083
      icon.position.y = 0.061 * Math.cos(time * 1.48)
      icon.visible = won < 0.5
      glowMoon.material.opacity = 0.45 + Math.sin(time * 2.7) * 0.09
      disk.material.uniforms.progress.value = smooth(clamp((won - 0.42) / 1.31))
      disk.material.uniforms.lit.value = lit ? 1 : 0
    },
  }
}
export function magic(screen, grove) {
  const sun = sunDisk(screen),
    portal = moonPortal(screen)
  const foot = shadow(screen.scene, 0.79, 0.575, 0.62)
  const pads = links.flatMap((l) => [landing(screen, l, 0), landing(screen, l, l.side * 4)])
  const lamps = []
  for (const node of grove.plants) {
    const lamp = node.rz < 0.6
    const ao = shadow(node.g, lamp ? 0.91 : 1.75, lamp ? 0.91 : 1.64, 0.52)
    ao.position.y = 0.019
    if (lamp) {
      const sprite = glow(node.g, node.w < 0 ? 0x55ffff : 0xff9b27, 1.35, 0.67, true)
      sprite.position.y = 0.621
      lamps.push(sprite)
    }
  }
  return {
    sun,
    portal,
    pads,
    update(p, cut, time, taken, won, view, feetY) {
      foot.position.set(p.x, feetY + 0.012, cut.depth(p.z, p.w))
      sun.update(p, cut, time, taken, won, view)
      portal.update(cut, time, taken > 0, won)
      for (const pad of pads) pad.update(cut, p, time)
      for (const [i, lamp] of lamps.entries())
        lamp.material.opacity = 0.69 + 0.09 * Math.sin(time * 3 + i * 8) + 0.3 * clamp(won)
    },
  }
}
