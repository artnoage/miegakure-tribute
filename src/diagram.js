import { walls } from './world.js'

// A second, flat section, perpendicular to X. The warm line shows the
// direction of depth in the 3D view. There is no separate map data.
export function sectionMap() {
  const button = document.getElementById('compass'),
    panel = document.getElementById('diagram')
  const map = document.getElementById('map'),
    note = document.getElementById('mapNote')
  const ctx = map.getContext('2d')
  let pinned = false,
    previous = '',
    show = false
  const close = () => {
    pinned = false
  }
  document.getElementById('mapClose').onclick = close
  button.onclick = () => {
    pinned = !pinned
  }
  function update(game, ferry, suggest) {
    const { p, amount, turn, cut, held, won } = game
    const inspecting = held && turn?.paused
    const active = !!(pinned || inspecting) && !won
    if (active !== show) {
      button.setAttribute('aria-expanded', String(active))
      button.hidden = show = active
      panel.hidden = !active
      previous = ''
    }
    if (!active) return
    const key = [
      p.x,
      p.z,
      p.w,
      amount,
      inspecting,
      pinned,
      game.busy,
      game.aboard,
      game.fish,
      suggest?.z,
      suggest?.w,
    ].join('/')
    if (key === previous) return
    previous = key
    const touch = window.matchMedia('(pointer:coarse)').matches
    const deg = Math.round(amount * 90)
    document.getElementById('mapClose').hidden = !!inspecting
    ctx.resetTransform()
    if (ferry) {
      ferry.update(game, suggest)
      return
    }
    note.textContent = inspecting
      ? deg + '°  ·  ' + (touch ? 'Slide to turn' : '←  Explore  →')
      : 'White marks you. Gold shows your slice.'
    const g = ctx,
      k = 24.2,
      z = p.z * k,
      w = p.w * k
    g.setTransform(1, 0, 0, 1, 180, 180)
    g.clearRect(-180, -180, 360, 360)
    function stroke(x1, y1, x2, y2, c, width) {
      g.strokeStyle = c
      g.lineWidth = width
      g.beginPath()
      g.moveTo(x1, y1)
      g.lineTo(x2, y2)
      g.stroke()
    }
    function circle(x, y, r, fill, border = '#edd197', width = 2) {
      g.beginPath()
      g.arc(x, y, r, 0, 2 * Math.PI)
      if (fill) {
        g.fillStyle = fill
        g.fill()
      }
      if (border) {
        g.lineWidth = width
        g.strokeStyle = border
        g.stroke()
      }
    }
    circle(0, 0, 172, '#123537ed', '#f9d487', 2.4)
    for (let i = -6; i <= 6; i++) {
      const v = i * k,
        l = Math.sqrt(164 ** 2 - v * v)
      stroke(v, -l, v, l, '#c7eadd1c', 1)
      stroke(-l, v, l, v, '#c7eadd1c', 1)
    }
    const colors = {
      blue: '#418890',
      green: '#779646',
      rose: '#b58342',
      step: '#d55632',
      link: '#eaa05d',
      passage: '#eaa05d',
      plank: '#fc9a46',
    }
    for (const a of game.layout ? game.grounds : [...game.grounds, ...walls]) {
      if (p.x < a.x1 || p.x > a.x2) continue
      g.fillStyle = colors[a.style] || '#412629'
      g.fillRect(a.z1 * k, a.w1 * k, (a.z2 - a.z1) * k, (a.w2 - a.w1) * k)
    }
    stroke(-133, 0, 133, 0, '#effeea60', 1.8)
    stroke(0, -144, 0, 131, '#effeea60', 1.8)
    g.save()
    g.beginPath()
    g.arc(0, 0, 144, 0, 2 * Math.PI)
    g.clip()
    stroke(z - 280 * cut.c, w - 280 * cut.s, z + 280 * cut.c, w + 280 * cut.s, '#ffc86072', 11)
    stroke(z - 280 * cut.c, w - 280 * cut.s, z + 280 * cut.c, w + 280 * cut.s, '#ffe58f', 3.3)
    g.restore()
    circle(z, w, 11, '#ffffff', '#153c3b', 3)
    circle(z, w, 17, null, '#fff5b480', 2)
    g.fillStyle = '#ffedbe'
    g.font = '600 25px Outfit'
    g.textAlign = 'center'
    g.fillText('Z', 150, 8)
    g.fillText('W', 0, 160)
  }
  return {
    update,
    close,
    open() {
      pinned = true
    },
    reset() {
      close()
      previous = ''
    },
  }
}
