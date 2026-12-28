import * as T from 'three'
import { greenwood } from './garden.js'
import { renderer } from './render.js'
import { clamp, smooth, span, gate, inside, section } from './world.js'
import { sliced } from './slice.js'
import { land, pathStones, aviary, moonGate, stairRails } from './architecture.js'
import { hare } from './hare.js'
import { magic, ring } from './light.js'
import { sounds } from './sounds.js'
import { pond, breeze } from './pond.js'
import { Play, padAt } from './play.js'
import { sectionMap } from './diagram.js'
import { Framing } from './camera.js'
import { FerryPlay, crossings, cell, channel, bell } from './ferry.js'
import { nightGarden } from './night.js'
import { chart } from './chart.js'
import { group } from './geometry.js'
import { Lesson, lessons } from './lessons.js'
import { trainingGarden } from './training.js'
import { MillPlay } from './advanced.js'
import { millGarden } from './mill.js'
import { LoomPlay } from './loom.js'
import { observatory } from './observatory.js'
import { instruments } from './instrument.js'

const $ = (id) => document.getElementById(id)
const gameTitle = document.title
const canvas = $('garden'),
  audio = sounds(),
  motion = matchMedia('(prefers-reduced-motion: reduce)')
let surface
try {
  surface = renderer(canvas)
} catch (error) {
  $('loading').textContent = 'This garden needs WebGL 2. Try enabling hardware acceleration in your browser.'
  throw error
}
const { scene, paint, earth, camera } = surface
const bunny = hare(scene, paint.clone()),
  framing = new Framing(surface)
const gardens = new Map()
const levelsById = {
  'first-bloom': {
    button: 'bloom',
    title: 'First Bloom',
    icon: 'lotusIcon',
    end: 'In bloom',
    text: 'You found a bridge by turning on a jade disc.',
    next: 'foxfire',
    steps: 3,
  },
  foxfire: {
    button: 'fire',
    title: 'Foxfire',
    icon: 'foxIcon',
    end: 'A light for two',
    text: 'You carried the spark through two turns.',
    next: 'caged-sun',
    steps: 5,
  },
  'caged-sun': {
    button: 'first',
    title: 'The Caged Sun',
    icon: 'sun',
    end: 'Dawn returns',
    text: 'The sun is free.',
    next: 'moon-ferry',
  },
  'moon-ferry': {
    button: 'second',
    title: 'The Moon Ferry',
    icon: 'crescent',
    end: 'The bell sings',
    text: 'Two koi, together again.',
    next: 'kite-mill',
  },
  'kite-mill': {
    button: 'third',
    title: 'The Kite Mill',
    icon: 'kiteIcon',
    end: 'On the wind',
    text: 'Both kites fly over the mill.',
    next: 'star-loom',
  },
  'star-loom': {
    button: 'fourth',
    title: 'The Star Loom',
    icon: 'starIcon',
    end: 'A sky of gold',
    text: 'Seven threads, one constellation.',
    next: 'caged-sun',
  },
}
const earned = new Set()
function badge(id) {
  const label = $(levelsById[id].button).querySelector('small')
  label.textContent =
    'Tutorial ' + (id === 'first-bloom' ? '1' : '2') + (earned.has(id) ? '  ·  Complete' : '')
}
for (const id of Object.keys(lessons)) {
  try {
    if (localStorage.getItem('garden.' + id) === 'complete') earned.add(id)
  } catch {}
  badge(id)
}
// Pin the default for this page load so Back returns to the garden
// the player left, even after they have earned a tutorial badge.
const welcome = Object.keys(lessons).find((id) => !earned.has(id)) ?? 'caged-sun'
function loadGarden(id) {
  const local = { ...surface, scene: group(scene) }
  if (Object.hasOwn(lessons, id)) {
    const game = new Lesson(audio, id)
    return { game, root: local.scene, ...trainingGarden(local, game) }
  }
  if (id === 'kite-mill' || id === 'star-loom') {
    const loom = id === 'star-loom'
    const game = loom ? new LoomPlay(audio) : new MillPlay(audio)
    return { game, root: local.scene, ...(loom ? observatory(local, game) : millGarden(local, game)) }
  }
  if (id === 'moon-ferry') return { ...nightGarden(local), game: new FerryPlay(audio), root: local.scene }
  const models = [land(), pathStones(), aviary(), moonGate(), stairRails()].map((m) =>
    sliced(local.scene, m, earth),
  )
  const grove = greenwood(local),
    spark = magic(local, grove),
    water = pond(local),
    wind = breeze(local)
  return { game: new Play(audio), root: local.scene, models, grove, spark, water, wind }
}
let game,
  level,
  lesson,
  garden,
  moon,
  advanced,
  loom,
  suggest,
  wasAboard = false,
  lastObjective
const diagram = sectionMap()
const control = instruments(() => {
  hint(false)
  levels(false)
  stopPreview()
}, toast)
const ferryMap = chart((dir) => {
  if (!moon || game.busy) return
  hint(false)
  game.sail(dir)
}, toast)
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
function levels(open) {
  if (open) hint(false)
  $('levelList').hidden = !open
  $('levels').setAttribute('aria-expanded', String(open))
}
function choose(id) {
  levels(false)
  if (level === id) return
  location.hash = id
}
function select() {
  const hash = location.hash.slice(1)
  const id = Object.hasOwn(levelsById, hash) ? hash : welcome
  if (level === id) return
  if (game) blur()
  document.activeElement?.blur()
  level = id
  moon = id === 'moon-ferry'
  loom = id === 'star-loom'
  advanced = loom || id === 'kite-mill'
  lesson = Object.hasOwn(lessons, id)
  if (garden) garden.root.visible = false
  if (!gardens.has(id)) gardens.set(id, loadGarden(id))
  garden = gardens.get(id)
  garden.root.visible = true
  game = garden.game
  if (lesson && game.won) game.reset()
  surface.env.ferry.value = Number(moon)
  surface.env.dusk.value = Number(!!game.fox)
  surface.env.season.value = 0
  surface.env.cosmos.value = Number(loom)
  audio.score(moon || loom || !!game.fox)
  framing.advanced = advanced ? game : null
  framing.loom = loom
  control.select(advanced ? game : null, loom)
  framing.ferry = moon ? game : null
  framing.lesson = lesson ? game : null
  framing.format()
  document.body.classList.toggle('moon', moon || loom)
  document.body.classList.toggle('advanced', advanced)
  document.body.classList.toggle('loom', loom)
  document.body.classList.toggle('lesson', lesson)
  document.body.classList.toggle('foxfire', !!game.fox)
  document.body.classList.remove('lit', 'won', 'inside')
  const { title, icon, end, text, next, steps } = levelsById[id]
  $('lessonLabel').hidden = $('lessonCue').hidden = !lesson
  if (lesson) {
    $('lessonCount').textContent = 'Tutorial ' + (game.fox ? '2' : '1') + ' of 2'
    $('progress').replaceChildren(...Array.from({ length: steps }, () => document.createElement('i')))
  }
  $('title').textContent = title
  document.title = title + ' · ' + gameTitle
  canvas.setAttribute(
    'aria-label',
    title +
      '. Walk with WASD, arrows or a tap. Tap Space to change the fourth dimension.' +
      (moon
        ? ' Select glowing stops to sail.'
        : advanced
          ? ' Use J and L to ' + (loom ? 'rotate the slice.' : 'slide through seasons.')
          : ''),
  )
  for (const name of ['goalIcon', 'endIcon']) $(name).setAttribute('href', '#' + icon)
  for (const [key, value] of Object.entries(levelsById))
    $(value.button).setAttribute('aria-current', String(key === id))
  $('endTitle').textContent = end
  $('endText').textContent = text
  $('nextLabel').textContent = levelsById[next].title
  $('undoLabel').textContent = moon || advanced ? 'Undo move' : 'Undo turn'
  $('undo').title = moon || advanced ? 'Undo the last move (Z)' : 'Undo the last turn (Z)'
  $('map').setAttribute(
    'aria-label',
    moon
      ? 'Lake chart. The gold line shows the current channel.'
      : 'Section of the garden in Z and W at the hare’s position',
  )
  $('compass').title = moon ? 'Lake chart (I)' : 'Inspect the fourth dimension (I)'
  $('compass').setAttribute('aria-label', $('compass').title)
  for (const button of document.querySelectorAll('.route')) button.hidden = true
  $('complete').hidden = true
  $('toast').classList.remove('show')
  hint(false)
  levels(false)
  diagram.reset()
  ferryMap.reset()
  stopPreview()
  wasLit = !!game.taken
  wasWon = wasAboard = false
  lastObjective = lastCut = lastCompass = null
  if (__DEV__) window.gardenTest = { ...garden, game, surface, framing, pixel, target }
}
function hint(open, extra = false, guide = false) {
  if (open) levels(false)
  suggest = null
  $('help').hidden = !open
  $('hint').setAttribute('aria-expanded', String(open))
  if (open) {
    $('hintTitle').textContent = guide ? 'How to play' : 'Hint'
    $('clue').hidden = guide
    $('help').setAttribute('aria-label', $('hintTitle').textContent)
    $('clue').textContent = game.hint(extra)
    $('controlsText').textContent = advanced
      ? loom
        ? 'Select a neighboring star on the chart, drag the chart or set the angle with the slider. Walk across the beam to light a thread. Cross it a second time to erase it. Finish at the Sun.'
        : 'Slide W to walk through spring, summer and autumn. Tap a season to go straight to it. A narrow bridge limits how far you can slide. Turn in 4D to swap the Z and W controls.'
      : moon
        ? 'Select the boat to board. Choose a glowing circle on the lake or chart to sail until a reef or the shore stops you. You must stop at a koi to bring it along. Select a pier to step ashore.'
        : 'Select a spot on the ground to walk there, or use the arrow keys. The jade discs mark useful places to turn.'
    if (moon && extra && game.aboard && !game.busy) {
      const move = crossings(game.boat, game.fish, game.axis)[0]
      if (move?.axis === game.axis) {
        suggest = move.stop
        diagram.open()
      }
    }
    $('keysHelp').hidden = !(moon || advanced)
    $('keysHelp').textContent = advanced
      ? 'Use J and L to adjust the slider. Press Z to undo or C to center the view.'
      : 'With the starting view, press W or S to sail. Use A or D to step onto a pier.'
    $('detail').hidden = guide || extra || game.hint(true) === game.hint(false)
    $('undo').hidden = game.busy || !game.history.length
  }
}
function undo() {
  levels(false)
  if (game.busy || game.won || !game.history.length) return
  stopPreview()
  game.undo()
  hint(false)
  $('toast').classList.remove('show')
}
function reset() {
  levels(false)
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
  wasWon = wasAboard = false
  lastObjective = null
  audio.button()
}
function rotate(hold = false) {
  stopPreview()
  hint(false)
  levels(false)
  if (lesson) $('toast').classList.remove('show')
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
  levels: () => levels($('levelList').hidden),
  ...Object.fromEntries(Object.entries(levelsById).map(([key, { button }]) => [button, () => choose(key)])),
  skip: () => choose('caged-sun'),
  guideLink: () => hint(true, false, true),
  next: () => {
    const next = levelsById[level].next
    const other = gardens.get(next)
    if (other?.game.won) other.game.reset()
    choose(next)
  },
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
  mapUndo: undo,
  rewind: undo,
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
  Digit1: 'first',
  Digit2: 'second',
  Digit3: 'third',
  Digit4: 'fourth',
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
  control.release()
  game.held = false
}
window.addEventListener('blur', blur)
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return
  const k = e.code
  if (
    e.target === $('slider') &&
    ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'].includes(k)
  )
    return
  if (advanced && !game.won && (k === 'KeyJ' || k === 'KeyL')) {
    e.preventDefault()
    if (!e.repeat) {
      audio.start()
      control.adjust(k === 'KeyJ' ? -1 : 1, 0)
      keys.add(k)
    }
    return
  }
  if (loom && k === 'KeyI' && !game.won) {
    e.preventDefault()
    if (!e.repeat) $('atlas').classList.toggle('large')
    return
  }
  if (k === 'Space' && e.target.tagName === 'BUTTON' && e.target.matches(':focus-visible')) return
  if (!(k in hotkeys || moveCodes.has(k) || ['Space', 'Escape', 'KeyZ', 'Enter', 'KeyC'].includes(k))) return
  if (k === 'Enter' && ['BUTTON', 'A'].includes(e.target.tagName)) return
  e.preventDefault()
  if (e.repeat) return
  audio.start()
  if (k === 'Escape') {
    levels(false)
    hint(false)
    diagram.close()
    $('atlas').classList.remove('large')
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
    levels(false)
    keys.add(k)
    if (moon && game.aboard) {
      const dx = Number(k === 'KeyD' || k === 'ArrowRight') - Number(k === 'KeyA' || k === 'ArrowLeft')
      const du = Number(k === 'KeyS' || k === 'ArrowDown') - Number(k === 'KeyW' || k === 'ArrowUp')
      game.steer(...framing.axes(dx, du))
    }
  }
})
window.addEventListener('keyup', (e) => {
  keys.delete(e.code)
  if (e.code === 'KeyJ' || e.code === 'KeyL') control.release()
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
  if (!framing.pose) return null
  const { axis } = game
  const cut = game.slidingSeason ? section({ ...game.p, w: game.steering }, 0) : game.cut
  const scale = innerHeight / framing.pose.size
  const close = (x, y, z, rad) => {
    const [a, b] = pixel(x, y, z)
    return Math.hypot(X - a, Y - b) < Math.max(scale * rad, 18)
  }
  if (lesson || advanced) {
    const hit = garden.hit(close)
    if (hit) return hit
  } else if (moon) {
    const u = game.position[channel(axis)]
    if (
      !game.aboard &&
      garden.craft.boat.visible &&
      game.side === Math.sign(game.p.x) &&
      (close(0, 0, u, 1.05) || close(0, -0.565, u, 0.897))
    )
      return [0, u]
    if (garden.temple.root.visible && close(bell.x, 1.35, garden.temple.root.position.z, 1.13))
      return [bell.x, axis ? 0 : bell.z]
    if (game.aboard) {
      for (const { anchor } of garden.craft.marks) {
        if (anchor.visible && close(...anchor.position.toArray(), 0.725)) return [0, anchor.position.z]
      }
      for (const { model, k } of garden.craft.fish) {
        if (!model.visible || game.fish & k.bit) continue
        if (close(...model.position.toArray(), 0.893)) return [0, k[channel(axis)] * cell]
      }
    }
  } else {
    const { spark } = garden
    if (!game.taken && spark.sun.g.visible && close(...spark.sun.g.position.toArray(), 0.53)) return [0, 0]
    if (spark.portal.root.visible && close(...spark.portal.root.position.toArray(), 0.96))
      return [gate.x, axis ? 0 : gate.z]
    for (const { g, l } of spark.pads) {
      if (g.visible && close(g.position.x, l.y + 0.08, g.position.z, 0.535)) return [l.x, g.position.z]
    }
  }
  ray.setFromCamera({ x: (X / innerWidth) * 2 - 1, y: 1 - (Y / innerHeight) * 2 }, camera)
  if (loom) {
    ray.ray.at((0.057 - ray.ray.origin.y) / ray.ray.direction.y, marker)
    return garden.onPlane(marker.x, marker.z)
  }
  let best = 1e6,
    hit = null
  for (const bed of game.grounds) {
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
  if (moon && game.aboard && !hit) {
    ray.ray.at((-0.832 - ray.ray.origin.y) / ray.ray.direction.y, marker)
    if (
      Math.abs(marker.x) < 0.926 &&
      Math.abs(marker.z) < 5.728 &&
      Math.abs(marker.z - game.position[channel(axis)]) > 0.861
    )
      return [0, marker.z]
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
  if (!framing.pose || game.busy || game.point || game.won || game.moving) return
  const dst = target(x, y)
  if (!dst) {
    stopPreview()
    return
  }
  const [a, u] = dst
  if (moon && a === 0) {
    preview.visible = false
    canvas.style.cursor = 'pointer'
    previewUntil = time + 1.23
    return
  }
  const h = game.height(a, game.axis ? game.p.z : u, game.axis ? u : game.p.w)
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
  levels(false)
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
  if (pointerDown && !dragged && (!game.busy || game.slidingSeason) && !game.won) {
    const dest = target(e.clientX, e.clientY)
    if (lesson) $('toast').classList.remove('show')
    if (dest && !game.go(...dest)) {
      const range = Math.hypot(
        game.p.x - dest[0],
        (loom ? game.depth : game.p[game.axis ? 'w' : 'z']) - dest[1],
      )
      if (range > 0.65)
        toast(
          moon
            ? game.aboard
              ? 'Sail to a lit circle or turn in 4D.'
              : !game.pierInView
                ? 'Turn in 4D to find the pier again.'
                : 'Select the paper boat to board.'
            : lesson
              ? game.fox && !game.taken
                ? 'Pick up the golden spark first.'
                : game.cue.turn
                  ? 'Try Turn in 4D from here.'
                  : 'Follow the gold ring.'
              : loom
                ? 'Line up two stars to make a bridge.'
                : advanced
                  ? 'Slide to find a connecting bridge.'
                  : 'No path in this slice.',
        )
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
let controlMode = matchMedia('(pointer:coarse)').matches ? 'touch' : 'mouse'
window.addEventListener('pointerdown', (e) => (controlMode = e.pointerType))
window.addEventListener('keydown', (e) => {
  if (moveCodes.has(e.code) || e.code === 'Space') controlMode = 'keys'
})
function lessonPrompt() {
  const cue = game.cue
  if (game.turn?.paused && game.held) return 'Release to finish the turn.'
  if (game.turn) return 'You stay put. The garden turns.'
  if (cue.turn) {
    const turn =
      controlMode === 'keys' ? 'Press Space' : controlMode === 'touch' ? 'Tap Turn in 4D' : 'Turn in 4D'
    return cue.text.replace(/^Turn (back )?to /, turn + ' to ')
  }
  if (game.point) {
    if (cue.step === 2) return game.fox ? 'The spark is coming with you.' : 'You found the bridge!'
    if (cue.step === 0) return 'The white hare is you.'
  }
  const action = controlMode === 'touch' ? 'Tap' : controlMode === 'keys' ? 'Walk to' : 'Click'
  const extra =
    controlMode === 'keys'
      ? ''
      : cue.object === 'glowing disc'
        ? ' to walk there'
        : cue.object === 'far disc'
          ? ' to cross'
          : cue.object === 'golden spark'
            ? ' to collect it'
            : cue.object === 'pink bud'
              ? ' to cross'
              : ''
  return action + ' the ' + cue.object + extra + '.'
}
function updateUI(view) {
  if (!loom) compass(view)
  if (advanced) control.update()
  if (moon && game.aboard !== wasAboard) {
    wasAboard = game.aboard
    if (wasAboard) diagram.open()
    else diagram.close()
  }
  diagram.update(game, moon ? ferryMap : null, suggest)
  $('mapUndo').hidden = !moon || !game.history.length || game.busy
  if (game.message) {
    toast(game.message)
    game.message = ''
  }
  $('turn').classList.toggle('active', !!game.turn)
  $('turn').classList.toggle(
    'aligned',
    lesson
      ? !!game.cue.turn && !game.busy
      : moon
        ? game.aboard && !game.busy && !game.sails && !game.axis
        : !advanced && !!padAt(game.p),
  )
  $('turn').querySelector('svg').style.transform = 'rotate(' + game.amount * 90 + 'deg)'
  for (const [el, k] of keycaps) el.classList.toggle('on', keys.has(k))
  if (time > toastUntil) $('toast').classList.remove('show')
  document.body.classList.toggle(
    'inside',
    !moon && !lesson && !advanced && ((inside(game.p) && game.amount < 0.65) || framing.zoom > 1.17),
  )
  document.body.classList.toggle(
    'night',
    !!game.fox || moon || loom || (!lesson && !advanced && game.p.w < -2.72 && game.amount < 0.45),
  )
  const state = lesson
    ? lessonPrompt()
    : [game.bits, game.aboard, game.fish, game.side, game.pierInView, !!game.taken].join('/')
  if (lastObjective !== state) {
    lastObjective = state
    let goal
    if (lesson) {
      goal = game.fox ? 'Light the fox’s lantern.' : 'Wake the sleeping lotus.'
      $('instruction').textContent = state
      for (const [i, dot] of Array.from($('progress').children).entries()) {
        dot.classList.toggle('done', i < game.cue.step)
        dot.classList.toggle('now', i === game.cue.step)
      }
    } else if (moon) {
      goal =
        game.fish === 3
          ? game.side === 1
            ? 'Ring the temple bell.'
            : 'Find the temple pier.'
          : game.aboard
            ? 'Stop at both koi.'
            : game.pierInView
              ? 'Board the paper ferry.'
              : 'Find the wooden pier.'
      $('amber').classList.toggle('found', !!(game.fish & 1))
      $('jade').classList.toggle('found', !!(game.fish & 2))
      $('catch').setAttribute(
        'aria-label',
        Number(!!(game.fish & 1)) + Number(!!(game.fish & 2)) + ' of 2 koi',
      )
    } else if (advanced) {
      const count = game.bits.toString(2).split('1').length - 1
      goal = loom
        ? 'Light all threads.   ' + count + ' / 7'
        : count === 2
          ? 'Return to the mill.'
          : 'Free both kites.   ' + count + ' / 2'
    } else {
      goal = game.taken ? 'Carry the sun to the moon gate.' : 'Free the sun from its cage.'
      if (!wasLit && game.taken && !game.won) toast('You caught the sun.')
      wasLit = !!game.taken
      document.body.classList.toggle('lit', wasLit)
    }
    $('catch').hidden = !(moon && (game.aboard || game.fish))
    $('moveLabel').textContent = game.aboard ? 'Click to sail' : 'Click to walk'
    $('tapLabel').textContent = game.aboard ? 'Tap to sail' : 'Tap to walk'
    $('objective').textContent = goal
    document.body.classList.toggle('aboard', !!game.aboard)
  }
  if (game.aboard) {
    const sideways = framing.axes(0, 1)[0] !== 0
    $('movement').classList.toggle('across', sideways)
  }
  if (!wasWon && game.won) {
    wasWon = true
    if (lesson) {
      earned.add(level)
      badge(level)
      try {
        localStorage.setItem('garden.' + level, 'complete')
      } catch {}
    }
    levels(false)
    hint(false)
    $('toast').classList.remove('show')
    document.body.classList.add('won')
    framing.home()
    blur()
  }
  if (game.won > (lesson ? 1.898 : 2.4) && $('complete').hidden) {
    $('complete').hidden = false
    $(loom ? 'again' : 'next').focus({ preventScroll: true })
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
  if (advanced && !game.won) {
    const shift = key('KeyL') - key('KeyJ')
    if (shift) control.adjust(shift, dt)
  }
  game.update(dt, game.turn ? key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft') : dx, du, motion.matches)
  const { p, cut, amount, taken, won } = game
  const view = framing.frame(p, dt, amount, won, motion.matches)
  if (!moon && !lesson && !advanced && lastCut !== cut) {
    const { models, grove } = garden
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
    lesson
      ? smooth(clamp((won - 0.803) * 3)) * smooth(clamp(3.47 - won))
      : smooth(clamp((won - 2.27) * 3)) * smooth(clamp(4.5 - won)),
  )
  if (lesson || advanced) garden.update(time, view)
  else if (moon) garden.update(game, time, suggest, view.az)
  else garden.spark.update(p, cut, time, taken, won, view, game.y)
  pointer.visible = !!game.point
  if (preview.visible) {
    if (game.moving || game.busy || game.won || previewUntil < time) stopPreview()
    else preview.material.opacity = 0.86 * smooth(clamp((previewUntil - time) * 3))
  }
  if (game.point) {
    const { x, u } = game.point
    const y = game.height(x, game.axis ? p.z : u, game.axis ? u : p.w)
    pointer.position.set(x, (y ?? p.y) + 0.11, u)
    pointer.scale.setScalar(1 + 0.12 * Math.sin(time * 8))
  }
  updateUI(view)
  if (!moon && !lesson && !advanced) {
    garden.water.update(time, cut, won)
    garden.wind.update(time, cut, won)
  }
  if (advanced) surface.draw(view, time, loom ? 1 : 0, 0)
  else if (lesson) surface.draw(view, time, game.fox ? 0.92 : 0, game.fox ? 0.406 : 0.122)
  else surface.draw(view, time, clamp(-p.w / 4) * (1 - cut.s * 0.79), clamp(p.w / 4) * (1 - cut.s * 0.79))
  if (!ready) {
    ready = true
    $('loading').classList.add('ready')
    setTimeout(() => $('loading').remove(), 680)
  }
  requestAnimationFrame(step)
}
window.addEventListener('hashchange', select)
select()
requestAnimationFrame(step)
