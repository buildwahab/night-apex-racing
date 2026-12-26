# Record a silent gameplay clip

This recorder drives the live WebGL 2 game with deterministic steering, throttle, brake and handbrake input. It presses Enter to start and C to switch between the two driving cameras. The visible game runs the same 120 Hz physics, pace notes, wet-road rendering, gauges and timer as a live trial.

The default take opens in motion at the first hairpin. It includes a left slide, the vermilion bridge, the cockpit view, the first sector line, the opposite hairpin and the tunnel entrance. There are no title cards or editorial cuts. The perspective changes are in-game camera switches.

## Prerequisites

Install Node.js 24, npm 11, a Chromium browser and FFmpeg with libx264 and ffprobe. Run commands from the cloned project directory. The recorder reads the bundled file from dist and serves that exact file on a temporary loopback port.

    npm ci
    npm run build
    npm test
    npm run capture
    npm run verify -- capture/Night-Apex.mp4

Open the normal game URL and check your first drive before making a recording. The capture command launches a separate browser context with a manual clock, mutes the game, then takes a real browser screenshot every four physics ticks. Rendering is offline. The output frame rate can exceed the real-time performance of the computer doing the recording.

## Output

| Property | Default |
| --- | --- |
| File | capture/Night-Apex.mp4 |
| Video | H.264 High, progressive, yuv420p, limited-range BT.709 |
| Canvas | 1920 × 1080, Ultra, device scale 1 |
| Rate | 30 frames per second, constant |
| Length | 740 frames, about 24.667 seconds |
| Audio | No audio stream |
| Compression | libx264 slow, CRF 15, 18 Mb/s maximum rate and 4.8 Mb buffer |
| Timing | Start from 12.55 seconds of simulated driving, without a menu introduction |

The first frame is one frame interval after the start offset. Steering feedback in [tools/showcase.mjs](tools/showcase.mjs) supplies only control commands. The recording script checks each browser frame against a second run of the dynamics. A difference in longitudinal distance, lateral placement, speed or slip stops the take. No transforms are injected into the scene.

The frame folder contains lossless PNGs, a take manifest and a local telemetry CSV. The game sends no telemetry over the network. The verifier checks stream count, pixel format, color tags, time stamps, average and rolling one-second bitrate. It decodes the video at reduced resolution to detect black frames, duplicates and very low motion.

Frame numbers start at zero. Clock time is the game's race timer, while video time starts at the first exported frame. Station and lateral offset are in metres, with a positive offset to the right. Steering and body slip also use positive values for right turns. Pedals, handbrake and steering are the smoothed control responses. Left and right water values describe the tyre contact with standing water on a scale of zero to one. Grade is negative downhill.

## Find a moment in the default take

| Video time | Frame | Action |
| --- | --- | --- |
| 0.00 s | 0 | Braking at 117 km/h on the approach to the first left hairpin |
| 2.13 s | 64 | Peak left slide at 16.34° of body slip |
| 2.23 s | 67 | Right tyres in standing water during the left slide |
| 8.97 s | 269 | Switch to the cockpit on the 9% bridge descent |
| 11.20 s | 336 | 137 km/h at the far bridge tower |
| 13.17 s | 395 | Return to chase view at 107 km/h |
| 16.07 s | 482 | The timing display advances to sector two |
| 18.13 s | 544 | Opposite slide, with 14.5° of body slip to the right |
| 23.43 s | 703 | Pass the 926 m tunnel entrance |
| 24.63 s | 739 | Last frame, accelerating through the tunnel at 120 km/h |

For a clean still of a particular moment, use its PNG from the frame directory. The MP4 uses 4:2:0 chroma subsampling and lossy compression, so a decoded video frame can differ slightly.

## Local fallback and alternate views

Allow several GB for the intermediate images. At high resolution a CPU-only render can take hours. Use a short rehearsal before committing to a long take.

    npm run capture -- --seconds 4 --size 960x540 --quality 1 --output capture/Rehearsal.mp4

For a run from the grid, use a different output name. The optional introduction is measured in seconds.

    npm run capture -- --start 0 --intro 1 --view chase --seconds 20 --output capture/Grid.mp4

Use `--view cockpit` to stay inside the car or `--view both` for the planned switches. Use `--quality 0`, `1`, `2` or `3` for Low through Ultra. Run `npm run capture -- --help` for all options.

- Set `BROWSER` to an absolute Chromium, Chrome or Edge executable path if needed.
- Set `GPU=1` to let Chromium choose an available graphics backend. By default the recorder requests the software renderer for repeatable headless operation.
- Set `FFMPEG` and `FFPROBE` to executable paths if those programs are unavailable on PATH.
- If FFmpeg is unavailable, add `--frames-only`. Once it is installed, repeat the same take with `--encode-only` instead.
- Repeat the same command to resume after interruption. Missing files, incomplete PNG headers, mismatched dimensions and missing PNG end markers trigger a fresh render of the affected frames. A manifest binds each folder to the build, driver and settings. Use a new output name or a new `--frames` directory when changing them.
- The release verifier expects the full 15–25 second 1080p delivery format. The recorder also verifies shorter and smaller test encodes with their own parameters.

For a human-driven recording, play the normal URL, press M to mute, choose a fixed graphics setting and capture the game window with a local screen recorder. A finished run can be played through Watch replay. Press C to choose the camera, then H to hide the transport. Label a replay and a scripted take appropriately when sharing.
