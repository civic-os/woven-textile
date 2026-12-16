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
  - `computeLayout(params)` - canvas size, thread counts (derived from the size when a size preset is set), offsets, text sizing
  - `renderTextile(canvas, params, layout, scale)` - draws into any canvas; the preview uses scale 1, PNG export uses the export scale
  - `ensureFont(family, weight)` - loads Google Fonts; canvas does not wait for web fonts, so the UI redraws when this resolves
  - Pattern generation (6 styles: simple, zigzag, diamond, afghan-border, tribal-stripe, kilim), text rasterized at one pixel per thread, seeded fringe
- **src/textile/config.js** - Defaults, size presets, color themes (Civic OS, Classic), brand palette, font and option lists
- **src/textile/urlState.js** - Encodes the params that differ from the defaults into the URL hash, and decodes them by default type
- **src/App.jsx** - Simple wrapper that renders WovenTextile
- **src/main.jsx** - React 19 entry point with StrictMode

## Key Implementation Details

**Canvas Rendering**: 2D context with highlight/shade edges and drop shadows for a 3D thread look. Thread colors come from warp/weft intersection logic combined with pattern overlays. All coordinates are in layout px; the export scale only multiplies the backing store, so integer scales stay sharp.

**Text Sizing**: `textScale` is a share of the weave height (the original rule, so saved designs reproduce); the weave width caps it, so long text shrinks rather than running off the cloth.

**Sharing**: Settings live in the URL hash (debounced `replaceState`; Safari throws past ~100 history calls in 10 s). JSON export/import holds the same params.

## Tech Stack

- React 19, Vite 7, TailwindCSS 3
- ESLint 9 (flat config) with React hooks/refresh plugins
- No TypeScript, no test framework, no routing
