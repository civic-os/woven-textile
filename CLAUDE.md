# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Woven Textile is a React + Vite interactive web application for generating and visualizing woven textile patterns. It renders canvas-based simulations of warp/weft thread weaves with customizable colors, decorative patterns, text overlays, and fringe.

## Commands

```bash
npm run dev      # Start Vite dev server with HMR
npm run build    # Production build to dist/
npm run lint     # ESLint on all .js/.jsx files
npm run preview  # Preview production build
```

## Architecture

- **src/woven-textile.jsx** - The UI: React state for the textile params, controls, preview, export/import, URL sync
- **src/textile/render.js** - Pure layout and drawing:
  - `computeLayout(params)` - canvas size, effective thread width (anti-moiré can widen it), thread counts (derived from the size when a size preset is set), offsets, text sizing
  - `renderTextile(canvas, params, layout, scale)` - draws into any canvas; the preview uses scale 1, PNG export uses the export scale
  - `ensureFont(family, weight)` - loads Google Fonts; canvas does not wait for web fonts, so the UI redraws when this resolves
  - Pattern generation (6 styles: simple, zigzag, diamond, afghan-border, tribal-stripe, kilim), text rasterized at one pixel per thread, seeded fringe
- **src/textile/config.js** - Defaults, size presets, color themes (Civic OS, Classic), brand palette, font and option lists
- **src/textile/urlState.js** - Encodes the params that differ from the defaults into the URL hash, and decodes them by default type
- **src/App.jsx** - Simple wrapper that renders WovenTextile
- **src/main.jsx** - React 19 entry point with StrictMode
- **scripts/moire_check.py** - Dev-only moiré score for an exported PNG (needs opencv-python, numpy); not part of the build

## Key Implementation Details

**Canvas Rendering**: 2D context with highlight/shade edges and drop shadows for a 3D thread look. Thread colors come from warp/weft intersection logic combined with pattern overlays. All coordinates are in layout px; the export scale only multiplies the backing store, so integer scales stay sharp.

**Anti-moiré** (`antiMoire`, `minDisplayWidth`; off by default so old links and JSON render pixel-identical): checks the thread width against a display-safe minimum, `safeThreadWidth(params)`: one weave repeat (2 × step) at least 6.5 CSS px at `minDisplayWidth`, i.e. step ≥ 3.25 × width / minDisplayWidth. 6.5 is measured with round-yarn shading (worst moiré ~3.0 at 500–1200 px displays on the OG card), not derived. The thread width is never changed silently: choosing a preset or turning anti-moiré on sets it to the minimum, thinner is allowed with a warning (`layout.displaySafe`). It also shades every yarn, letters and their shadow included, as round yarns: a cross-thread gradient from a Lambert profile lit from the top left (`ROUND_YARN`: flat crown, steep roll-off to the edges), a shadow offset scaled with the thread at alpha 0.12, and gaps filled at the edge brightness (ground: the thread colors' mid-tone; letters and shadow: their own color). The gradient is in layout px, so higher export scales render a finer curve rather than enlarged bands. With anti-moiré off, everything keeps the crisp 2 px bands. Choosing a size preset turns it on with the preset's `displayWidth`. Check changes with `scripts/moire_check.py` (≤ 3.0 is clean; the pre-anti-moiré OG card scores ~5.5).

**Fringe**: strand width, wave and fray scale with the thread width (drawn for a 5 px thread), in every design.

**Text Sizing**: `textScale` is a share of the weave height (the original rule, so saved designs reproduce); the weave width caps it, so long text shrinks rather than running off the cloth.

**Preview Rendering**: a render takes 40–150 ms, so the preview redraws only after the settings stop changing for `RENDER_DELAY_MS` (150 ms); the controls and their layout-derived labels update at once, and the stale canvas is dimmed under a spinner meanwhile. Exports render synchronously.

**Sharing**: Settings live in the URL hash (debounced `replaceState`; Safari throws past ~100 history calls in 10 s). JSON export/import holds the same params.

## Tech Stack

- React 19, Vite 7, TailwindCSS 3
- ESLint 9 (flat config) with React hooks/refresh plugins
- No TypeScript, no test framework, no routing
