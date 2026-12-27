import * as T from 'three'
import { greenwood } from './garden.js'
import { renderer } from './render.js'
import { clamp, smooth, span, grounds, gate, inside, height } from './world.js'
import { sliced } from './slice.js'
import { land, pathStones, aviary, moonGate, stairRails } from './architecture.js'
import { hare } from './hare.js'
import { magic, ring } from './light.js'
import { sounds } from './sounds.js'
import { pond, breeze } from './pond.js'
import { Play, padAt } from './play.js'
import { sectionMap } from './diagram.js'
import { Framing } from './camera.js'

const $ = (id) => document.getElementById(id)
const canvas = $('garden'),
  audio = sounds(),
  game = new Play(audio),
  motion = matchMedia('(prefers-reduced-motion: reduce)')
let surface
try {
  surface = renderer(canvas)
} catch (error) {
  $('loading').textContent = 'This garden needs WebGL 2. Try enabling hardware acceleration in your browser.'
  throw error
}
const { scene, paint, earth, camera } = surface
const models = [land(), pathStones(), aviary(), moonGate(), stairRails()].map((m) => sliced(scene, m, earth))
const grove = greenwood(surface),
  bunny = hare(scene, paint.clone()),
  spark = magic(surface, grove),
  framing = new Framing(surface)
const water = pond(surface),
  wind = breeze(surface)
const diagram = sectionMap(game)
const pointer = ring(scene, 0.218, 0.029, 0xffef87)
const preview = ring(scene, 0.175, 0.027, 0xfff4af)
pointer.visible = preview.visible = false
let previewUntil = 0

let lastCut = null,
  prev = performance.now(),
  time = 0,
  toastUntil = 0,
  wasLit = false,
  wasWon = false,
  ready = false
const keys = new Set()
function toast(message) {
  $('toast').textContent = message
  $('toast').classList.add('show')
  toastUntil = time + 2.55
}
function hint(open, extra = false) {
  $('help').hidden = !open
  $('hint').setAttribute('aria-expanded', String(open))
  if (open) {
    $('clue').textContent = game.hint(extra)
    $('detail').hidden = extra || game.hint(true) === game.hint(false)
    $('undo').hidden = !!game.turn || !game.history.length
  }
}
function undo() {
  if (game.turn || game.won || !game.history.length) return
  stopPreview()
  game.undo()
  hint(false)
  $('toast').classList.remove('show')
}
function reset() {
  game.reset()
  framing.home()
  hint(false)
  framing.pose = null
  $('complete').hidden = true
  $('toast').classList.remove('show')
  document.body.classList.remove('won')
  keys.clear()
  stopPreview()
  diagram.close()
  lastCut = null
  wasLit = false
  wasWon = false
  audio.button()
}
function rotate(hold = false) {
  stopPreview()
  hint(false)
  game.rotate(hold)
}
function updateButtons() {
  for (const [id, title, icon, shortcut] of [
    ['sound', audio.enabled() ? 'Mute' : 'Unmute', audio.enabled() ? 'speaker' : 'mute', 'M'],
    [
      'screen',
      document.fullscreenElement ? 'Exit full screen' : 'Full screen',
      document.fullscreenElement ? 'contract' : 'expand',
      'F',
    ],
  ]) {
    $(id).title = title + ' (' + shortcut + ')'
    $(id).setAttribute('aria-label', title)
    $(id)
      .querySelector('use')
      .setAttribute('href', '#' + icon)
  }
}
function full() {
  const req = document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen?.()
  req?.catch(() => toast('Full screen is unavailable here.'))
}
$('screen').hidden = !document.fullscreenEnabled
document.addEventListener('fullscreenchange', updateButtons)
updateButtons()
for (const [id, action] of Object.entries({
  sound: () => {
    audio.toggle()
    updateButtons()
  },
  hint: () => hint($('help').hidden),
  detail: () => hint(true, true),
  hide: () => hint(false),
  screen: full,
  restart: reset,
  again: reset,
  undo,
  q: () => framing.rotate(-1),
  e: () => framing.rotate(1),
})) {
  $(id).addEventListener('click', (e) => {
    if (e.detail > 0) e.currentTarget.blur()
    action()
  })
}
const hotkeys = {
  KeyI: 'compass',
  KeyF: 'screen',
  KeyH: 'hint',
  KeyM: 'sound',
  KeyQ: 'q',
  KeyE: 'e',
  KeyR: 'restart',
}
const moveCodes = new Set(['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'])
const keycaps = Array.from(document.querySelectorAll('kbd')).map((el) => [el, 'Key' + el.textContent])
function blur() {
  keys.clear()
  game.held = false
}
window.addEventListener('blur', blur)
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return
  const k = e.code
  if (k === 'Space' && e.target.tagName === 'BUTTON' && e.target.matches(':focus-visible')) return
  if (!(k in hotkeys || moveCodes.has(k) || ['Space', 'Escape', 'KeyZ', 'Enter', 'KeyC'].includes(k))) return
  if (k === 'Enter' && e.target.tagName === 'BUTTON') return
  e.preventDefault()
  if (e.repeat) return
  audio.start()
  if (k === 'Escape') {
    hint(false)
    diagram.close()
    return
  }
  if (k in hotkeys) {
    $(hotkeys[k]).click()
    return
  }
  if (game.won) {
    if (k === 'Enter' && game.won > 2.42) reset()
    return
  }
  if (k === 'KeyZ') undo()
  if (k === 'KeyC') framing.home()
  if (k === 'Space') rotate(true)
  if (moveCodes.has(k)) {
    hint(false)
    keys.add(k)
  }
})
window.addEventListener('keyup', (e) => {
  keys.delete(e.code)
  if (e.code === 'Space') game.held = false
})
window.addEventListener('pointerdown', audio.start, { capture: true })
let scrubX
$('turn').addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return
  e.preventDefault()
  $('turn').setPointerCapture(e.pointerId)
  scrubX = e.clientX
  rotate(true)
})
$('turn').addEventListener('pointermove', (e) => {
  if (!$('turn').hasPointerCapture(e.pointerId)) return
  const dx = e.clientX - scrubX
  if (Math.abs(dx) >= 1) {
    game.scrub(dx / Math.min(350, innerWidth * 0.7))
    scrubX = e.clientX
  }
})
for (const type of ['pointerup', 'lostpointercapture', 'pointercancel'])
  $('turn').addEventListener(type, () => {
    game.held = false
  })
$('turn').addEventListener('click', (e) => {
  if (e.detail === 0) rotate()
})

const ray = new T.Raycaster(),
  marker = new T.Vector3(),
  v = new T.Vector3()
function pixel(x, y, z) {
  const pos = v.set(x, y, z).project(camera)
  return [innerWidth * (0.5 + pos.x / 2), innerHeight * (0.5 - pos.y / 2)]
}
function target(X, Y) {
  const { axis, cut } = game
  const scale = innerHeight / framing.pose.size
  const close = (x, y, z, rad) => {
    const [a, b] = pixel(x, y, z)
    return Math.hypot(X - a, Y - b) < Math.max(scale * rad, 18)
  }
  if (!game.taken && spark.sun.g.visible && close(...spark.sun.g.position.toArray(), 0.53)) return [0, 0]
  if (spark.portal.root.visible && close(...spark.portal.root.position.toArray(), 0.96))
    return [gate.x, axis ? 0 : gate.z]
  for (const { g, l } of spark.pads) {
    if (g.visible && close(g.position.x, l.y + 0.08, g.position.z, 0.535)) return [l.x, g.position.z]
  }
  ray.setFromCamera({ x: (X / innerWidth) * 2 - 1, y: 1 - (Y / innerHeight) * 2 }, camera)
  let best = 1e6,
    hit = null
  for (const bed of grounds) {
    const s = span(cut, bed.z1, bed.z2, bed.w1, bed.w2)
    if (!s) continue
    const t = (bed.y + 0.05 - ray.ray.origin.y) / ray.ray.direction.y
    ray.ray.at(t, marker)
    const x = clamp(marker.x, bed.x1, bed.x2),
      u = clamp(marker.z, s[0], s[1])
    const score = Math.hypot(marker.x - x, marker.z - u)
    if (score < 0.24 && score < best) {
      best = score
      hit = [x, u]
    }
  }
  return hit
}
let pointerDown,
  dragged = false,
  spanAtDown = 0,
  zoomAtDown = 1
function stopPreview() {
  preview.visible = false
  previewUntil = 0
  canvas.style.cursor = ''
}
canvas.addEventListener('pointerleave', stopPreview)
function hover(x, y) {
  if (!framing.pose || game.turn || game.point || game.won || game.moving) return
  const dst = target(x, y)
  if (!dst) {
    stopPreview()
    return
  }
  const [a, u] = dst
  const h = height(a, game.axis ? game.p.z : u, game.axis ? u : game.p.w)
  if (h === null) {
    stopPreview()
    return
  }
  preview.position.set(a, h + 0.106, u)
  preview.visible = true
  previewUntil = time + 1.23
  canvas.style.cursor = 'pointer'
}
const touches = new Map()
const distance = () => {
  const [a, b] = Array.from(touches.values())
  return Math.hypot(a.x - b.x, a.y - b.y)
}
canvas.addEventListener('pointerdown', (e) => {
  if (game.won) return
  stopPreview()
  hint(false)
  document.activeElement?.blur()
  canvas.setPointerCapture(e.pointerId)
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
  pointerDown = { x: e.clientX, y: e.clientY }
  dragged = e.button !== 0 || touches.size > 1
  if (touches.size === 2) {
    spanAtDown = distance()
    zoomAtDown = framing.zoom
  }
})
canvas.addEventListener('contextmenu', (e) => e.preventDefault())
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse' && !e.buttons) hover(e.clientX, e.clientY)
  if (!touches.has(e.pointerId) || game.won) return
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (touches.size > 1) {
    framing.zoom = clamp((zoomAtDown * distance()) / Math.max(1, spanAtDown), 0.69, 2.2)
    return
  }
  if (!pointerDown) return
  const dx = e.clientX - pointerDown.x,
    dy = e.clientY - pointerDown.y
  if (!dragged && Math.hypot(dx, dy) < 6) return
  pointerDown = { x: e.clientX, y: e.clientY }
  dragged = true
  framing.drag(dx, dy)
})
function offPointer(e) {
  touches.delete(e.pointerId)
  pointerDown = null
}
canvas.addEventListener('pointercancel', offPointer)
canvas.addEventListener('pointerup', (e) => {
  if (pointerDown && !dragged && !game.turn && !game.won) {
    const dest = target(e.clientX, e.clientY)
    if (dest && !game.go(...dest)) {
      const range = Math.hypot(game.p.x - dest[0], game.p[game.axis ? 'w' : 'z'] - dest[1])
      if (range > 0.65) toast('No path in this slice.')
    }
  }
  offPointer(e)
})
canvas.addEventListener(
  'wheel',
  (e) => {
    if (e.ctrlKey || game.won) return
    e.preventDefault()
    framing.zoom = clamp(framing.zoom * Math.exp(-e.deltaY * 0.0011), 0.69, 2.2)
  },
  { passive: false },
)

let lastCompass
function compass(view) {
  const key = [view.az, view.pitch, game.amount].map((a) => Math.round(a * 200)).join('/')
  if (lastCompass === key) return
  lastCompass = key
  const co = Math.cos(view.az),
    si = Math.sin(view.az),
    sp = Math.sin(view.pitch),
    cp = Math.cos(view.pitch)
  function line(name, x, y, k = 1, labelOffset = 0) {
    const g = $('axis' + name)
    const x0 = x * 28 * k,
      y0 = y * 28 * k
    g.setAttribute('opacity', clamp(k / 0.49))
    g.querySelector('path').setAttribute('d', 'M0 0 L' + x0 + ' ' + y0)
    const t = g.querySelector('text')
    const angle = Math.atan2(y, x)
    t.setAttribute('x', x0 + Math.cos(angle) * 9 + labelOffset)
    t.setAttribute('y', y0 + Math.sin(angle) * 9)
  }
  let clearance = 0
  for (const [x, y] of [
    [co, sp * si],
    [-si, sp * co],
  ]) {
    if (y < 0 && Math.abs(x) < 0.31 && Math.abs(y + cp) < 0.51) clearance = x > 0 ? -11 : 11
  }
  line('X', co, sp * si)
  line('Y', 0, -cp, 1, clearance)
  line('Z', -si, sp * co, clamp(1 - 2 * game.amount))
  line('W', -si, sp * co, clamp(2 * game.amount - 1))
}
function updateUI(view) {
  compass(view)
  diagram.update()
  $('turn').classList.toggle('active', !!game.turn)
  $('turn').classList.toggle('aligned', !!padAt(game.p))
  $('turn').querySelector('svg').style.transform = 'rotate(' + game.amount * 90 + 'deg)'
  for (const [el, k] of keycaps) el.classList.toggle('on', keys.has(k))
  if (time > toastUntil) $('toast').classList.remove('show')
  document.body.classList.toggle('inside', (inside(game.p) && game.amount < 0.65) || framing.zoom > 1.17)
  document.body.classList.toggle('night', game.p.w < -2.72 && game.amount < 0.45)
  if (wasLit !== !!game.taken || (!game.taken && document.body.classList.contains('lit'))) {
    wasLit = !!game.taken
    document.body.classList.toggle('lit', wasLit)
    $('objective').textContent = wasLit ? 'Carry the sun to the moon gate.' : 'Free the sun from its cage.'
    if (wasLit && !game.won) toast('You caught the sun.')
    else $('toast').classList.remove('show')
  }
  if (!wasWon && game.won) {
    wasWon = true
    hint(false)
    $('toast').classList.remove('show')
    document.body.classList.add('won')
    framing.home()
    blur()
  }
  if (game.won > 2.4 && $('complete').hidden) {
    $('complete').hidden = false
    $('again').focus({ preventScroll: true })
  }
}
function step(now) {
  const dt = clamp((now - prev) / 1000, 0, 0.065)
  prev = now
  time += dt
  const key = (a, b) => Number(keys.has(a) || keys.has(b))
  const [dx, du] = framing.axes(
    key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft'),
    key('KeyS', 'ArrowDown') - key('KeyW', 'ArrowUp'),
  )
  game.update(dt, game.turn ? key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft') : dx, du, motion.matches)
  const { p, cut, amount, taken, won } = game
  const view = framing.frame(p, dt, amount, won, motion.matches)
  if (lastCut !== cut) {
    for (const obj of models) obj.update(cut)
    grove.update(cut)
    lastCut = cut
  }
  bunny.root.position.set(p.x, game.y, cut.depth(p.z, p.w))
  surface.env.hare.value.copy(bunny.root.position).y += 0.69
  surface.env.turn.value = amount
  bunny.pose(
    dt,
    time,
    game.face,
    game.moving ? 1 : 0,
    smooth(clamp((won - 2.27) * 3)) * smooth(clamp(4.5 - won)),
  )
  spark.update(p, cut, time, taken, won, view, game.y)
  pointer.visible = !!game.point
  if (preview.visible) {
    if (game.moving || game.turn || game.won || previewUntil < time) stopPreview()
    else preview.material.opacity = 0.86 * smooth(clamp((previewUntil - time) * 3))
  }
  if (game.point) {
    const { x, u } = game.point
    const y = height(x, game.axis ? p.z : u, game.axis ? u : p.w)
    pointer.position.set(x, (y ?? p.y) + 0.11, u)
    pointer.scale.setScalar(1 + 0.12 * Math.sin(time * 8))
  }
  updateUI(view)
  water.update(time, cut, won)
  wind.update(time, cut, won)
  surface.draw(view, time, clamp(-p.w / 4) * (1 - cut.s * 0.79), clamp(p.w / 4) * (1 - cut.s * 0.79))
  if (!ready) {
    ready = true
    $('loading').classList.add('ready')
    setTimeout(() => $('loading').remove(), 680)
  }
  requestAnimationFrame(step)
}
requestAnimationFrame(step)

// Expose deterministic walkthrough fixtures only in the local development bundle.
if (__DEV__) window.gardenTest = { game, surface, framing, pixel, spark, grove, models, target }
