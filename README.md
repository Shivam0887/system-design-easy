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

## Built-in screen recorder

The topbar **Record** button opens a browser-only recorder. Nothing is uploaded and no backend is involved.

- **Lesson reel** is the default. It renders the lesson into a dedicated 1080p canvas with broadcast-sized title, artwork, animated captions and a progress bar, then records that canvas at up to 30 fps. Works at any window size and needs no screen sharing or picker; the output is always a finished vertical (9:16) or lesson-shaped video with no browser chrome. Captions highlight the current word, and light/dark themes, category label, watermark and progress use the app's live palette. The HUD shows **STARTING** while the encoder spins up; the lesson is paused during that warmup and resumes when **REC** goes live, so the recorder's start latency never eats the first beats of a take.
- **Diagram only** records just the animated stage frame. Choose **This Tab** in the browser picker; the stage is cropped live with Chromium's `CropTarget` (Chrome / Edge). If you share a screen or window instead, the recorder automatically switches to **Select area**; recording stays disabled until you draw a frame, so the full display is never recorded by accident.
- **Select area** is the Snipping Tool-style mode: share any screen, window, or tab, then drag a frame over the diagram. Only the framed area is recorded. Drag on empty preview space to draw a new frame, use the handles to resize, and choose free, 16:9, 4:3, 9:16, 4:5, 1:1, or lesson-matched aspect ratios. **Fit to diagram** snaps the frame to this tab's lesson stage. Keep the page still while recording a manual area, because the frame is fixed to the shared surface.
- **Whole screen** records the selected screen, window, or tab as-is.
- Video: 24 / 30 / 60 fps outside reel mode (reel mode records at up to 30 fps), compact / balanced / high quality presets, optional max output height, MP4 (H.264 Main profile when available) with WebM (VP9/Opus) fallback, even output dimensions. Lesson reel output is 1080x1920 for 9:16 lessons (1920x1080 for 16:9, 1080x1350 for 4:5, 1080x1080 for 1:1).
- Audio: tab/system audio from `getDisplayMedia`, an optional microphone with device picker, gain, voice cleanup, mute, and live level meters. Microphone and system audio are mixed through Web Audio. Reel mode records microphone audio only, since there is no screen-share source.
- Controls: 3-2-1 countdown, pause/resume, manual stop, live timer/size HUD, auto or manual download.
- Playback is manual apart from Lesson reel's encoder warmup: the lesson pauses while the encoder starts and resumes when REC goes live. The recorder never advances steps.

Browser support: browsers do not expose rectangle selection before a screen share starts, so area selection always happens on the live preview after the picker. `localhost` or HTTPS is required. Chrome / Edge are recommended for automatic diagram cropping, canvas recording, and tab/system audio. On Windows, choose **Entire Screen** and enable **Share system audio** for desktop sound; sharing a tab captures tab audio where the browser supports it. macOS browsers usually expose tab audio only, so use a microphone or a virtual audio device for system sound. Firefox and Safari use Select area / Whole screen and may use WebM. In Select area and Whole screen modes, the floating recording HUD is part of the captured pixels if it overlaps the frame; Diagram only and Lesson reel exclude it.

## Architecture

- `src/diagram/iso.js` - 2:1 isometric projection, safe-zone auto-fit, rounded rings, hulls, prisms, and arc-length pipe slicing/sampling.
- `src/diagram/palette.js` - semantic pastel fill + 1px stroke palette tokens (Light and Dark themes).
- `src/diagram/shapes.js` - exact 2.5D isometric shapes (`laptop`, `phone`, `router`, `switch`, `hub`, `modem`, `firewall`, `server`, `database`, `cloud`, `submarineCable`, `tableCard`, `sequenceBridge`, `layerStack`, `encapsulation`, `stageNode`, `envelope`, `postOffice`, `mailbox`, `house`, `truck`, `packetToken`, `zonePlate`, `labelPill`).
- `src/diagram/timeline.js` - deterministic sequential phase scheduler (`play`, `pause`, `restart`, `seekPhase`, `setSpeed`).
- `src/diagram/engine.js` - declarative diagram spec validator, responsive aspect layout resolver (`16:9`, `9:16`, `1:1`), layered SVG renderer, and animation loop.
- `src/lessons/` - declarative topic modules (`internet.js`, registered in `index.js`).
- `src/main.js` - app shell, collapsible sidebar, creator visual studio controls, lecture notes drawer, clean recording mode, and sequential playback.
- `src/recorder/recorder.js` - `getDisplayMedia` + `MediaRecorder` engine, external canvas/video-track attach, format/capability detection, bitrate presets, pause/resume, and teardown.
- `src/recorder/reel-renderer.js` - high-resolution canvas compositor for Lesson reel: title, SVG artwork rasterization (split into floor/packets/entities for frame-rate), captions with current-word highlight, progress bar, watermark, theme palette, and `captureStream` pump.
- `src/recorder/audio.js` - system/tab + microphone capture, Web Audio mixing, gain/mute, and level metering.
- `src/recorder/regions.js` - normalized crop geometry and the `requestVideoFrameCallback` canvas cropper for Select area.
- `src/recorder/recorder-ui.js` - recorder launcher, setup dialog, crop editor, recording HUD, countdown, and result/download view.
- `src/recorder/recorder.css` - recorder-specific styles using the existing warm paper/ink tokens.
- `src/styles.css` - warm paper/ink theme, 1px hairline SVG styling, Light/Dark palette tokens, responsive and recording-ready layouts.
