import test from 'node:test'
import assert from 'node:assert/strict'
import { Lesson, lessons } from '../src/lessons.js'
import { HALF_PI, section } from '../src/world.js'

function start(id) {
  const events = []
  const game = new Lesson(new Proxy({}, { get: (_, key) => () => events.push(key) }), id)
  game.events = events
  return game
}
function settle(game, fps = 60, quick = false, check = () => {}) {
  let frames = 0
  do {
    assert.ok(++frames < fps * 7, 'A lesson action timed out')
    game.update(1 / fps, 0, 0, quick)
    check(game)
  } while (game.path.length || game.busy)
}
function follow(game, fps = 60, quick = false, check) {
  const cue = game.cue
  const p = { ...game.p }
  if (cue.turn) game.rotate()
  else
    assert.ok(
      game.go(cue.point.x, cue.point[game.axis ? 'w' : 'z']),
      'No path to ' + cue.object + ' from ' + JSON.stringify(p),
    )
  settle(game, fps, quick, check)
  if (cue.turn) assert.deepEqual(game.p, p, 'A turn must leave the hare in place')
  return cue.turn ? 'turn' : cue.object
}

for (const id of Object.keys(lessons)) {
  test(id + ' needs the fourth direction and rewards following each prompt', () => {
    for (const [fps, quick] of [
      [16, false],
      [30, true],
      [60, false],
      [144, false],
    ]) {
      const game = start(id)
      const { x, z } = game.layout.goal
      if (game.go(x, z)) settle(game, fps, quick)
      assert.ok(!game.won)
      game.reset()
      const expected = game.fox
        ? ['golden spark', 'turn', 'far disc', 'turn', 'fox’s lantern']
        : ['glowing disc', 'turn', 'pink bud']
      let crossed = false
      for (const [step, action] of expected.entries()) {
        assert.equal(game.cue.step, step)
        assert.equal(
          follow(game, fps, quick, ({ p, axis, won, height }) => {
            if (!won) assert.notEqual(height(p.x, p.z, p.w), null)
            if (game.fox && Math.abs(p.x) < 0.84) {
              assert.equal(axis, 1)
              assert.ok(p.w < -1.58 && p.w > -3.32)
              crossed = true
            }
            if (!game.fox && p.w < -1.42 && p.w > -3.04) {
              assert.equal(axis, 1)
              assert.ok(p.x > 0.16 && p.x < 1.92)
              crossed = true
            }
          }),
          action,
        )
      }
      assert.ok(crossed && game.won)
      assert.equal(game.turns, game.fox ? 2 : 1)
      for (let i = 0; i < fps * 4; i++) game.update(1 / fps, 0, 0, quick)
      assert.equal(game.events.filter((e) => e === 'finish').length, 1)
      assert.equal(game.events.filter((e) => e === 'acquire').length, game.fox ? 1 : 0)
      game.reset()
      assert.deepEqual(game.p, lessons[id].spawn)
      assert.ok(!game.won && !game.turn && !game.taken && !game.history.length)
    }
  })
  test(id + ' recovers from an early turn, a held turn and undo', () => {
    const game = start(id)
    game.rotate(true)
    for (let frame = 0; frame < 60; frame++) game.update(1 / 60, 0, 0, false)
    assert.equal(game.amount, 0.5)
    game.scrub(-0.2)
    game.held = false
    settle(game)
    assert.equal(game.axis, 1)
    game.undo()
    assert.equal(game.axis, 0)
    follow(game)
    follow(game)
    game.undo()
    assert.equal(game.cue.step, 1)
    assert.equal(!!game.taken, game.fox)
    for (let i = 0; !game.won && i < 6; i++) follow(game)
    assert.ok(game.won)
  })

  test(id + ' gives a way forward from different slices on each bank and bridge', () => {
    const game = start(id)
    for (const bed of game.grounds) {
      for (const axis of [0, 1])
        for (const taken of game.fox ? [0, 1] : [0]) {
          for (const z of [bed.z1 + 0.27, (bed.z1 + bed.z2) / 2, bed.z2 - 0.27]) {
            for (const w of [bed.w1 + 0.23, (bed.w1 + bed.w2) / 2, bed.w2 - 0.23]) {
              game.reset()
              const x = (bed.x1 + bed.x2) / 2
              if (game.height(x, z, w) === null) continue
              game.p = { x, y: 0, z, w }
              game.axis = game.amount = axis
              game.taken = taken
              game.cut = section(game.p, axis * HALF_PI)
              const history = []
              for (let i = 0; !game.won && i < 9; i++) history.push(follow(game, 30, true))
              assert.ok(game.won, JSON.stringify({ x, z, w, axis, taken, history }))
            }
          }
        }
    }
  })
}

test('a path grazing the foot of the gate routes around the post', () => {
  const game = start('first-bloom')
  game.p = { x: -0.32718, y: 0, z: -0.712676, w: 0.1059957 }
  game.cut = section(game.p, 0)
  follow(game, 1 / 0.051)
  assert.ok(game.onDisc)
  assert.ok(game.cue.turn)
})

test('Foxfire distinguishes the edges of a disc from the edges of the bridge', () => {
  const game = start('foxfire')
  const [left, right] = game.layout.pads
  for (const z of [left.z - 0.664, left.z + 0.664, left.z]) {
    for (const w of [-0.619, 0.619, 0]) {
      game.reset()
      game.p = { ...game.p, x: right.x, z, w }
      game.axis = game.amount = 1
      game.cut = section(game.p, HALF_PI)
      game.taken = 1
      for (let i = 0; !game.won && i < 6; i++) follow(game)
      assert.ok(game.won)
    }
  }
})
