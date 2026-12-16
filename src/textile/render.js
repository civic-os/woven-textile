// Layout and drawing for the woven textile. Pure functions of the params, except
// ensureFont (loads web fonts) and renderTextile (draws into the canvas it is given).

import { FONT_OPTIONS, SIZE_PRESETS } from './config';

const GAP = 2; // px between adjacent threads
const MIN_THREADS = 8;
const LINE_HEIGHT = 1.2; // text line height, in multiples of the font size
const MIN_LEGIBLE_FONT = 8; // text font size in threads below which letters stop reading
// Anti-moiré: one weave repeat (two threads) spans at least this many display px
// at the narrowest display width, so downscaling cannot alias it into beats.
// 6.5 is measured, not derived: with round-yarn shading the Open Graph card
// stays at or under a moiré score of ~3.0 at every display width from 500 to
// 1200 px down to 6 px threads (scripts/moire_check.py).
const MIN_REPEAT_DISPLAY_PX = 6.5;
const FRINGE_REFERENCE_WIDTH = 5; // thread width the fringe's wave and fray are drawn for

const SHADOW_OFFSETS = {
  tl: [-1, -1], t: [0, -1], tr: [1, -1],
  l: [-1, 0], r: [1, 0],
  bl: [-1, 1], b: [0, 1], br: [1, 1],
};

// ---------------------------------------------------------------------------
// Fonts

let fontStylesheet = null;

function loadFontStylesheet() {
  if (!fontStylesheet) {
    const families = FONT_OPTIONS.filter((f) => f.web)
      .map((f) => `family=${f.value.replace(/ /g, '+')}:wght@${f.web.join(';')}`)
      .join('&');
    fontStylesheet = new Promise((resolve) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
      link.onload = resolve;
      link.onerror = resolve; // fall back to system fonts rather than hang
      document.head.appendChild(link);
    });
  }
  return fontStylesheet;
}

// Resolves once the face is usable by canvas text. Canvas does not wait for web
// fonts, so the caller must redraw when this resolves.
export async function ensureFont(family, weight) {
  if (!FONT_OPTIONS.some((f) => f.value === family && f.web)) return;
  await loadFontStylesheet();
  try {
    await document.fonts.load(fontSpec(family, weight, 32));
  } catch {
    // An unloadable font falls back to sans-serif; nothing to recover.
  }
}

function fontSpec(family, weight, size) {
  return `${weight} ${size}px "${family}", sans-serif`;
}

// ---------------------------------------------------------------------------
// Layout

function margins({ fringeLength, fringePosition, padding }) {
  const vertical = fringePosition === 'vertical';
  const fringeX = vertical ? 0 : fringeLength;
  const fringeY = vertical ? fringeLength : 0;
  return { fringeX, fringeY, marginX: 2 * (fringeX + padding), marginY: 2 * (fringeY + padding) };
}

function presetSize({ sizePreset, targetWidth, targetHeight }) {
  const preset = SIZE_PRESETS.find((p) => p.value === sizePreset);
  return { width: preset?.width ?? targetWidth, height: preset?.height ?? targetHeight };
}

// The thinnest thread that keeps one weave repeat at least MIN_REPEAT_DISPLAY_PX
// wide when the graphic is shown minDisplayWidth CSS px wide. null when no thread
// width can: fit-to-threads with too many threads for that display width.
export function safeThreadWidth(params) {
  const { sizePreset, minDisplayWidth, threadCountW } = params;
  const { marginX } = margins(params);
  const minStep = MIN_REPEAT_DISPLAY_PX / 2 / Math.max(1, minDisplayWidth); // per layout px of width
  const ceil = (v) => Math.ceil(v - 1e-9); // an exact step must not round up on float error
  if (sizePreset === 'auto') {
    // The width grows with the step: step ≥ minStep × (countW × step + marginX)
    const room = 1 - minStep * threadCountW;
    return room > 0 ? Math.max(1, ceil((minStep * marginX) / room) - GAP) : null;
  }
  return Math.max(1, ceil(minStep * presetSize(params).width) - GAP);
}

// Everything about size and placement, computed once and shared by the preview,
// the export and the controls.
export function computeLayout(params) {
  const { sizePreset, antiMoire, minDisplayWidth, threadWidth } = params;
  const { fringeX, fringeY, marginX, marginY } = margins(params);

  let threadCountW;
  let threadCountH;
  let width;
  let height;

  if (sizePreset === 'auto') {
    threadCountW = params.threadCountW;
    threadCountH = params.threadCountH;
    width = threadCountW * (threadWidth + GAP) + marginX;
    height = threadCountH * (threadWidth + GAP) + marginY;
  } else {
    ({ width, height } = presetSize(params));
    threadCountW = Math.max(MIN_THREADS, Math.floor((width - marginX) / (threadWidth + GAP)));
    threadCountH = Math.max(MIN_THREADS, Math.floor((height - marginY) / (threadWidth + GAP)));
  }

  // Anti-moiré reports whether the threads are display-safe; it never changes
  // them, so the thread width shown is the one drawn.
  const safe = antiMoire ? safeThreadWidth(params) : null;
  const displaySafe = !antiMoire || (safe !== null && threadWidth >= safe);

  const step = threadWidth + GAP;

  const weaveWidth = threadCountW * step;
  const weaveHeight = threadCountH * step;
  const overflows = weaveWidth + 2 * fringeX > width || weaveHeight + 2 * fringeY > height;

  return {
    width,
    height,
    threadWidth,
    safeThreadWidth: safe, // anti-moiré only: the thinnest display-safe thread, or null if none
    displaySafe,
    repeatAtDisplay: antiMoire ? (2 * step * minDisplayWidth) / width : null, // CSS px
    step,
    threadCountW,
    threadCountH,
    weaveWidth,
    weaveHeight,
    offsetX: Math.round((width - weaveWidth) / 2),
    offsetY: Math.round((height - weaveHeight) / 2),
    overflows,
    text: computeTextLayout(params, threadCountW, threadCountH),
  };
}

// Sizes the text in threads. textScale sets the size as a share of the height
// (the original rule, so saved designs reproduce); the width is a hard cap, so
// long text shrinks to fit instead of running off the cloth.
function computeTextLayout(params, countW, countH) {
  const { text, showText, textScale, textFont, textWeight } = params;
  if (!showText || !text) return null;
  const lines = text.split('\n').filter((line) => line.length > 0);
  if (lines.length === 0) return null;

  const REF = 100;
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.font = fontSpec(textFont, textWeight, REF);
  const widest = Math.max(...lines.map((line) => ctx.measureText(line).width));

  const byHeight = Math.floor(((countH * textScale) / lines.length) * 0.85);
  const byWidth = widest > 0 ? Math.floor(((countW * 0.95) / widest) * REF) : Infinity;
  const fontSize = Math.max(1, Math.min(byHeight, byWidth));

  return {
    lines,
    fontSize,
    font: fontSpec(textFont, textWeight, fontSize),
    lineHeight: fontSize * LINE_HEIGHT,
    boundBy: byWidth < byHeight ? 'width' : 'height',
    tooSmall: fontSize < MIN_LEGIBLE_FONT,
  };
}

// ---------------------------------------------------------------------------
// Drawing

function adjustColor(hex, amount) {
  const num = parseInt(hex.slice(1), 16);
  if (!hex.startsWith('#') || Number.isNaN(num)) return hex;
  const clamp = (v) => Math.min(255, Math.max(0, v + amount));
  return `rgb(${clamp((num >> 16) & 0xff)},${clamp((num >> 8) & 0xff)},${clamp(num & 0xff)})`;
}

// Rasterizes the text at one pixel per thread and returns a lookup of which
// cells are text and which are shadow.
function textMask(textLayout, countW, countH, shadowDirection) {
  if (!textLayout) return () => null;
  const { lines, font, lineHeight } = textLayout;
  const [dx, dy] = SHADOW_OFFSETS[shadowDirection] || [1, 1];
  const startY = (countH - lineHeight * lines.length) / 2 + lineHeight / 2;

  const rasterize = (ox, oy) => {
    const canvas = document.createElement('canvas');
    canvas.width = countW;
    canvas.height = countH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, countW, countH);
    ctx.fillStyle = 'black';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font;
    lines.forEach((line, i) => ctx.fillText(line, countW / 2 + ox, startY + i * lineHeight + oy));
    const { data } = ctx.getImageData(0, 0, countW, countH);
    const mask = new Uint8Array(countW * countH);
    for (let i = 0; i < mask.length; i++) {
      mask[i] = (data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2]) / 3 < 128 ? 1 : 0;
    }
    return mask;
  };

  const text = rasterize(0, 0);
  const shadow = rasterize(dx, dy);
  return (col, row) => {
    const i = row * countW + col;
    if (text[i]) return 'text';
    if (shadow[i]) return 'shadow';
    return null;
  };
}

function patternColor(style, col, patternIndex, c1, c2, accent) {
  switch (style) {
    case 'simple': {
      if (patternIndex === 0) return accent;
      const block = Math.floor(col / 3);
      return (block + patternIndex) % 2 === 0 ? c1 : c2;
    }
    case 'zigzag': {
      if (patternIndex === 0) return accent;
      const zigWidth = 4;
      const pos = col % (zigWidth * 2);
      const zigPos = pos < zigWidth ? pos : zigWidth * 2 - pos - 1;
      return zigPos <= patternIndex % zigWidth ? c1 : c2;
    }
    case 'diamond': {
      if (patternIndex === 0) return accent;
      const size = 6;
      const dist = Math.abs((col % size) - size / 2) + Math.abs((patternIndex % size) - size / 2);
      return dist < size / 2 ? c1 : c2;
    }
    case 'afghan-border': {
      if (patternIndex === 0) return accent;
      if (patternIndex === 1) return col % 2 === 0 ? c1 : c2;
      if (patternIndex === 2) return c2;
      const stepWidth = 4;
      const pos = col % (stepWidth * 2);
      const mirror = pos >= stepWidth ? stepWidth * 2 - 1 - pos : pos;
      return mirror <= (patternIndex - 3) % stepWidth ? c1 : c2;
    }
    case 'tribal-stripe': {
      if (patternIndex === 0) return accent;
      const stripePos = col % 5;
      if (patternIndex % 2 === 1) return stripePos < 2 ? c1 : c2;
      return stripePos >= 3 ? c1 : c2;
    }
    case 'kilim': {
      if (patternIndex === 0) return accent;
      const mx = col % 8;
      const my = patternIndex % 4;
      const inHook =
        (my === 0 && mx >= 2 && mx <= 5) ||
        (my === 1 && (mx === 2 || mx === 5)) ||
        (my === 2 && (mx === 1 || mx === 2 || mx === 5 || mx === 6)) ||
        (my === 3 && (mx === 0 || mx === 1 || mx === 6 || mx === 7));
      return inHook ? c1 : c2;
    }
    default:
      return c1;
  }
}

function hexToRgb(hex) {
  const num = parseInt(hex.slice(1), 16);
  return [(num >> 16) & 0xff, (num >> 8) & 0xff, num & 0xff];
}

const rgb = ([r, g, b], f = 1) => {
  const c = (v) => Math.min(255, Math.max(0, Math.round(v * f)));
  return `rgb(${c(r)},${c(g)},${c(b)})`;
};

// The average of the given colors, scaled by f.
function midTone(colors, f = 1) {
  const rgbs = colors.map(hexToRgb);
  const avg = (i) => rgbs.reduce((sum, c) => sum + c[i], 0) / rgbs.length;
  return rgb([avg(0), avg(1), avg(2)], f);
}

// Original edge shading: fixed 2 px bands. Used for everything in designs
// without anti-moiré, so those render exactly as before.
const CRISP_SHADING = { band: 2, highlight: 30, shade: -40, shadowOffset: 2, shadowAlpha: 0.25 };

// Anti-moiré: each thread, letters included, is shaded as a round yarn, lit from the top
// left (Lambert: brightness ∝ the surface normal · the light). Brightness is near
// flat over the crown and rolls off steeply toward the edges, into the darker
// gaps between yarns. It is drawn as a gradient in layout px, so a larger export
// scale renders a finer curve instead of enlarging fixed bands, and it has no
// hard steps left to alias when the graphic is shown small.
const ROUND_YARN = {
  light: [-0.37, 0.93], // across the yarn, toward the viewer: from the top or left
  ambient: 0.55, // brightness at the edge facing away from the light; also the gaps
  diffuse: 0.5,
  stops: 13,
  shadowAlpha: 0.12,
};

function roundShading(threadWidth) {
  return { round: true, shadowOffset: Math.max(1, Math.round(threadWidth * 0.25)), shadowAlpha: ROUND_YARN.shadowAlpha };
}

// Brightness factor at u ∈ [-1, 1] across the yarn (-1 is the top or left edge).
function yarnBrightness(u) {
  const [lx, lz] = ROUND_YARN.light;
  const nz = Math.sqrt(Math.max(0, 1 - u * u));
  return ROUND_YARN.ambient + ROUND_YARN.diffuse * Math.max(0, u * lx + nz * lz);
}

// One gradient per color, direction and size, drawn at the origin and
// translated into place, so a render builds a handful rather than one per segment.
function yarnGradient(ctx, cache, color, isVertical, width, height) {
  const key = `${color}|${isVertical}|${width}|${height}`;
  let gradient = cache.get(key);
  if (!gradient) {
    const base = hexToRgb(color);
    gradient = isVertical ? ctx.createLinearGradient(0, 0, width, 0) : ctx.createLinearGradient(0, 0, 0, height);
    for (let i = 0; i < ROUND_YARN.stops; i++) {
      const t = i / (ROUND_YARN.stops - 1);
      gradient.addColorStop(t, rgb(base, yarnBrightness(2 * t - 1)));
    }
    cache.set(key, gradient);
  }
  return gradient;
}

function drawThread(ctx, x, y, width, height, color, isVertical, isOver, shading, gradients) {
  if (isOver) {
    ctx.fillStyle = `rgba(0,0,0,${shading.shadowAlpha})`;
    ctx.fillRect(x + shading.shadowOffset, y + shading.shadowOffset, width, height);
  }

  if (shading.round) {
    ctx.fillStyle = yarnGradient(ctx, gradients, color, isVertical, width, height);
    ctx.translate(x, y);
    ctx.fillRect(0, 0, width, height);
    ctx.translate(-x, -y);
    return;
  }

  const { band, highlight, shade } = shading;
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);

  // Highlight on the top/left edge, shade on the bottom/right edge
  ctx.fillStyle = adjustColor(color, highlight);
  if (isVertical) ctx.fillRect(x, y, band, height);
  else ctx.fillRect(x, y, width, band);
  ctx.fillStyle = adjustColor(color, shade);
  if (isVertical) ctx.fillRect(x + width - band, y, band, height);
  else ctx.fillRect(x, y + height - band, width, band);
}

function drawFringe(ctx, startX, startY, dirX, dirY, length, color, seed, threadWidth) {
  // Seeded so the fringe is identical on every render
  const random = (s) => {
    const x = Math.sin(s * 9999) * 10000;
    return x - Math.floor(x);
  };

  // Strand, wave and fray are sized for a 5 px thread and scale with the thread
  const k = threadWidth / FRINGE_REFERENCE_WIDTH;
  const threadLen = length * (0.6 + random(seed) * 0.4);
  const waviness = (3 + random(seed + 1) * 4) * k;
  const waves = 2 + Math.floor(random(seed + 2) * 3);

  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, threadWidth * 0.5);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  for (let t = 0; t <= 1; t += 0.05) {
    const dist = threadLen * t;
    const wave = Math.sin(t * Math.PI * waves + seed) * waviness * t;
    ctx.lineTo(startX + dirX * dist - dirY * wave, startY + dirY * dist + dirX * wave);
  }
  ctx.stroke();

  // Slight fray at the end
  const endWave = Math.sin(Math.PI * waves + seed) * waviness;
  const endX = startX + dirX * threadLen - dirY * endWave;
  const endY = startY + dirY * threadLen + dirX * endWave;
  ctx.lineWidth = Math.max(1, threadWidth * 0.2);
  for (let i = 0; i < 3; i++) {
    const angle = (random(seed + 10 + i) - 0.5) * Math.PI * 0.5;
    const frayLen = (5 + random(seed + 20 + i) * 8) * k;
    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.lineTo(
      endX + (dirX * Math.cos(angle) - dirY * Math.sin(angle)) * frayLen,
      endY + (dirY * Math.cos(angle) + dirX * Math.sin(angle)) * frayLen,
    );
    ctx.stroke();
  }
}

// Draws the textile into canvas, resizing it to layout size × scale. Every
// coordinate is in layout px; scale only multiplies the backing store, so an
// integer scale keeps thread edges sharp.
export function renderTextile(canvas, params, layout, scale = 1) {
  const {
    antiMoire, patternRows, fringeLength, fringePosition, showPattern, patternStyle,
    patternColor1, patternColor2, patternAccent,
    warpColor1, warpColor2, weftColor1, weftColor2,
    textColor, textShadowColor, textShadowDirection,
    backgroundColor, transparentBackground,
  } = params;
  const { width, height, threadWidth, step, threadCountW, threadCountH, weaveWidth, weaveHeight, offsetX, offsetY } = layout;

  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  if (transparentBackground) {
    ctx.clearRect(0, 0, width, height);
  } else {
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, width, height);
  }

  const cellKind = textMask(layout.text, threadCountW, threadCountH, textShadowDirection);

  const warpColor = (col, row) => {
    const kind = cellKind(col, row);
    if (kind === 'text') return textColor;
    if (kind === 'shadow') return textShadowColor;
    return col % 2 === 0 ? warpColor1 : warpColor2;
  };

  const weftColor = (row, col) => {
    const kind = cellKind(col, row);
    if (kind === 'text') return textColor;
    if (kind === 'shadow') return textShadowColor;
    if (showPattern && (row < patternRows || row >= threadCountH - patternRows)) {
      const patternIndex = row < patternRows ? row : threadCountH - 1 - row;
      return patternColor(patternStyle, col, patternIndex, patternColor1, patternColor2, patternAccent);
    }
    return row % 2 === 0 ? weftColor1 : weftColor2;
  };

  // Anti-moiré shades every yarn round, letters included, so the lettering is
  // woven into the cloth like the ground.
  const shading = antiMoire ? roundShading(threadWidth) : CRISP_SHADING;
  const gradients = new Map();

  // Anti-moiré: the gaps between yarns show the yarns' color at their edge
  // brightness instead of the background, so they read as shadowed gaps
  // without a hard dark (or light) grid. The ground uses the mid-tone of its
  // thread colors; letters and their shadow use their own color.
  if (antiMoire) {
    const gaps = {
      ground: midTone([warpColor1, warpColor2, weftColor1, weftColor2], ROUND_YARN.ambient),
      text: midTone([textColor], ROUND_YARN.ambient),
      shadow: midTone([textShadowColor], ROUND_YARN.ambient),
    };
    for (let row = 0; row < threadCountH; row++) {
      for (let col = 0; col < threadCountW; col++) {
        ctx.fillStyle = gaps[cellKind(col, row) ?? 'ground'];
        ctx.fillRect(offsetX + col * step, offsetY + row * step, step, step);
      }
    }
  }

  // Plain weave. Pass 0 draws every segment that lies under, pass 1 every
  // segment that lies over, so overlaps stack correctly.
  for (let pass = 0; pass < 2; pass++) {
    for (let row = 0; row < threadCountH; row++) {
      for (let col = 0; col < threadCountW; col++) {
        const x = offsetX + col * step;
        const y = offsetY + row * step;
        const warpIsOver = (row + col) % 2 === 0;
        if ((pass === 0) !== warpIsOver) {
          drawThread(ctx, x, y, threadWidth, threadWidth + GAP, warpColor(col, row), true, warpIsOver, shading, gradients);
        }
        if ((pass === 0) === warpIsOver) {
          drawThread(ctx, x, y, threadWidth + GAP, threadWidth, weftColor(row, col), false, !warpIsOver, shading, gradients);
        }
      }
    }
  }

  if (fringeLength <= 0) return;
  if (fringePosition === 'vertical') {
    for (let col = 0; col < threadCountW; col++) {
      const x = offsetX + col * step + threadWidth / 2;
      const color = col % 2 === 0 ? warpColor1 : warpColor2;
      drawFringe(ctx, x, offsetY, 0, -1, fringeLength, color, col, threadWidth);
      drawFringe(ctx, x, offsetY + weaveHeight, 0, 1, fringeLength, color, col + threadCountW, threadWidth);
    }
  } else {
    for (let row = 0; row < threadCountH; row++) {
      const y = offsetY + row * step + threadWidth / 2;
      const color = row % 2 === 0 ? weftColor1 : weftColor2;
      drawFringe(ctx, offsetX, y, -1, 0, fringeLength, color, row, threadWidth);
      drawFringe(ctx, offsetX + weaveWidth, y, 1, 0, fringeLength, color, row + threadCountH, threadWidth);
    }
  }
}
