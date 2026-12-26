# NIGHT APEX

A single-player mountain time trial for WebGL 2. Take the Orihara R/7 down Kurose Pass in heavy rain. This fictional 2.52 km course drops 78.7 metres through 16 bends, five hairpins, a cable-stayed bridge and a tunnel. Three sector clocks and a replayable personal best give you a reference for every run.

[Play the game](https://night-apex-racing.vercel.app/) · [Download the silent 1080p gameplay video](https://night-apex-racing.vercel.app/Night-Apex-Gameplay.mp4)

## Run locally

Use Node.js 24, npm 11 and a hardware-accelerated browser with WebGL 2. From a terminal in the cloned repository, run

```sh
npm ci
npm run build
npm start
```

Open [the local game](http://127.0.0.1:3000/). If the port is in use, try `npm start -- --port 3333`. The static server uses Node's standard library. Press Ctrl+C to stop it.

The build produces a single standalone file at **dist/index.html**, with shaders, textures, fonts and third-party notices embedded. You can serve it from any static HTTP host. Switch back to the same origin and browser profile to keep your ghost.

Use `npm run dev -- --port 3321` while editing. The development server rebuilds on refresh. Run `npm test` for the simulation, input, camera, storage and geometry tests.

## Drive the pass

Select **Start trial**, then hold **W**. Holding **W** on the title screen also starts a run. Timing starts with the first throttle input. The gearbox shifts automatically. The arrow marks the next bend, with its entry distance and a suggested speed. An orange brake warning appears if you arrive too fast.

Brake in a straight line and release before turning. For the first left hairpin, aim for roughly 70 km/h. Briefly pull the handbrake as you turn in to rotate the rear. Unwind the steering and feed the throttle back in as the second set of chevrons comes into view. A rail strike costs speed.

Watch the smooth, darker pools on the wet pavement. At speed, passing through one adds a little drag and reduces steering grip. Water fans out from the tyre that crosses it. With stereo sound enabled, the splash follows that side of the car.

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Start or select | Enter | A |
| Accelerate | W or Up | Right trigger |
| Brake | S or Down | Left trigger |
| Steer | A and D or Left and Right | Left stick or directional pad |
| Handbrake | Space | X |
| Chase or cockpit | C | Y |
| Pause or resume | Esc or P | Menu |
| Restart the trial | R | View |
| Toggle best ghost | G | Setup |
| Toggle sound | M | Setup |
| Open setup from title | Esc | B |

**Touch** works in landscape and portrait. Hold Gas on the right and steer with the arrows on the left. A thumb can slide between neighbouring buttons. Slide activates the handbrake. The top-right camera and pause buttons stay available. Landscape leaves more space for the road and instruments.

**Options** are available from the title or pause screen. Steer assist steadies the car as you release the steering. Motion Low reduces camera rotation, impact shake and optical motion blur. The initial motion setting follows the browser's reduced-motion preference. Engine & rain controls all synthesized effects. Sound starts after a player gesture.

## Timing and replay

- Gold requires a time under 1:32.000. Silver requires under 1:45.000 and bronze under 2:03.000.
- The finish sheet shows all three sector times, peak speed and rail hits.
- Your quickest completed trial becomes the translucent ghost on the next run. Its position is also shown in cyan on the map. A negative time difference means you are ahead at that distance.
- The best run and preferences stay in this browser on this origin. If storage is unavailable, the current session can still retain a best run. The game sends no records anywhere.

Select **Watch replay** at the finish for the last run, or **Setup → Replay best** to watch the saved run. Use the timeline to seek. Camera changes during replay leave your driving camera preference intact.

| Replay action | Keyboard | Standard controller |
| --- | --- | --- |
| Play or pause | Space or P | A or Menu |
| Seek five seconds | Left or Right | Directional pad left or right |
| Start or end | Home or End | — |
| Chase, cockpit or Director | C | Y |
| Hide or restore controls | H | X |
| Back | Esc | B |

The Director camera follows a sequence of 32 authored shots. Use the corner icon to hide replay controls and tap the picture to restore them. R starts a new trial.

## Graphics

Start with **Auto**. It measures sustained frame time, adjusts the scene and pixel budget, and waits before moving back up. If two startup measurements are very slow, it holds the completed title frame still until launch. It never changes the 120 Hz physics step.

| Setting | Rendering budget |
| --- | --- |
| Low | Up to 672 × 378 pixels at 16:9, lighter vehicle geometry, simplified lighting and analytical wet highlights |
| Balanced | Up to 1120 × 630, planar road reflections and edge smoothing |
| High | Up to 1920 × 1080, full vehicle mesh, local reflection probes, mist light shafts and speed-dependent motion blur |
| Ultra | Up to 2560 × 1440, up to four samples per pixel and antialiased foliage |

The limits are pixel areas, so a portrait view uses the same budget with a different shape. Auto can reduce resolution further on slow devices. Software WebGL renders the game for tests and offline capture, but is slow for live driving. On a laptop, use a hardware-accelerated browser, try Balanced if necessary and close other GPU-heavy tabs.

## How it works

The handling model runs at a fixed 120 Hz. A separate velocity heading lets the rear move under handbrake input, with tyre grip and drag affected by water. The renderer combines moving headlamp beams, wet road reflections, fog, rain, vehicle paint probes and spray. The Web Audio engine synthesizes mechanical and weather effects after a user gesture. There is no music.

The [source and artwork guide](SOURCES.md) maps the implementation, lists the third-party notices and explains how to regenerate the procedural maps. All maps needed for a normal build are included. See [the recorder guide](CAPTURE.md) to recreate the silent gameplay take with deterministic driving inputs.

## Release files

The video was captured offline in the actual game, using scripted steering and pedal inputs. It lasts 24.667 seconds at 1920 × 1080, 30 fps, H.264 High, yuv420p. It is hosted separately from this repository. The release checksums are SHA-256.

| File | SHA-256 |
| --- | --- |
| `dist/index.html` | `0c494b95d1e1e21f411a69468c1e4f49ba8056eb818640ae9f58b24e00627989` |
| `Night-Apex-Gameplay.mp4` | `0a3304ed3c0a977e7eba318968bfaa6bb3aa481aefb25bcc0ab3f5b9420b3513` |
