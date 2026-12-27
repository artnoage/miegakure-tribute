import test from 'node:test'
import assert from 'node:assert/strict'
import {
  FerryPlay,
  slide,
  launch,
  crossings,
  shrine,
  shore,
  cell,
  bell,
  koi,
  same,
  reefs,
} from '../src/ferry.js'

const silent = new Proxy({}, { get: () => () => {} })
function run(game, fps = 60, dx = 0, du = 0) {
  for (let i = 0; i < fps * 6; i++) {
    game.update(1 / fps, dx, du, false)
    if (!game.path.length && !game.busy) return
  }
  assert.fail('animation never stopped')
}
function board(game, fps = 60) {
  assert.ok(game.go(0, cell))
  run(game, fps)
  assert.ok(game.aboard)
  assert.deepEqual(game.boat, launch)
}

test('the chart has two distinct channels, real reefs and no collection in passing', () => {
  assert.equal(slide(launch, 0, -1), null)
  assert.deepEqual(slide(launch, 1, -1).stop, { z: 1, w: -2 })
  assert.equal(slide(launch, 1, -1).catchBit, 0)
  assert.equal(slide(launch, 1, 1).catchBit, 1)
  assert.equal(slide({ z: 0, w: -1 }, 0, 1).catchBit, 2)
  assert.equal(shore({ z: -1, w: -1 }), 0)
})

// Independent reference board. Scan every open ray through its cells,
// check the shortest win and certify a route out of every reachable state.
const lake = ['.#...', '#..J#', '.B#S.', '.....', '.#.G.']
test('every reachable ferry state has a solution and ten sails are necessary', () => {
  const seen = new Set(),
    stops = new Set(),
    orders = new Set()
  const queue = [[3, 2, 0, 0, '']]
  let best = Infinity
  for (const [x, y, fish, n, order] of queue) {
    const key = [x, y, fish, order].join()
    if (seen.has(key)) continue
    seen.add(key)
    stops.add([x, y].join())
    const at = { z: x - 2, w: y - 2 }
    assert.equal(
      reefs.some((r) => same(r, at)),
      false,
    )
    const route = crossings(at, fish)
    assert.ok(route)
    let p = at,
      got = fish
    for (const action of route) {
      const m = slide(p, action.axis, action.dir)
      assert.deepEqual(action, m)
      p = m.stop
      got |= m.catchBit
    }
    assert.deepEqual(p, shrine)
    assert.equal(got, 3)
    if (lake[y][x] === 'B' && fish === 3) {
      best = Math.min(best, n)
      orders.add(order)
    }
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      let i = x,
        j = y
      while (lake[j + b]?.[i + a] && lake[j + b][i + a] !== '#') {
        i += a
        j += b
      }
      const move = slide(at, Math.abs(b), a + b)
      if (i === x && j === y) {
        assert.equal(move, null)
        continue
      }
      const flag = { J: 2, G: 1 }[lake[j][i]] ?? 0
      assert.deepEqual(move.stop, { z: i - 2, w: j - 2 })
      assert.equal(move.catchBit, flag)
      queue.push([i, j, fish | flag, n + 1, flag && !(fish & flag) ? order + lake[j][i] : order])
    }
  }
  assert.equal(stops.size, 18)
  assert.equal(best, 10)
  assert.equal(crossings(launch, 0).length, best)
  assert.deepEqual(orders, new Set(['JG', 'GJ']))
})
test('boat and hare stay together through turns, missed koi, undo and reset', () => {
  const g = new FerryPlay(silent)
  board(g)
  g.rotate(true)
  runFrames(g, 60)
  assert.equal(g.amount, 0.5)
  assert.deepEqual(g.position, { z: g.p.z, w: g.p.w })
  g.held = false
  run(g)
  g.steer(0, -1)
  g.rotate()
  assert.equal(g.turn, null)
  run(g)
  assert.equal(g.fish, 0)
  assert.match(g.message, /past/)
  g.undo()
  assert.equal(g.side, -1)
  assert.equal(g.axis, 1)
  g.sail(1)
  run(g)
  assert.equal(g.fish, 1)
  g.undo()
  assert.equal(g.fish, 0)
  g.undo()
  g.undo()
  assert.ok(!g.aboard)
  assert.equal(g.axis, 0)
  g.reset()
  assert.equal(g.history.length, 0)
  assert.equal(g.p.z, cell)
})
function runFrames(g, n, dx = 0, du = 0) {
  for (let i = 0; i < n; i++) g.update(1 / 60, dx, du, false)
}
test('you can board and return on foot and the bell needs the two fish', () => {
  const g = new FerryPlay(silent)
  runFrames(g, 95, 1)
  assert.ok(g.aboard)
  g.steer(-1, 0)
  runFrames(g, 75, -1)
  assert.ok(!g.aboard && g.p.x < -2.9)
  board(g)
  for (const dir of [
    [0, 1],
    [1, 1],
    [0, -1],
    [1, -1],
    [0, -1],
    [1, -1],
    [0, 1],
  ]) {
    if (g.axis !== dir[0]) {
      g.rotate()
      run(g)
    }
    assert.ok(g.sail(dir[1]))
    run(g)
  }
  assert.equal(g.side, 1)
  assert.equal(g.fish, 0)
  assert.ok(g.go(bell.x, bell.z))
  run(g)
  assert.ok(!g.won)
  assert.match(g.message, /waiting/)
  boardAtShrine(g)
})
function boardAtShrine(g) {
  assert.ok(g.go(0, -cell))
  run(g)
  assert.ok(g.aboard)
  assert.deepEqual(g.boat, shrine)
}
test('playable from spawning to ringing the bell at 20, 60 and 144 frames per second', () => {
  for (const fps of [20, 60, 144]) {
    const g = new FerryPlay(silent)
    board(g, fps)
    for (const m of crossings(launch, 0)) {
      if (g.axis !== m.axis) {
        g.rotate()
        run(g, fps)
      }
      assert.ok(g.go(0, cell * (g.axis ? m.stop.w : m.stop.z)))
      run(g, fps)
      assert.deepEqual(g.boat, m.stop)
      assert.ok(Math.abs(g.cut.separation(g.p.z, g.p.w)) < 1e-8)
      assert.equal(g.p.z, g.boat.z * cell)
      assert.equal(g.p.w, g.boat.w * cell)
      for (const k of koi) if (same(g.boat, k)) assert.ok(g.fish & k.bit)
    }
    assert.equal(g.fish, 3)
    assert.equal(g.sails, 10)
    if (fps === 20) {
      g.rotate()
      run(g)
    }
    assert.ok(g.go(bell.x, g.axis ? 0 : bell.z))
    run(g, fps)
    runFrames(g, 180)
    assert.ok(g.won > 2.42)
    assert.equal(g.axis, 0)
  }
})

test('undo boarding stays on the pier, even when arriving off the center line', () => {
  const g = new FerryPlay(silent)
  g.rotate()
  run(g)
  assert.ok(g.go(-4.27, 0.54))
  run(g)
  g.rotate()
  run(g)
  assert.equal(g.p.w, 0.54)
  board(g)
  assert.equal(g.cut.offset, 0)
  g.undo()
  runFrames(g, 90)
  assert.equal(g.p.w, 0.54)
  assert.equal(g.aboard, false)
  assert.ok(!g.dock)
  board(g)
  g.sail(1)
  run(g)
  assert.equal(g.cut.separation(g.p.z, g.p.w), 0)
})
test('keyboard directions and the optional hint lead to the same legal destinations', () => {
  const g = new FerryPlay(silent)
  board(g)
  let turns = 0
  while (g.side !== 1 || g.fish !== 3) {
    assert.ok(g.sails <= 10 && turns < 15)
    const hint = g.hint(true)
    if (hint.includes('Turn in 4D')) {
      g.rotate()
      turns++
    } else {
      const match = hint.match(/(top|bottom|left|right)\./)
      assert.ok(match, hint)
      const dir = ['top', 'left'].includes(match[1]) ? -1 : 1
      g.steer(0, dir)
      assert.ok(g.trip)
    }
    run(g)
  }
  assert.equal(g.sails, 10)
  g.steer(1, 0)
  runFrames(g, 112, 1)
  assert.ok(g.won)
})
