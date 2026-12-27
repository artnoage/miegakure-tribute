# The Caged Sun

Guide a white hare through a four-dimensional garden, free a little sun and bring it to the moon gate. One puzzle, no timer. A browser with WebGL 2 is required.

## Playing

| Action | Keyboard | Mouse or touch |
|---|---|---|
| Walk | WASD or arrows | Click or tap the ground |
| Turn through the fourth dimension | Space | Turn in 4D |
| Inspect the rotation | Hold Space, then use left and right | Hold the turn button, then slide sideways |
| Show the slice map | I | Select the axes |
| Change the view | Q and E to orbit, C to reset | Drag to orbit, scroll or pinch to zoom |
| Ask for a hint | H | Light bulb |
| Undo the last turn and the walk since then | Z | Light bulb, then Undo turn |
| Restart | R | Circular arrow |
| Mute or unmute | M | Speaker |
| Toggle full screen where available | F | Full screen icon |

You can turn anywhere. The hare stays at the same point in four dimensions throughout the turn. Watch what happens to objects as the new slice passes through them.

## Running locally

Use Node.js 22 or later and run `npm ci`, then `npm run dev`. Open the loopback address printed by the server. Run `npm test` for the geometry and gameplay tests. Use `npm run build` for an optimized static build in `dist/`.

The score is an optional MP3. Set `GARDEN_AUDIO` to its path or put it at `.local/garden.mp3`. Without it the game uses the synthesized sound effects alone. The 3D geometry, textures and effects are generated in the browser.

## How the garden works

World coordinates are `(x, y, z, w)`, with vertical height `y`. A turn preserves `x` and `y`. In the depth plane, with the hare at `(zₚ, wₚ)`, a point at signed distance `u` from the hare in the visible slice has

```text
z = zₚ + u cos θ
w = wₚ + u sin θ
```

At 0° walking changes X and Z. At 90° it changes X and W. The intermediate angles are inspectable. The inset shows the same line over a ZW section at the hare's current X.

- `src/world.js` defines the garden, the shared collision rules and the path search for clicks. Walking can only reach points connected in the current slice.
- `src/slice.js` clips 4D solids built from convex 3D parts with finite W extents. At 90° it computes each XY intersection directly and extrudes it through the W interval.
- `src/architecture.js` builds the solid terrain and structures. Decorative trees and lamps scale into elliptical sections. Grass is fitted to the visible surface of each bank.
- `src/play.js` tracks movement, turns, undo, the light and the gate. `src/main.js` binds controls and draws the scene.

The local developer build has a browser inspection handle, `window.gardenTest`. The optimized bundle omits it.
