# The Caged Sun

Guide a white hare through two short tutorials and two puzzles in four spatial dimensions. All four gardens are open from the start. There is no timer. Use a browser with WebGL 2.

## Playing

The game starts with the first unfinished tutorial, then opens **The Caged Sun** once you have finished both. **Skip tutorial** goes straight to the first puzzle. The browser remembers which tutorials you have finished if local storage is available. You can replay them from **Levels**.

- **First Bloom** at `#first-bloom` introduces walking and turning on a jade disc. Follow the gold marker to wake a lotus.
- **Foxfire** at `#foxfire` teaches you to return to the original view in a new place. Deliver a spark to the fox’s lantern.

The prompt changes as you move. If you turn early or wander away, it points the way back. You can use **Levels** at any time to switch gardens or read **How to play**. The tab keeps unfinished gardens in memory until you reload it.

## Puzzles

1. **The Caged Sun** opens at `#caged-sun`. Free a little sun and carry it to the moon gate. Jade discs mark useful places to turn.
2. **The Moon Ferry** opens at `#moon-ferry`. Select the paper boat to board. A sail goes to the last open pool before a reef or the shore. **Stop** in each koi’s pool to bring it along. Bring both to the temple pier and walk up to the bronze bell.

Click or tap to move. A drag changes the camera. Tap **Turn in 4D** or press **Space** once to see a different slice through the same garden. The hare stays at the same point during a turn. In the boat, watch the gold line on the chart turn through the lake. You can experiment freely and undo as often as you like.

| Action | Keyboard | Mouse or touch |
|---|---|---|
| Choose a garden | 1 or 2 for the full puzzles | Levels |
| Walk | WASD or arrows | Select the ground |
| Sail | W or S in the starting view | Select a lit circle on the lake or chart |
| Step ashore at a pier | A or D in the starting view | Select the pier or bank |
| Change the slice | Space | Turn in 4D |
| Inspect the rotation | Hold Space, then use left and right | Hold the turn button, then slide sideways |
| Open the map or chart | I | Select the axes in a full puzzle, or hold the turn button |
| Change the view | Q and E to orbit, C to reset | Drag to orbit, scroll or pinch to zoom |
| Ask for a hint | H | Light bulb |
| Undo a turn or ferry move | Z | Light bulb, then Undo, or the chart’s back arrow |
| Restart the current level | R | Circular arrow in the main toolbar |
| Mute or unmute | M | Speaker |
| Toggle full screen where available | F | Full screen icon |

## Running locally

Use Node.js 22 or later and run `npm ci`, then `npm run dev`. Open the loopback address printed by the server. Run `npm test` for the geometry and gameplay tests. Use `npm run build` for an optimized static build in `dist/`.

First Bloom and The Caged Sun share the garden recording. Foxfire and The Moon Ferry share the ferry recording. Set `GARDEN_AUDIO` and `FERRY_AUDIO` to the respective MP3 paths, or put them at `.local/garden.mp3` and `.local/ferry.mp3`. A level with no recording uses the synthesized sound effects alone. The 3D geometry, textures and effects are generated in the browser.

## How the garden works

World coordinates are `(x, y, z, w)`, with vertical height `y`. A turn preserves `x` and `y`. In the depth plane, with the hare at `(zₚ, wₚ)`, a point at signed distance `u` from the hare in the visible slice has

```text
z = zₚ + u cos θ
w = wₚ + u sin θ
```

At 0° walking changes X and Z. At 90° it changes X and W. The intermediate angles are inspectable. The inset in the first level shows the same line over the ZW section at the hare’s current X. The ferry chart shows the lake at X = 0, with Z across and W down.

- `src/world.js` defines the garden, the shared collision rules and the path search for clicks. Walking can only reach points connected in the current slice.
- `src/slice.js` clips 4D solids built from convex 3D parts with finite W extents. At 90° it computes each XY intersection directly and extrudes it through the W interval.
- `src/architecture.js` builds the solid terrain and structures. Decorative trees and lamps scale into elliptical sections. Grass is fitted to the visible surface of each bank.
- `src/play.js` tracks movement, turns, undo, the light and the gate. `src/main.js` binds controls and draws the active scene.
- `src/lessons.js` defines both tutorial layouts and chooses prompts from the hare’s position, orientation and inventory. `src/training.js` builds the two scenes. `src/shrine.js` animates the gate, lotus and fox.
- `test/lessons.test.js` replays each tutorial at multiple frame rates, checks turns and undo, and tests recovery from different positions on every bank and bridge.
- `src/ferry.js` defines the five-by-five lake, boarding, sailing and landing. Each detailed hint performs a breadth-first search from the current stop with the two collected fish recorded as bits. The two orientations are freely interchangeable at rest.
- `src/chart.js` draws the chart from those same rules. `src/night.js`, `src/belfry.js` and `src/voyage.js` build and animate the twilight garden.
- `test/ferry.test.js` checks the movement rules against a separate board representation, proves all reachable stops can lead to a win, checks both collection orders and replays the puzzle through the bell at multiple frame rates. `test/world.test.js` checks the original puzzle, its geometry and its complete route.

The local developer build has a browser inspection handle, `window.gardenTest`. The optimized bundle omits it.
