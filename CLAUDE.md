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

The app is a single-component application:

- **src/woven-textile.jsx** (~900 lines) - Contains all application logic:
  - React state management for textile parameters
  - Canvas 2D rendering engine for thread visualization
  - Pattern generation algorithms (6 styles: simple, zigzag, diamond, afghan-border, tribal-stripe, kilim)
  - Text rendering with bitmap-based color control
  - Fringe rendering with seeded randomization
  - Export (PNG/JSON) and import functionality

- **src/App.jsx** - Simple wrapper that renders WovenTextile
- **src/main.jsx** - React 19 entry point with StrictMode

## Key Implementation Details

**Canvas Rendering**: Uses 2D context with shadow effects to create 3D thread appearance. Thread colors are determined by warp/weft intersection logic combined with pattern overlays.

**Color Processing**: `adjustColor()` helper modifies hex colors for brightness variations in thread rendering.

**Font Loading**: Google Fonts are dynamically injected into the DOM head when font selection changes.

**Export/Import**: PNG uses canvas.toBlob(), JSON stores all state parameters. Both use blob URLs for browser download.

## Tech Stack

- React 19, Vite 7, TailwindCSS 3
- ESLint 9 (flat config) with React hooks/refresh plugins
- No TypeScript, no test framework, no routing
