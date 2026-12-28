import { stars, threads, signedAngle } from './loom.js'
import { clamp } from './world.js'
const $ = (id) => document.getElementById(id)
const has = (e, i) => e.a === i || e.b === i
const sign = (v) => (v < -0.005 ? '−' : v > 0.005 ? '+' : '') + Math.abs(v).toFixed(2)
const labels = ['Spring', 'Summer', 'Autumn']
const origin = 290,
  k = 40
function spot({ w, z }) {
  return [origin + k * w, 260 + k * z]
}
function drawChart(ctx, game) {
  const g = ctx
  function line(a, b, color, width, dots = []) {
    g.beginPath()
    g.setLineDash(dots)
    g.lineWidth = width
    g.strokeStyle = color
    g.moveTo(...a)
    g.lineTo(...b)
    g.stroke()
    g.setLineDash([])
  }
  function disk(x, y, r, fill, border, width = 2) {
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    if (fill) {
      g.fillStyle = fill
      g.fill()
    }
    if (border) {
      g.strokeStyle = border
      g.lineWidth = width
      g.stroke()
    }
  }
  g.clearRect(0, 0, 520, 520)
  const bg = g.createRadialGradient(260, 260, 5, 260, 260, 255)
  bg.addColorStop(0, '#243656eb')
  bg.addColorStop(1, '#0e1731f5')
  disk(260, 260, 256, bg, '#c39652', 3)
  disk(260, 260, 248, null, '#ffecab7a', 1)
  g.save()
  g.beginPath()
  g.arc(260, 260, 246, 0, Math.PI * 2)
  g.clip()
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * 2 * Math.PI
    const p = (r) => [260 + r * Math.cos(a), 260 + r * Math.sin(a)]
    line(p(244), p(i % 3 ? 238 : 229), '#ffd3819a', i % 3 ? 1.4 : 2.6)
  }
  for (const d of [76, 150, 222]) disk(260, 260, d, null, '#cee5fc20', 2)
  line([32, 260], [488, 260], '#b3dcff29', 2)
  line([260, 32], [260, 488], '#b3dcff29', 2)
  const gold = '#ffc052',
    cyan = '#93f1ff'
  for (const e of threads) {
    const a = spot(stars[e.a]),
      b = spot(stars[e.b]),
      lit = game.bits & e.bit
    if (lit) {
      line(a, b, '#f781283f', 16)
      line(a, b, gold, 6)
    } else line(a, b, has(e, game.at) ? '#f2edcccf' : '#c3d6e099', 3, [6, 7])
    if (e === game.link) {
      line(a, b, lit ? '#ffb55273' : '#46fffd54', 20)
      line(a, b, lit ? '#ffeb9c' : cyan, 5)
    }
  }
  const [x, y] = spot(game.p)
  const { s, c } = game.cut
  const p = (t) => [x + t * s, y + t * c]
  line(p(-600), p(600), '#75e7fa30', 24)
  line(p(-600), p(600), '#c4f6ffaf', 2.4)
  g.restore()
  const small = g.canvas.clientWidth < 180
  g.font = '500 ' + (small ? 34 : 27) + 'px Outfit, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  for (const [i, star] of stars.entries()) {
    const [u, v] = spot(star)
    const col = '#' + star.color.toString(16).padStart(6, '0')
    const active = game.at === i
    g.fillStyle = active ? gold : '#f4f1ef'
    const [dx, dy] = [
      [0, 49],
      [0, -46],
      [small ? 54 : 43, 46],
      [-14, -47],
      [-23, 47],
    ][i]
    g.fillText(star.name, u + dx, v + dy)
    disk(u, v, active ? 26 : 21, '#12213e', active ? gold : col, active ? 4 : 2)
    if (i === 0) disk(u, v, 12, col)
    else if (i === 1) {
      disk(u, v, 13, col)
      disk(u + 6, v - 5, 10, '#12213e')
    } else {
      g.beginPath()
      for (let j = 0; j < 8; j++) {
        const a = (j / 8) * Math.PI * 2,
          r = j % 2 ? 5 : 17
        g.lineTo(u + r * Math.cos(a), v + r * Math.sin(a))
      }
      g.fillStyle = col
      g.fill()
    }
  }
  disk(x, y, 10, 'white', '#12213e', 3)
  disk(x, y, 16, null, '#ffffff9c', 2)
}
export function instruments(close, toast) {
  const slider = $('slider'),
    stops = [...$('stops').children],
    canvas = $('stars'),
    ctx = canvas.getContext('2d')
  let game,
    loom,
    key = '',
    radius,
    buttons = [],
    lastDraw = ''
  function set(value, keep = false) {
    if (!game) return
    close()
    game.steer(value, keep)
  }
  const release = () => game?.release()
  slider.addEventListener('input', () => set(Number(slider.value), true))
  for (const type of ['change', 'lostpointercapture', 'blur', 'keyup']) slider.addEventListener(type, release)
  slider.addEventListener('pointerup', () => slider.blur())
  for (const [i, b] of stops.entries())
    b.onclick = () => {
      b.blur()
      set((i - 1) * radius)
    }
  // The small star buttons align a thread. Turning the plane never moves
  // the hare. A second action in the scene is needed to cross any bridge.
  for (const [i, star] of stars.entries()) {
    const button = document.createElement('button')
    const [x, y] = spot(star)
    button.style.left = x / 5.2 + '%'
    button.style.top = y / 5.2 + '%'
    button.setAttribute('aria-label', 'Aim toward ' + star.name)
    button.title = 'Aim toward ' + star.name
    button.onclick = () => {
      button.blur()
      const e = threads.find((t) => has(t, game.at) && has(t, i) && i !== game.at)
      if (e && game.link === e && !game.busy && game.ashore) {
        toast('Already aligned. Walk to ' + star.name + ' in the garden.')
      } else if (e) set(e.angle)
      else if (i !== game.at) toast('Choose a star joined to ' + stars[game.at].name + '.')
      else toast('You are at ' + star.name + '. Select a neighboring star to turn.')
    }
    $('sky').append(button)
    buttons.push(button)
  }
  function aim(e) {
    if (!loom) return
    const rect = canvas.getBoundingClientRect()
    const [x, y] = spot(game.p)
    const dx = (520 * (e.clientX - rect.x)) / rect.width - x,
      dy = (520 * (e.clientY - rect.y)) / rect.height - y
    if (Math.hypot(dx, dy) < 12) return
    let a = (Math.atan2(dx, dy) * 180) / Math.PI
    if (a > 90) a -= 180
    if (a < -90) a += 180
    set(Math.round(a * 10) / 10, true)
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    aim(e)
  }
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) aim(e)
  }
  canvas.onlostpointercapture = release

  function scale() {
    key = loom ? 'loom' : game.axis ? 'Z' : 'W'
    radius = loom ? 90 : game.axis ? 4 : 3
    $('axisName').textContent = loom ? 'Angle' : 'Slide ' + key
    slider.min = -radius
    slider.max = radius
    slider.step = loom ? 0.1 : 0.01
    slider.setAttribute(
      'aria-label',
      loom ? 'Slice angle in degrees' : key === 'W' ? 'Slide through seasons along W' : 'Slide along Z',
    )
    const positions = loom ? [-90, -75, -60, -30, 0, 30, 60, 75, 90] : [-radius, 0, radius]
    $('ticks').replaceChildren(
      ...positions.map((a) => {
        const mark = document.createElement('i')
        mark.style.left = 50 + (50 * a) / radius + '%'
        mark.dataset.value = a
        if (a === 0) mark.className = 'middle'
        return mark
      }),
    )
    for (const [i, b] of stops.entries()) {
      const a = (i - 1) * radius
      b.textContent = loom ? signedAngle(a) : game.axis ? ['Back', 'Center', 'Front'][i] : labels[i]
      b.title = loom ? signedAngle(a) : key + ' ' + sign(a)
    }
  }
  function select(g, starsMode) {
    game = g
    loom = starsMode
    $('instrument').hidden = $('ability').hidden = $('rewind').hidden = !game
    $('atlas').hidden = !loom
    $('atlas').classList.remove('large')
    $('turn').querySelector('span').textContent = loom ? 'Turn 90°' : 'Turn in 4D'
    $('turn').dataset.short = loom ? '90°' : 'Turn'
    $('turn').title = loom
      ? 'Rotate by 90 degrees (Space)'
      : 'Turn through the fourth dimension. Hold to look around (Space)'
    $('turn').setAttribute('aria-label', loom ? 'Turn 90 degrees' : 'Turn in 4D')
    key = lastDraw = ''
    if (game) scale()
  }
  function update() {
    if (!game) return
    if (!loom && key !== (game.axis ? 'Z' : 'W')) scale()
    const { value, bits } = game
    if (game.steering === null && Math.abs(slider.valueAsNumber - value) >= Number(slider.step) / 2)
      slider.value = value
    const state = [
      loom && canvas.clientWidth,
      game.history.length,
      !!game.won,
      game.p.x,
      game.p.z,
      game.p.w,
      value,
      bits,
      game.axis,
      game.busy,
      game.at,
      game.link?.bit,
    ].join('/')
    if (lastDraw === state) return
    lastDraw = state
    $('rewind').disabled = !game.history.length || game.busy
    slider.disabled = !!game.turn || !!game.won
    const [min, max] = game.limits(),
      pct = (v) => 50 + (50 * v) / radius + '%'
    $('limits').style.left = pct(min)
    $('limits').style.width = (50 * (max - min)) / radius + '%'
    $('knob').style.left = pct(value)
    const measure = loom ? signedAngle(value) : sign(value)
    $('measure').textContent = measure
    slider.setAttribute('aria-valuetext', measure)
    $('instrument').classList.toggle('blocked', !!(loom && !game.ashore))
    for (const [i, b] of stops.entries()) {
      b.classList.toggle('chosen', Math.abs(value - (i - 1) * radius) < (loom ? 0.2 : 0.04))
    }
    if (loom) {
      drawChart(ctx, game)
      const e = game.link
      const next = e && (game.at === e.a ? e.b : e.a)
      $('alignment').textContent = e ? stars[game.at].name + ' → ' + stars[next].name : 'Align two stars'
      $('atlas').classList.toggle('woven', !!(e && bits & e.bit))
      for (const [i, b] of buttons.entries()) b.setAttribute('aria-current', String(i === game.at))
      for (const mark of $('ticks').children)
        mark.classList.toggle(
          'bright',
          threads.some((t) => has(t, game.at) && t.angle === Number(mark.dataset.value)),
        )
      $('ability').textContent = !game.ashore
        ? 'Reach the shore to turn again.'
        : e && bits & e.bit
          ? 'Choose a new star. Crossing twice erases gold.'
          : bits || !e
            ? 'Turn with the chart, then walk across.'
            : 'Walk across the light to weave a thread.'
    } else {
      $('ability').textContent = game.axis
        ? 'Walk through the seasons along W.'
        : bits === 3
          ? 'The gold disc is in summer.'
          : 'Slide through the seasons to find bridges.'
    }
  }
  return {
    select,
    update,
    release,
    adjust: (dir, dt) => {
      const start = game.steering ?? game.value
      const v = start + dir * (dt ? (loom ? 67 : 2.88) * dt : loom ? 1 : 0.1)
      const to = clamp(v, -radius, radius)
      if (start !== to) set(to, true)
    },
  }
}
