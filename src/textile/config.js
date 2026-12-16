// Static configuration for the woven textile generator: defaults, option lists,
// size presets and color themes. Everything here is plain data.

export const DEFAULT_PARAMS = {
  // Canvas
  sizePreset: 'auto', // 'auto' sizes the canvas from the threads; any other preset derives the threads from the size
  targetWidth: 1200,
  targetHeight: 630,
  padding: 24, // px between the canvas edge and the weave (or the fringe tips)
  backgroundColor: '#F5F0E6',
  transparentBackground: false,
  exportScale: 2,

  // Anti-moiré: off by default so existing designs and links render unchanged
  antiMoire: false,
  minDisplayWidth: 500, // CSS px: the narrowest width the graphic is shown at

  // Weave
  threadCountW: 80,
  threadCountH: 32,
  threadWidth: 5,
  patternRows: 3,
  fringeLength: 20,
  showPattern: true,
  patternStyle: 'afghan-border',
  fringePosition: 'horizontal', // 'vertical' = top/bottom, 'horizontal' = left/right

  // Text
  text: 'Woven',
  showText: true,
  textScale: 0.65, // share of the weave height; the width caps it
  textFont: 'Poppins',
  textWeight: 700,

  // Colors: warp is vertical, weft is horizontal
  patternColor1: '#C9C84E',
  patternColor2: '#3A7859',
  patternAccent: '#6BC4EA',
  warpColor1: '#3A7859',
  warpColor2: '#515151',
  weftColor1: '#C9C84E',
  weftColor2: '#6BC4EA',
  textColor: '#FFFFFF', // text uses the same color in both directions, so it reads as solid
  textShadowColor: '#2C2C2C',
  textShadowDirection: 'br', // tl, t, tr, l, r, bl, b, br
};

// Width x height in px. 'auto' and 'custom' carry no size of their own.
// displayWidth: the narrowest CSS width the graphic is usually shown at, which
// anti-moiré sizes the threads for (custom uses half its width).
export const SIZE_PRESETS = [
  { value: 'auto', label: 'Fit to threads' },
  { value: 'og', label: 'Link preview / Open Graph (1200×630)', width: 1200, height: 630, displayWidth: 500 },
  { value: 'square', label: 'Square post (1080×1080)', width: 1080, height: 1080, displayWidth: 500 },
  { value: 'portrait', label: 'Portrait post (1080×1350)', width: 1080, height: 1350, displayWidth: 500 },
  { value: 'linkedin-banner', label: 'LinkedIn banner (1584×396)', width: 1584, height: 396, displayWidth: 1128 },
  { value: 'x-header', label: 'X header (1500×500)', width: 1500, height: 500, displayWidth: 600 },
  { value: 'slide', label: 'Slide 16:9 (1920×1080)', width: 1920, height: 1080, displayWidth: 960 },
  { value: 'email', label: 'Email header (600×200)', width: 600, height: 200, displayWidth: 600 },
  { value: 'custom', label: 'Custom…' },
];

// Civic OS brand colors (KB: decisions/website-color-palette.md) first, then the generator's originals.
export const PALETTE = [
  { value: '#3A7859', label: 'Civic OS green' },
  { value: '#2C5B44', label: 'Civic OS dark green' },
  { value: '#6BC4EA', label: 'Civic OS light blue' },
  { value: '#EAF6FC', label: 'Civic OS callout tint' },
  { value: '#C9C84E', label: 'Civic OS gold' },
  { value: '#484848', label: 'Civic OS text gray' },
  { value: '#FFFFFF', label: 'White' },
  { value: '#F5F0E6', label: 'Cream' },
  { value: '#515151', label: 'Gray' },
  { value: '#2C2C2C', label: 'Charcoal' },
  { value: '#8B4513', label: 'Brown' },
  { value: '#DC143C', label: 'Crimson' },
];

// A theme overwrites only the keys it names.
export const THEMES = [
  {
    value: 'civic-os',
    label: 'Civic OS',
    params: {
      warpColor1: '#3A7859',
      warpColor2: '#2C5B44',
      weftColor1: '#6BC4EA',
      weftColor2: '#3A7859',
      patternColor1: '#C9C84E',
      patternColor2: '#2C5B44',
      patternAccent: '#6BC4EA',
      textColor: '#FFFFFF',
      textShadowColor: '#2C5B44',
      backgroundColor: '#FFFFFF',
      textFont: 'Public Sans',
      textWeight: 800,
    },
  },
  {
    value: 'classic',
    label: 'Classic',
    params: Object.fromEntries(
      [
        'warpColor1', 'warpColor2', 'weftColor1', 'weftColor2',
        'patternColor1', 'patternColor2', 'patternAccent',
        'textColor', 'textShadowColor', 'backgroundColor', 'textFont', 'textWeight',
      ].map((key) => [key, DEFAULT_PARAMS[key]]),
    ),
  },
];

// web: loaded from Google Fonts with these weights; the others are system fonts.
export const FONT_OPTIONS = [
  { value: 'Public Sans', label: 'Public Sans', web: [400, 700, 800, 900] },
  { value: 'Poppins', label: 'Poppins', web: [400, 700, 800, 900] },
  { value: 'Roboto', label: 'Roboto', web: [400, 700, 900] },
  { value: 'Arial', label: 'Arial' },
  { value: 'Georgia', label: 'Georgia (Serif)' },
  { value: 'Times New Roman', label: 'Times New Roman' },
  { value: 'Courier New', label: 'Courier (Mono)' },
  { value: 'Impact', label: 'Impact' },
  { value: 'Trebuchet MS', label: 'Trebuchet' },
  { value: 'Verdana', label: 'Verdana' },
  { value: 'Comic Sans MS', label: 'Comic Sans' },
];

export const WEIGHT_OPTIONS = [
  { value: 400, label: 'Regular' },
  { value: 700, label: 'Bold' },
  { value: 800, label: 'Extra Bold' },
  { value: 900, label: 'Black' },
];

export const PATTERN_STYLE_OPTIONS = [
  { value: 'simple', label: 'Simple Border' },
  { value: 'zigzag', label: 'Zigzag' },
  { value: 'diamond', label: 'Diamond' },
  { value: 'afghan-border', label: 'Afghan Border' },
  { value: 'tribal-stripe', label: 'Tribal Stripe' },
  { value: 'kilim', label: 'Kilim Motif' },
];

export const SHADOW_DIRECTION_OPTIONS = [
  { value: 'tl', label: '↖ Top-Left' },
  { value: 't', label: '↑ Top' },
  { value: 'tr', label: '↗ Top-Right' },
  { value: 'l', label: '← Left' },
  { value: 'r', label: '→ Right' },
  { value: 'bl', label: '↙ Bottom-Left' },
  { value: 'b', label: '↓ Bottom' },
  { value: 'br', label: '↘ Bottom-Right' },
];

export const EXPORT_SCALES = [1, 2, 3, 4];
