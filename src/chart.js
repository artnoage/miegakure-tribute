import { koi, reefs, launch, shrine, cell, slide, same } from './ferry.js'
const tile = 66
const coordinate = (n) => 180 + n * tile
const white = '#fff4c9',
  mint = '#87ffeb',
  gold = '#ffd773'
function glyph(c, at, scale, draw) {
  c.save()
  c.translate(coordinate(at.z), coordinate(at.w))
  c.scale(scale, scale)
  draw()
  c.restore()
}
function shape(g, points, fill) {
  g.beginPath()
  for (const p of points) g.lineTo(...p)
  g.closePath()
  g.fillStyle = fill
  g.fill()
}
function disc(g, r, color, line) {
  g.beginPath()
  g.arc(0, 0, r, 0, Math.PI * 2)
  if (color) {
    g.fillStyle = color
    g.fill()
  }
  if (line) {
    g.strokeStyle = line
    g.lineWidth = 4
    g.stroke()
  }
}
function drawFish(c, color) {
  c.rotate(-0.53)
  c.fillStyle = color
  c.beginPath()
  c.ellipse(4, 0, 14.4, 8.7, 0, 0, Math.PI * 2)
  c.fill()
  shape(
    c,
    [
      [-21, -10],
      [-5, 0],
      [-21, 10],
      [-18, 0],
    ],
    color,
  )
  shape(
    c,
    [
      [6, 0],
      [-5, -12],
      [-4, 0],
    ],
    color,
  )
  c.translate(11, -1)
  disc(c, 2, '#183251')
}
export function chart(action, notify) {
  const g = document.getElementById('map').getContext('2d')
  const buttons = [...document.querySelectorAll('.route')]
  const caption = document.getElementById('mapNote')
  let last = '',
    game
  for (const [i, b] of buttons.entries()) b.onclick = () => action(i ? 1 : -1)
  g.canvas.onclick = () => {
    if (!game) return
    if (!game.aboard) notify('Board the paper ferry first.')
    else if (!game.busy) notify('Sail to a lit circle. Turn in 4D to change channels.')
  }
  function update(current, suggest) {
    game = current
    const { position, axis, cut, amount, fish, aboard, busy, trip, side } = game
    const key = [position.z, position.w, amount, fish, aboard, busy, suggest?.z, suggest?.w].join('/')
    if (last === key) return
    last = key
    const x = coordinate(position.z / cell),
      y = coordinate(position.w / cell)
    g.clearRect(0, 0, 360, 360)
    for (let z = -2; z <= 2; z++)
      for (let w = -2; w <= 2; w++) {
        g.beginPath()
        g.roundRect(coordinate(z) - 31, coordinate(w) - 31, 62, 62, 10)
        g.fillStyle = '#324a6e95'
        g.fill()
      }
    g.save()
    g.beginPath()
    g.rect(15, 15, 330, 330)
    g.clip()
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(x - 550 * cut.c, y - 550 * cut.s)
    g.lineTo(x + 550 * cut.c, y + 550 * cut.s)
    for (const [color, d] of [
      ['#85dfdf29', 49],
      ['#ffe497a1', 4],
    ]) {
      g.lineWidth = d
      g.strokeStyle = color
      g.stroke()
    }
    g.restore()
    for (const r of reefs)
      glyph(g, r, 1, () => {
        shape(
          g,
          [
            [-26, 18],
            [-18, -9],
            [-8, -17],
            [3, -22],
            [19, -11],
            [26, 18],
          ],
          '#0b172b',
        )
        shape(
          g,
          [
            [-18, -9],
            [-8, -17],
            [3, -22],
            [19, -11],
            [1, -6],
            [-6, -8],
          ],
          '#8191ac',
        )
        shape(
          g,
          [
            [-21, -3],
            [0, 2],
            [22, -3],
            [23, 1],
            [0, 7],
            [-22, 2],
          ],
          '#ffac71',
        )
      })
    glyph(g, launch, 1, () => {
      shape(
        g,
        [
          [-17, -10],
          [17, -10],
          [15, 9],
          [-17, 9],
        ],
        '#b77e55',
      )
      for (const s of [-1, 0, 1])
        shape(
          g,
          [
            [s * 11 - 4, -12],
            [s * 11 + 4, -12],
            [s * 11 + 4, 11],
            [s * 11 - 4, 11],
          ],
          '#ffd284',
        )
    })
    glyph(g, shrine, 1, () => {
      disc(g, 23, '#242442')
      disc(g, 5, gold)
      g.translate(0, 12)
      disc(g, 4, gold)
      shape(
        g,
        [
          [-19, -2],
          [19, -2],
          [13, -11],
          [12, -22],
          [6, -28],
          [-6, -28],
          [-12, -22],
          [-13, -11],
        ],
        gold,
      )
    })
    for (const k of koi) if (!(fish & k.bit)) glyph(g, k, 1, () => drawFish(g, k.color))
    const touch = matchMedia('(pointer:coarse), (max-width:740px)').matches
    let count = 0
    for (const [i, b] of buttons.entries()) {
      const dir = i ? 1 : -1
      const move = aboard && !busy ? slide(game.boat, axis, dir) : null
      b.hidden = !move
      if (!move) continue
      count++
      const { stop } = move,
        bright = suggest && same(stop, suggest)
      b.style.left = coordinate(stop.z) / 3.6 + '%'
      b.style.top = coordinate(stop.w) / 3.6 + '%'
      b.setAttribute(
        'aria-label',
        'Sail ' + (axis ? (i ? 'down' : 'up') : i ? 'right' : 'left') + ' on the chart',
      )
      glyph(g, stop, 1, () => {
        disc(g, 27, '#82fff22b', bright ? gold : mint)
        if (
          !same(stop, launch) &&
          !same(stop, shrine) &&
          !koi.some((k) => same(stop, k) && !(k.bit & fish))
        ) {
          g.rotate((axis ? Math.PI / 2 : 0) + (dir < 0 ? Math.PI : 0))
          shape(
            g,
            [
              [-8, -16],
              [11, 0],
              [-8, 16],
              [-13, 11],
              [-1, 0],
              [-13, -11],
            ],
            bright ? gold : mint,
          )
        }
      })
    }
    glyph(g, { z: position.z / cell, w: position.w / cell }, 1, () => {
      disc(g, 25, '#142d4f', white)
      shape(
        g,
        [
          [-21, -4],
          [-3, 1],
          [21, -4],
          [11, 11],
          [-11, 11],
        ],
        white,
      )
      shape(
        g,
        [
          [-11, -5],
          [2, -16],
          [8, -5],
          [0, -3],
        ],
        '#ffad59',
      )
    })
    caption.textContent = !aboard
      ? 'The ferry and the koi'
      : trip
        ? 'Gliding…'
        : game.turn
          ? 'Turning through ' + Math.round(amount * 90) + '°'
          : side === 1 && fish === 3
            ? 'Step ashore at the pier.'
            : count
              ? (touch ? 'Tap' : 'Click') + ' a lit circle.'
              : 'Turn in 4D.'
  }
  return {
    update,
    reset() {
      game = null
      last = ''
    },
  }
}
