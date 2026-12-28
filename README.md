# This is not great Miegakure, Just a tribute

**[Play the six gardens](https://metaskepsis.com/games/miegakure-tribute/)** · [Play on itch.io](https://artnoage.itch.io/miegakure-tribute) · [Watch the 27-second trailer](https://www.youtube.com/shorts/0dFAVPAEBeY) · [Run locally](#running-locally)

This is my unofficial tribute to [Marc ten Bosch’s Miegakure](https://miegakure.com/). His game inspired the 4D turn.

The fox needs a light. The spark is on your island, but there’s no bridge. **Press Space** to turn the garden in four dimensions. The hare stays put. What changed under its feet?

[![Foxfire. A white hare and a fox stand on separate islands, surrounded by floating lanterns.](docs/foxfire.png)](https://metaskepsis.com/games/miegakure-tribute/#foxfire)

Try [Foxfire](https://metaskepsis.com/games/miegakure-tribute/#foxfire) yourself. Pick up the spark, turn, walk across and turn back. Now you’re standing somewhere you couldn’t reach before.

The game runs in a browser with WebGL 2. Two short lessons and four puzzles are open from the start. There is no timer.

## Playing

The game starts with the first unfinished tutorial, then opens **The Caged Sun** once you have finished both. **Skip tutorial** goes straight to the first puzzle. The browser remembers which tutorials you have finished if local storage is available. You can replay them from **Levels**.

- **First Bloom** at `#first-bloom` introduces walking and turning on a jade disc. Follow the gold marker to wake a lotus.
- **Foxfire** at `#foxfire` teaches you to return to the original view in a new place. Deliver a spark to the fox’s lantern.

The prompt changes as you move. If you turn early or wander away, it points the way back. You can use **Levels** at any time to switch gardens or read **How to play**. The tab keeps unfinished gardens in memory until you reload it.

## Puzzles

1. **The Caged Sun** opens at `#caged-sun`. Free a little sun and carry it to the moon gate. Jade discs mark useful places to turn.
2. **The Moon Ferry** opens at `#moon-ferry`. Select the paper boat to board. A sail goes to the last open pool before a reef or the shore. **Stop** in each koi’s pool to bring it along. Bring both to the temple pier and walk up to the bronze bell.
3. **The Kite Mill** opens at `#kite-mill`. Slide through spring, summer and autumn. Free both paper kites and bring the wind back to the mill. Each season reveals different paths. The bright part of the slider shows how far you can travel from your current spot. Step fully onto an island to slide farther. If you tap an island while the season is changing, the hare will walk there when the slide ends, provided there is a path.
4. **The Star Loom** opens at `#star-loom`. Turn the slice through a pair of stars and walk across their bridge. Each crossing changes the thread from blue to gold or back again. Light all seven threads and finish at the Sun. If you lose your way, ask for a hint and choose **A little more** for a useful angle.

| [Sail The Moon Ferry](https://metaskepsis.com/games/miegakure-tribute/#moon-ferry) | [Weave The Star Loom](https://metaskepsis.com/games/miegakure-tribute/#star-loom) |
|---|---|
| [![A paper boat moored beside a moonlit bell tower.](docs/the-moon-ferry.png)](https://metaskepsis.com/games/miegakure-tribute/#moon-ferry) | [![A blue thread connects two star islands. The chart shows the slice through both.](docs/star-loom.png)](https://metaskepsis.com/games/miegakure-tribute/#star-loom) |

## Controls

Click or tap to move. A drag changes the camera. Tap **Turn in 4D** or press **Space** once to see a different slice through the same garden. The hare stays at the same point during a turn. In the boat, watch the gold line on the chart turn through the lake. You can experiment freely and undo as often as you like.

In The Kite Mill the slider moves the hare in the hidden direction. Tap a season or drag for smaller steps. After a quarter turn you can walk along W, and the slider moves you along Z.

In The Star Loom you can keep any angle between −90° and +90° and walk in that slice. Drag the angle slider or turn the line on the chart. Selecting a neighboring star sets the angle for you. Then tap its island in the scene to walk there. You can turn on an island. While you are on a beam, walk to either end or undo.

| Action | Keyboard | Mouse or touch |
|---|---|---|
| Choose a garden | 1 through 4 for the full puzzles | Levels |
| Walk | WASD or arrows | Select the ground |
| Sail | W or S in the starting view | Select a lit circle on the lake or chart |
| Step ashore at a pier | A or D in the starting view | Select the pier or bank |
| Turn 90° | Space | Turn in 4D or Turn 90° |
| Move in the hidden direction at the mill | J and L | Drag the slider or tap a season |
| Choose a slice angle at the loom | J and L | Drag the slider or chart, or select a star |
| Inspect a quarter turn outside the loom | Hold Space, then use left and right | Hold the turn button, then slide sideways |
| Open the map or chart | I | Select the axes or hold the turn button. At the loom the chart stays open. |
| Change the view | Q and E to orbit, C to reset | Drag to orbit, scroll or pinch to zoom |
| Ask for a hint | H | Light bulb |
| Undo a turn, ferry move or advanced action | Z | Use the back arrow or open the light bulb and choose Undo |
| Restart the current level | R | Circular arrow in the main toolbar |
| Mute or unmute | M | Speaker |
| Toggle full screen where available | F | Full screen icon |

## Running locally

Use Node.js 22 or later.

```sh
git clone https://github.com/artnoage/miegakure-tribute.git
cd miegakure-tribute
npm ci
npm test
npm run dev
```

Open [the local game](http://127.0.0.1:5196/). Run `npm run build` for an optimized static build in `dist/`.

The repository includes the synthesized sound effects. Music is optional. To add your own recordings, set `GARDEN_AUDIO` and `FERRY_AUDIO` to the respective MP3 paths or put them at `.local/garden.mp3` and `.local/ferry.mp3` before building. First Bloom, The Caged Sun and The Kite Mill share the garden recording. Foxfire, The Moon Ferry and The Star Loom share the ferry recording.

## How the garden works

World coordinates are `(x, y, z, w)`, with vertical height `y`. A turn preserves `x` and `y`. In the depth plane, with the hare at `(zₚ, wₚ)`, a point at signed distance `u` from the hare in the visible slice has

```text
z = zₚ + u cos θ
w = wₚ + u sin θ
```

At 0° walking changes X and Z. At 90° it changes X and W. In The Star Loom you can walk at intermediate angles and change Z and W together. The inset in the first level shows the same line over the ZW section at the hare’s current X. The ferry chart shows the lake at X = 0, with Z across and W down. The star chart has W across and Z down. On the star chart the white dot follows the hare, and the pale line shows the slice. Press I to enlarge the chart.

- `src/world.js` defines the garden, the shared collision rules and the path search for clicks. Walking can only reach points connected in the current slice.
- `src/slice.js` clips 4D solids built from convex 3D parts with finite W extents. At 90° it computes each XY intersection directly and extrudes it through the W interval.
- `src/architecture.js` builds the solid terrain and structures. Decorative trees and lamps scale into elliptical sections. Grass is fitted to the visible surface of each bank.
- `src/play.js` tracks movement, turns, undo, the light and the gate. `src/main.js` binds controls and draws the active scene.
- `src/lessons.js` defines both tutorial layouts and chooses prompts from the hare’s position, orientation and inventory. `src/training.js` builds the two scenes. `src/shrine.js` animates the gate, lotus and fox.
- `test/lessons.test.js` replays each tutorial at multiple frame rates, checks turns and undo, and tests recovery from different positions on every bank and bridge.
- `src/ferry.js` defines the five-by-five lake, boarding, sailing and landing. Each detailed hint performs a breadth-first search from the current stop with the two collected fish recorded as bits. The two orientations are freely interchangeable at rest.
- `src/chart.js` draws the chart from those same rules. `src/night.js`, `src/belfry.js` and `src/voyage.js` build and animate the twilight garden.
- `test/ferry.test.js` checks the movement rules against a separate board representation, proves all reachable stops can lead to a win, checks both collection orders and replays the puzzle through the bell at multiple frame rates. `test/world.test.js` checks the original puzzle, its geometry and its complete route.
- `src/advanced.js` handles undo and the mill’s extra direction of travel. It computes the connected interval under the hare’s feet from the solid boundaries and the foot radius. `src/mill.js` and `src/wind.js` build the seasonal garden and the paper kites.
- `src/loom.js` projects each spherical island through the hare’s slice and walks in local slice coordinates. The chart and light bridges use the same seven connections. `src/observatory.js` draws the star islands. `src/instrument.js` runs the controls for both puzzles.
- `test/advanced.test.js` searches for a route in both kite orders and replays each route at three frame rates. It also checks the mill’s travel limits and explores all 40 reachable combinations of island and thread state at the loom. It verifies that the shortest solution uses seven crossings and replays a route to the finish from each unfinished combination. It also checks approaches from 101 positions near the rim at both ends of each thread, at four frame rates.

The local developer build has a browser inspection handle, `window.gardenTest`. The optimized bundle omits it.

## Credits

[Marc ten Bosch](https://marctenbosch.com/) created [Miegakure](https://miegakure.com/). The joke in the trailer is a nod to [“Flatland”, xkcd #721 by Randall Munroe](https://xkcd.com/721/).

Vaios Laschos directed this independent tribute. OpenAI Codex wrote the code, procedural models, effects, tests and text. The game uses [Three.js](https://threejs.org/) to draw the gardens in the browser. The hosted version includes AI-generated music. Those recordings are separate from this repository.
