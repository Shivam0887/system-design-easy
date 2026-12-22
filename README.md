# System Design Easy

Visual, sequential 2.5D isometric explainers for system design, networking, infrastructure, and technical concepts - built for classroom-style learning and direct screen recording in horizontal (16:9), vertical (9:16), and square (1:1) formats.

## Run

```bash
npm install
npm run dev
```

## Build

```bash
npm run build     # builds to dist/
npm run preview   # serve the production build
```

## Unlisted lesson scripts

Production builds serve an encrypted reader at `/scripts/#<key>` over HTTPS.
The key comes from the ignored local file `script/.reader-key`. Anyone with
the full link can read all scripts. Append `/docker` to that link to open
Docker directly. **Include timestamps** applies to both **Copy script** and
individual sections. Recording directions stay out of the copied text.

The reader pairs timecoded Hinglish narration in `script/<lesson-id>.md` with
the English voiceover in the lesson catalog. For scripts outside the catalog,
provide matching English Markdown in `script/english/<lesson-id>.md`. The
script folder stays out of Git. After editing the narration, run
`node tools/pack-scripts.js` locally and commit the updated
`tools/voiceovers.bin`. Keep a backup of the key. The first run creates
one if it is missing, which changes the link.

For a live local preview, set `SCRIPT_PATH` in the ignored `.env.local` to a
random URL segment (16–128 letters, digits, underscores or hyphens). Restart
Vite and visit `/<SCRIPT_PATH>/`. This also adds a plaintext offline copy to
local builds. Leave `SCRIPT_PATH` unset in CI so only the encrypted reader ships.

## Built-in screen recorder

The topbar **Record** button opens a browser-only recorder. Nothing is uploaded and no backend is involved.

- **Diagram only** is the default. It renders just the animated lesson diagram into a dedicated 1080p canvas — no title, captions, progress bar, or browser chrome — and records that canvas at up to 30 fps. Works at any window size and needs no screen sharing or picker. The output follows the lesson's authored aspect (1080x1920 for 9:16, 1920x1080 for 16:9, 1080x1350 for 4:5, 1080x1080 for 1:1) with the app's live theme palette and the studio watermark when one is set. The HUD shows **STARTING** while the encoder spins up; the lesson is paused during that warmup and resumes when **REC** goes live, so the recorder's start latency never eats the first beats of a take.
- **Select area** is the Snipping Tool-style mode: share any screen, window, or tab, then drag a frame over the diagram. Only the framed area is recorded. Drag on empty preview space to draw a new frame, use the handles to resize, and choose free, 16:9, 4:3, 9:16, 4:5, 1:1, or lesson-matched aspect ratios. **Fit to diagram** snaps the frame to this tab's lesson stage. Keep the page still while recording a manual area, because the frame is fixed to the shared surface.
- **Whole screen** records the selected screen, window, or tab as-is.
- Video: 24 / 30 / 60 fps outside Diagram only (Diagram only records at up to 30 fps), compact / balanced / high quality presets, optional max output height, MP4 (H.264 Main profile when available) with WebM (VP9/Opus) fallback, even output dimensions.
- Audio: tab/system audio from `getDisplayMedia`, an optional microphone with device picker, gain, voice cleanup, mute, and live level meters. Microphone and system audio are mixed through Web Audio. Diagram only records microphone audio only, since there is no screen-share source.
- Controls: 3-2-1 countdown, pause/resume, manual stop, live timer/size HUD, auto or manual download.
- Playback is manual apart from Diagram only's encoder warmup: the lesson pauses while the encoder starts and resumes when REC goes live. The recorder never advances steps.

Browser support: browsers do not expose rectangle selection before a screen share starts, so area selection always happens on the live preview after the picker. `localhost` or HTTPS is required. Chrome / Edge are recommended for canvas recording and tab/system audio. On Windows, choose **Entire Screen** and enable **Share system audio** for desktop sound; sharing a tab captures tab audio where the browser supports it. macOS browsers usually expose tab audio only, so use a microphone or a virtual audio device for system sound. Firefox and Safari use Select area / Whole screen and may use WebM. In Select area and Whole screen modes, the floating recording HUD is part of the captured pixels if it overlaps the frame; Diagram only excludes it.

## Architecture

- `src/diagram/iso.js` - 2:1 isometric projection, safe-zone auto-fit, rounded rings, hulls, prisms, and arc-length pipe slicing/sampling.
- `src/diagram/palette.js` - semantic pastel fill + 1px stroke palette tokens (Light and Dark themes).
- `src/diagram/shapes.js` - exact 2.5D isometric shapes (`laptop`, `phone`, `router`, `switch`, `hub`, `modem`, `firewall`, `server`, `database`, `cloud`, `submarineCable`, `tableCard`, `sequenceBridge`, `layerStack`, `encapsulation`, `stageNode`, `envelope`, `postOffice`, `mailbox`, `house`, `truck`, `packetToken`, `zonePlate`, `labelPill`).
- `src/diagram/timeline.js` - deterministic sequential phase scheduler (`play`, `pause`, `restart`, `seekPhase`, `setSpeed`).
- `src/diagram/engine.js` - declarative diagram spec validator, responsive aspect layout resolver (`16:9`, `9:16`, `1:1`), layered SVG renderer, and animation loop.
- `src/lessons/` - declarative topic modules (`internet.js`, registered in `index.js`).
- `src/main.js` - app shell, collapsible sidebar, creator visual studio controls, lecture notes drawer, clean recording mode, and sequential playback.
- `src/recorder/recorder.js` - `getDisplayMedia` + `MediaRecorder` engine, external canvas/video-track attach, format/capability detection, bitrate presets, pause/resume, and teardown.
- `src/recorder/reel-renderer.js` - high-resolution canvas compositor for Diagram only. It caches the floor and artwork, applies the theme and watermark, and feeds `captureStream`.
- `src/recorder/stage-sprites.js` reuses rendered shapes, shadows, and labels during lifts and fades. `src/recorder/stage-effects.js` draws links, packets, and effects directly from the live SVG geometry and styles.
- `src/recorder/audio.js` - system/tab + microphone capture, Web Audio mixing, gain/mute, and level metering.
- `src/recorder/regions.js` - normalized crop geometry and the `requestVideoFrameCallback` canvas cropper for Select area.
- `src/recorder/recorder-ui.js` - recorder launcher, setup dialog, crop editor, recording HUD, countdown, and result/download view.
- `src/recorder/recorder.css` - recorder-specific styles using the existing warm paper/ink tokens.
- `src/styles.css` - warm paper/ink theme, 1px hairline SVG styling, Light/Dark palette tokens, responsive and recording-ready layouts.
