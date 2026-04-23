# GIF Maker — Architecture Guide

## Overview

A browser-based GIF creation tool. All processing happens client-side using WebAssembly, Web Workers, and Canvas APIs. No server, no uploads.

## Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router, Turbopack) |
| UI | React 19, TypeScript |
| Styling | Tailwind CSS v4 (`@theme` directive, dark theme tokens) |
| GIF Encoding | gifenc (pure JS, runs in Web Worker) |
| Video Decode | @ffmpeg/ffmpeg (WASM, lazy-loaded from CDN) |
| Drag & Drop | @dnd-kit/core + @dnd-kit/sortable |
| Package Manager | npm |

## Data Model

### Frame (core unit)

```typescript
interface Frame {
  id: string;
  imageData: ImageData;  // raw RGBA pixels
  thumbUrl: string;      // object URL for display
  delay: number;         // ms until next frame
  width: number;
  height: number;
}
```

Every input source produces `Frame` objects. Every output path consumes them. This is the single shared contract.

### TextOverlay (declarative, non-destructive)

```typescript
interface TextOverlay {
  id: string;
  text: string;
  x: number; y: number;       // 0-1 normalized
  fontSize: number;
  fontFamily: string;
  color: string;
  strokeColor: string;
  strokeWidth: number;
  bold: boolean;
  align: "left" | "center" | "right";
  applyToAll: boolean;
  frameIds: string[];
}
```

Overlays are stored separately from frames. They're composited onto pixel data only at export time via `applyOverlaysToImageData()`.

## Component Tree

```
page.tsx
├── Header (server component)
├── GifMaker (client — orchestrator)
│   ├── SourcePicker (landing — 4 input source cards)
│   │
│   ├── [Input Sources — one active at a time]
│   │   ├── VideoUploader (file picker + ffmpeg trim controls)
│   │   ├── CameraCapture (webcam stop-motion)
│   │   └── ScreenCapture (getDisplayMedia + interval capture)
│   │
│   ├── PreviewCanvas (canvas + transport controls + onion skin)
│   ├── SpeedControls (preview speed + Scale/FPS/Duration tabs)
│   ├── FrameEditor (filmstrip with drag-drop)
│   │   └── FrameThumb × N (thumbnail + DelayPopover)
│   │       └── DelayPopover (slider + presets + FPS readout)
│   ├── TimelineEditor (bar chart + rhythm patterns + playhead)
│   ├── TextOverlayEditor (overlay CRUD panel)
│   └── ExportControls (settings + preview + download/copy)
│       └── ProgressBar
└── Footer (server component)
```

## Hook Architecture

### useFrames (frame state management)
- `frames`, `addFrames`, `removeFrame`, `removeFrames`
- `reorderFrames`, `updateDelay`, `updateDelayBulk`, `updateAllDelays`
- `reverseFrames`, `duplicateFrame`, `boomerangFrames`
- `clearFrames`, `setFrames`

### usePreview (animation loop)
- Accepts `frames`, `{ speedMultiplier, onionSkinning }`
- Returns `canvasRef`, `playing`, `togglePlay`, `currentIndex`, `elapsedFraction`
- Returns `seekToFrame`, `stepForward`, `stepBackward`
- Uses `requestAnimationFrame` with ref-based frame tracking (not state, to avoid re-renders per tick)

### useGifExport (encoding pipeline)
- Returns `exportGif`, `cancelExport`, `progress`, `exporting`
- Returns `result` (blob + URL + size), `downloadResult`, `copyToClipboard`, `clearResult`
- Spawns a Web Worker, transfers pixel buffers, receives encoded GIF

## Data Flow

```
┌─────────────────────────────────────────────────┐
│ Input Sources                                   │
│ (images, video, camera, screen, clipboard paste) │
└─────────────┬───────────────────────────────────┘
              │ loadImageAsFrame()
              ▼
┌─────────────────────────────┐
│ Frame[] (useFrames state)   │◄── reorder, delay, reverse, etc.
└─────────────┬───────────────┘
              │
    ┌─────────┴─────────┐
    ▼                   ▼
┌──────────┐    ┌──────────────┐
│ Preview  │    │ Export        │
│ (canvas  │    │ normalize()   │
│  + rAF)  │    │ overlays()    │
└──────────┘    │ → Worker      │
                │ → gifenc      │
                │ → Blob        │
                └──────┬───────┘
                       ▼
               ┌──────────────┐
               │ GIF Result   │
               │ preview/dl/  │
               │ clipboard    │
               └──────────────┘
```

## Key Technical Details

### GIF Encoding Pipeline
1. `normalizeFrames()` — pads all frames to same dimensions (centered)
2. `applyOverlaysToImageData()` — bakes text overlays into pixel data
3. `scaleImageData()` — resizes if export dimensions differ from source
4. Frames sent to Web Worker via `postMessage` with transferable `ArrayBuffer`s
5. Worker runs gifenc: `quantize()` → `applyPalette()` → `writeFrame()` per frame
6. Encoded bytes sent back as transferable `ArrayBuffer`
7. Blob created, object URL generated for preview/download

### ffmpeg.wasm (Video → Frames)
- Lazy-loaded via dynamic `import()` — not in the bundle
- Core WASM (~30MB) fetched from `unpkg.com/@ffmpeg/core@0.12.6/dist/umd/`
- Singleton pattern — only loaded once, reused across multiple video imports
- Runs `ffmpeg -i input -vf fps=N,scale=W:H frame_%04d.png`
- Output PNGs read from virtual filesystem, converted to Frame objects

### Screen Recording
- `getDisplayMedia()` → MediaStream → hidden `<video>` element
- `setInterval` at target FPS draws video frame to OffscreenCanvas
- Each tick: canvas → PNG blob → File → `loadImageAsFrame()` → Frame
- Auto-stops at max duration or on browser "Stop sharing" event

### COOP/COEP Headers
Set by [`middleware.ts`](../middleware.ts) for `next dev` / `next start` / Vercel, [`vercel.json`](../vercel.json) as a backup on Vercel, and [`public/_headers`](../public/_headers) for static export (e.g. Cloudflare Pages). Required for `SharedArrayBuffer` (ffmpeg.wasm). See [`docs/deployment.md`](deployment.md).

## File Reference

### `/lib/` — Utilities & Hooks
| File | Purpose |
|------|---------|
| `types.ts` | Frame, GifSettings, TextOverlay, ExportProgress, Worker message types |
| `canvas-utils.ts` | loadImageAsFrame, normalizeFrames, scaleImageData |
| `delay-utils.ts` | DELAY_PRESETS, SPEED_PRESETS, msToFps, fpsToMs, clampDelay, formatDuration |
| `rhythm-patterns.ts` | Easing functions for frame delay distribution (uniform, ease-in/out, ping-pong, stagger) |
| `text-overlay-utils.ts` | drawTextOverlay, applyOverlaysToImageData, createDefaultOverlay |
| `gif-encoder.ts` | gifenc wrapper (quantize + applyPalette + writeFrame loop) |
| `gif-encoder.worker.ts` | Web Worker that runs gif-encoder off main thread |
| `gifenc.d.ts` | TypeScript declarations for gifenc (no built-in types) |
| `ffmpeg-loader.ts` | Lazy ffmpeg.wasm loader + extractFramesFromVideo |
| `use-frames.ts` | Hook: Frame[] CRUD, reorder, bulk delay, reverse/duplicate/boomerang |
| `use-preview.ts` | Hook: rAF animation loop, speed multiplier, seek, onion skinning |
| `use-gif-export.ts` | Hook: Worker lifecycle, progress, result blob, download, clipboard |

### `/components/` — UI Components
| File | Purpose |
|------|---------|
| `GifMaker.tsx` | Top-level orchestrator, lifts usePreview, manages mode/overlays |
| `SourcePicker.tsx` | Landing page: 4 input source cards (images, video, camera, screen) |
| `ImageUploader.tsx` | Multi-file image picker |
| `VideoUploader.tsx` | Video file picker + trim + FPS controls + ffmpeg extraction |
| `CameraCapture.tsx` | Webcam stop-motion (snap button + thumbnail strip) |
| `ScreenCapture.tsx` | Screen recording (getDisplayMedia + interval capture) |
| `PreviewCanvas.tsx` | Canvas display + transport controls + frame scrubber + onion skin toggle |
| `SpeedControls.tsx` | Preview speed slider + Scale/FPS/Duration tabs with Apply |
| `FrameEditor.tsx` | Filmstrip: dnd-kit sortable, multi-select, bulk toolbar, keyboard shortcuts |
| `FrameThumb.tsx` | Single frame: thumbnail, drag handle, selection ring, DelayPopover |
| `DelayPopover.tsx` | Delay editing popover: slider, steppers, presets, FPS readout |
| `TimelineEditor.tsx` | Bar chart of delays, drag-to-adjust, rhythm patterns, playhead |
| `TextOverlayEditor.tsx` | Text overlay CRUD: font, color, position, stroke, per-frame scope |
| `ExportControls.tsx` | Dimensions, colors, speed presets, GIF preview, download, copy |
| `ProgressBar.tsx` | Encoding progress display |
| `Header.tsx` | App branding (server component) |
| `Footer.tsx` | Privacy note + links (server component) |

## Theme Tokens

Defined in `globals.css` via Tailwind v4 `@theme`:

| Token | Value | Usage |
|-------|-------|-------|
| `surface-0` | `#0a0a0b` | Page background |
| `surface-1` | `#141416` | Card/panel backgrounds |
| `surface-2` | `#1e1e22` | Elevated surfaces, inputs |
| `surface-3` | `#2a2a30` | Hover states |
| `border` | `#333339` | Default borders |
| `border-hover` | `#4a4a52` | Hover borders |
| `text-primary` | `#f0f0f2` | Primary text |
| `text-secondary` | `#9a9aa8` | Secondary text |
| `text-muted` | `#6a6a78` | Tertiary/muted text |
| `accent` | `#6c5ce7` | Purple — buttons, active states |
| `accent-hover` | `#7c6ef7` | Purple hover |
| `danger` | `#e74c3c` | Delete, destructive actions |
| `success` | `#2ecc71` | Playhead, positive states |
