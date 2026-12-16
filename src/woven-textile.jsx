import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_PARAMS,
  EXPORT_SCALES,
  FONT_OPTIONS,
  PALETTE,
  PATTERN_STYLE_OPTIONS,
  SHADOW_DIRECTION_OPTIONS,
  SIZE_PRESETS,
  THEMES,
  WEIGHT_OPTIONS,
} from './textile/config';
import { computeLayout, ensureFont, renderTextile, safeThreadWidth } from './textile/render';
import { decodeParams, encodeParams } from './textile/urlState';

const THREAD_WIDTH_RANGE = [4, 16]; // the Thread Width slider's px range
// A render takes 40–150 ms, so it waits until the settings stop changing for
// this long; the controls update at once and the preview shows a spinner.
const RENDER_DELAY_MS = 150;

const inputClass =
  'w-full px-2 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm';
const labelClass = 'block text-sm font-medium text-gray-700 mb-1';
const buttonClass =
  'px-4 py-2 text-white font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 transition-colors';

// '#abc', 'abc', '#aabbcc' or 'aabbcc' → '#AABBCC'; anything else → null
function normalizeHex(text) {
  const match = text.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!match) return null;
  const digits = match[1].length === 3 ? match[1].replace(/./g, '$&$&') : match[1];
  return `#${digits.toUpperCase()}`;
}

function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = filename;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Slider({ label, value, min, max, step = 1, onChange, display, disabled = false }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={labelClass}>{label}</label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full disabled:opacity-50"
      />
      <span className="text-sm text-gray-500">{display ?? value}</span>
    </div>
  );
}

function ColorInput({ label, value, onChange }) {
  const id = useId();
  // Text being typed; null when the field shows the committed value
  const [draft, setDraft] = useState(null);

  const onText = (text) => {
    setDraft(text);
    const hex = normalizeHex(text);
    if (hex) onChange(hex);
  };

  return (
    <div>
      <label htmlFor={id} className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="color"
          list="brand-palette"
          value={value.toLowerCase()}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-8 w-10 shrink-0 cursor-pointer rounded border border-gray-300 bg-white p-0.5"
        />
        <input
          type="text"
          aria-label={`${label} hex`}
          value={draft ?? value}
          onChange={(e) => onText(e.target.value)}
          onBlur={() => setDraft(null)}
          spellCheck={false}
          maxLength={7}
          className="w-full min-w-0 font-mono text-sm px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>
    </div>
  );
}

const WovenTextile = () => {
  const canvasRef = useRef(null);
  const [params, setParams] = useState(() => ({
    ...DEFAULT_PARAMS,
    ...decodeParams(window.location.hash),
  }));
  const set = (patch) => setParams((prev) => ({ ...prev, ...patch }));

  // Bumped when a web font finishes loading, so text is measured and drawn in
  // the real face rather than the fallback.
  const [fontEpoch, setFontEpoch] = useState(0);
  const [fitPreview, setFitPreview] = useState(true);
  const [previewAtDisplay, setPreviewAtDisplay] = useState(false); // show at minDisplayWidth CSS px
  const [previewWidth, setPreviewWidth] = useState(0); // on-screen px
  const [linkCopied, setLinkCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    ensureFont(params.textFont, params.textWeight).then(() => {
      if (!cancelled) setFontEpoch((n) => n + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [params.textFont, params.textWeight]);

  // fontEpoch is a dependency on purpose: text metrics change when the font loads.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const layout = useMemo(() => computeLayout(params), [params, fontEpoch]);

  // The layout last drawn; the preview is stale (spinner) while it differs
  const [drawnLayout, setDrawnLayout] = useState(null);
  const hasDrawn = useRef(false);
  useEffect(() => {
    const id = setTimeout(
      () => {
        renderTextile(canvasRef.current, params, layout, 1);
        hasDrawn.current = true;
        setDrawnLayout(layout);
      },
      hasDrawn.current ? RENDER_DELAY_MS : 0,
    );
    return () => clearTimeout(id);
  }, [params, layout]);
  const rendering = drawnLayout !== layout;

  // Keep the URL in step with the design, debounced: Safari throws after
  // ~100 history calls in 10 seconds, which a slider drag can reach.
  useEffect(() => {
    const id = setTimeout(() => {
      const hash = encodeParams(params);
      if (hash !== window.location.hash) {
        window.history.replaceState(null, '', hash || window.location.pathname + window.location.search);
      }
    }, 300);
    return () => clearTimeout(id);
  }, [params]);

  // A link pasted into an open tab changes only the hash
  useEffect(() => {
    const onHashChange = () => setParams({ ...DEFAULT_PARAMS, ...decodeParams(window.location.hash) });
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const observer = new ResizeObserver(() => setPreviewWidth(canvas.clientWidth));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  const fileStem = `woven-textile-${slugify(params.text) || 'design'}`;
  const exportWidth = Math.round(layout.width * params.exportScale);
  const exportHeight = Math.round(layout.height * params.exportScale);
  const isAutoSize = params.sizePreset === 'auto';
  const previewZoom = previewWidth ? previewWidth / layout.width : 1;

  const exportPNG = () => {
    const canvas = document.createElement('canvas');
    renderTextile(canvas, params, layout, params.exportScale);
    canvas.toBlob((blob) => {
      if (!blob) {
        alert('This browser could not create an image that large. Try a smaller export scale.');
        return;
      }
      download(blob, `${fileStem}-${canvas.width}x${canvas.height}.png`);
    }, 'image/png');
  };

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(params, null, 2)], { type: 'application/json' });
    download(blob, `${fileStem}.json`);
  };

  const importJSON = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target.result);
        const known = Object.fromEntries(Object.entries(imported).filter(([key]) => key in DEFAULT_PARAMS));
        set(known);
      } catch {
        alert('Invalid JSON file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const copyLink = async () => {
    const url = window.location.origin + window.location.pathname + window.location.search + encodeParams(params);
    try {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      window.prompt('Copy this link:', url);
    }
  };

  // The thinnest display-safe thread for these params, within the slider's range
  const safeWidthFor = (next) => {
    const safe = safeThreadWidth(next);
    return safe === null ? next.threadWidth : Math.min(THREAD_WIDTH_RANGE[1], Math.max(THREAD_WIDTH_RANGE[0], safe));
  };

  // A size preset means a graphic for a known channel, so it turns anti-moiré on
  // with that channel's display width and starts from the finest display-safe
  // thread; the user can change all three afterwards.
  const onSizePreset = (value) => {
    const preset = SIZE_PRESETS.find((p) => p.value === value);
    if (value === 'auto') {
      set({ sizePreset: value });
      return;
    }
    const patch = preset?.width
      ? { sizePreset: value, targetWidth: preset.width, targetHeight: preset.height, antiMoire: true, minDisplayWidth: preset.displayWidth }
      : { sizePreset: value, antiMoire: true, minDisplayWidth: Math.round(params.targetWidth / 2) };
    set({ ...patch, threadWidth: safeWidthFor({ ...params, ...patch }) });
  };

  // Turning anti-moiré on raises threads that are thinner than display-safe
  const onAntiMoire = (on) => {
    const next = { ...params, antiMoire: on };
    set(on ? { antiMoire: on, threadWidth: Math.max(params.threadWidth, safeWidthFor(next)) } : { antiMoire: on });
  };

  // Custom width: the display width follows it while it is still the default half
  const onCustomWidth = (targetWidth) =>
    setParams((prev) => ({
      ...prev,
      targetWidth,
      ...(prev.minDisplayWidth === Math.round(prev.targetWidth / 2)
        ? { minDisplayWidth: Math.round(targetWidth / 2) }
        : {}),
    }));

  const textInfo = layout.text;

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <datalist id="brand-palette">
        {PALETTE.map((c) => (
          <option key={c.value} value={c.value.toLowerCase()} label={c.label} />
        ))}
      </datalist>

      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">Woven Textile Simulator</h1>

        <div className="bg-white rounded-lg shadow p-4 mb-4">
          {/* Canvas */}
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Canvas</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div className="col-span-2">
              <label htmlFor="size-preset" className={labelClass}>Size</label>
              <select
                id="size-preset"
                value={params.sizePreset}
                onChange={(e) => onSizePreset(e.target.value)}
                className={inputClass}
              >
                {SIZE_PRESETS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              {params.sizePreset === 'custom' && (
                <div className="flex items-center gap-2 mt-2">
                  <input
                    type="number"
                    aria-label="Width in pixels"
                    min={100}
                    max={8000}
                    value={params.targetWidth}
                    onChange={(e) => onCustomWidth(Math.max(1, Number(e.target.value) || 0))}
                    className={inputClass}
                  />
                  <span className="text-gray-500">×</span>
                  <input
                    type="number"
                    aria-label="Height in pixels"
                    min={100}
                    max={8000}
                    value={params.targetHeight}
                    onChange={(e) => set({ targetHeight: Math.max(1, Number(e.target.value) || 0) })}
                    className={inputClass}
                  />
                  <span className="text-sm text-gray-500">px</span>
                </div>
              )}
              {layout.overflows && (
                <p className="text-xs text-red-600 mt-1">
                  Too small for this padding and fringe: the weave runs past the edges.
                </p>
              )}
            </div>
            <Slider
              label="Padding"
              min={0}
              max={160}
              value={params.padding}
              onChange={(v) => set({ padding: v })}
              display={`${params.padding}px`}
            />
            <div>
              <label htmlFor="background" className={labelClass}>Background</label>
              <div className="flex items-center gap-2">
                <input
                  id="background"
                  type="color"
                  list="brand-palette"
                  value={params.backgroundColor.toLowerCase()}
                  onChange={(e) => set({ backgroundColor: e.target.value.toUpperCase() })}
                  disabled={params.transparentBackground}
                  className="h-8 w-10 shrink-0 cursor-pointer rounded border border-gray-300 bg-white p-0.5 disabled:opacity-40"
                />
                <label className="flex items-center cursor-pointer text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={params.transparentBackground}
                    onChange={(e) => set({ transparentBackground: e.target.checked })}
                    className="mr-2 h-4 w-4"
                  />
                  Transparent
                </label>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div className="col-span-2">
              <label className="flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={params.antiMoire}
                  onChange={(e) => onAntiMoire(e.target.checked)}
                  className="mr-2 h-4 w-4"
                />
                <span className="text-sm font-medium text-gray-700">Anti-moiré</span>
              </label>
              <p className="text-xs text-gray-500 mt-1">
                Shades every thread as a round yarn and checks the thread width against the display width,
                so the weave stays clean when the graphic is shown small (link previews, email, phones).
              </p>
            </div>
            <div className="col-span-2">
              <label htmlFor="min-display-width" className={labelClass}>Shown at least</label>
              <div className="flex items-center gap-2">
                <input
                  id="min-display-width"
                  type="number"
                  min={100}
                  max={8000}
                  value={params.minDisplayWidth}
                  onChange={(e) => set({ minDisplayWidth: Math.max(1, Number(e.target.value) || 0) })}
                  className={inputClass}
                />
                <span className="text-sm text-gray-500 whitespace-nowrap">px wide (CSS)</span>
              </div>
              {params.antiMoire && layout.displaySafe && (
                <p className="text-xs text-gray-500 mt-1">
                  One weave repeat is {layout.repeatAtDisplay.toFixed(1)} px at that width.
                </p>
              )}
              {params.antiMoire && !layout.displaySafe && layout.safeThreadWidth !== null && (
                <p className="text-xs text-red-600 mt-1">
                  Threads thinner than {layout.safeThreadWidth} px may show moiré at {params.minDisplayWidth} px
                  wide (one repeat is {layout.repeatAtDisplay.toFixed(1)} px).
                </p>
              )}
              {params.antiMoire && layout.safeThreadWidth === null && (
                <p className="text-xs text-red-600 mt-1">
                  Too many threads to stay clean at {params.minDisplayWidth} px: lower the width in threads
                  or raise the display width.
                </p>
              )}
            </div>
          </div>

          {/* Weave */}
          <div className="border-t pt-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Weave</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
              <Slider
                label="Width (threads)"
                min={16}
                max={160}
                value={layout.threadCountW}
                onChange={(v) => set({ threadCountW: v })}
                disabled={!isAutoSize}
                display={isAutoSize ? layout.threadCountW : `${layout.threadCountW} (from size)`}
              />
              <Slider
                label="Height (threads)"
                min={16}
                max={80}
                value={layout.threadCountH}
                onChange={(v) => set({ threadCountH: v })}
                disabled={!isAutoSize}
                display={isAutoSize ? layout.threadCountH : `${layout.threadCountH} (from size)`}
              />
              <Slider
                label="Thread Width"
                min={THREAD_WIDTH_RANGE[0]}
                max={THREAD_WIDTH_RANGE[1]}
                value={params.threadWidth}
                onChange={(v) => set({ threadWidth: v })}
                display={
                  params.antiMoire && layout.safeThreadWidth !== null
                    ? `${params.threadWidth}px (safe from ${layout.safeThreadWidth}px)`
                    : `${params.threadWidth}px`
                }
              />
              <Slider
                label="Pattern Rows"
                min={0}
                max={8}
                value={params.patternRows}
                onChange={(v) => set({ patternRows: v })}
              />
              <Slider
                label="Fringe Length"
                min={0}
                max={80}
                value={params.fringeLength}
                onChange={(v) => set({ fringeLength: v })}
                display={`${params.fringeLength}px`}
              />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <div className="flex items-end pb-2">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={params.showPattern}
                    onChange={(e) => set({ showPattern: e.target.checked })}
                    className="mr-2 h-4 w-4"
                  />
                  <span className="text-sm font-medium text-gray-700">Edge Pattern</span>
                </label>
              </div>
              <div>
                <label htmlFor="pattern-style" className={labelClass}>Pattern Style</label>
                <select
                  id="pattern-style"
                  value={params.patternStyle}
                  onChange={(e) => set({ patternStyle: e.target.value })}
                  className={inputClass}
                  disabled={!params.showPattern}
                >
                  {PATTERN_STYLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="fringe-position" className={labelClass}>Fringe Position</label>
                <select
                  id="fringe-position"
                  value={params.fringePosition}
                  onChange={(e) => set({ fringePosition: e.target.value })}
                  className={inputClass}
                >
                  <option value="vertical">Top / Bottom</option>
                  <option value="horizontal">Left / Right</option>
                </select>
              </div>
            </div>
          </div>

          {/* Text */}
          <div className="border-t pt-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Text</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
              <div className="col-span-2">
                <label htmlFor="woven-text" className={labelClass}>Woven Text</label>
                <textarea
                  id="woven-text"
                  value={params.text}
                  onChange={(e) => set({ text: e.target.value })}
                  className={inputClass}
                  placeholder="Enter text... (use Enter for new lines)"
                  rows={2}
                />
                <label className="flex items-center cursor-pointer mt-1">
                  <input
                    type="checkbox"
                    checked={params.showText}
                    onChange={(e) => set({ showText: e.target.checked })}
                    className="mr-2 h-4 w-4"
                  />
                  <span className="text-sm text-gray-700">Show Text</span>
                </label>
              </div>
              <Slider
                label="Text Size"
                min={20}
                max={100}
                value={Math.round(params.textScale * 100)}
                onChange={(v) => set({ textScale: v / 100 })}
                display={`${Math.round(params.textScale * 100)}% of height`}
              />
              <div>
                <label htmlFor="font" className={labelClass}>Font</label>
                <select
                  id="font"
                  value={params.textFont}
                  onChange={(e) => set({ textFont: e.target.value })}
                  className={inputClass}
                >
                  {FONT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="weight" className={labelClass}>Weight</label>
                <select
                  id="weight"
                  value={params.textWeight}
                  onChange={(e) => set({ textWeight: Number(e.target.value) })}
                  className={inputClass}
                >
                  {WEIGHT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>
            {textInfo && (
              <p className={`text-xs mb-4 ${textInfo.tooSmall ? 'text-red-600' : 'text-gray-500'}`}>
                Letters are {Math.round(textInfo.fontSize)} threads tall, limited by the {textInfo.boundBy}.
                {textInfo.tooSmall &&
                  ' Too small to read: shorten the text, split it over lines, or add threads (a larger size or thinner threads).'}
              </p>
            )}
          </div>

          {/* Colors */}
          <div className="border-t pt-4">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <h3 className="text-sm font-semibold text-gray-700 mr-2">Colors</h3>
              {THEMES.map((theme) => (
                <button
                  key={theme.value}
                  type="button"
                  onClick={() => set(theme.params)}
                  className="text-xs px-3 py-1 rounded-full border border-gray-300 text-gray-700 hover:bg-gray-100"
                >
                  {theme.label} theme
                </button>
              ))}
            </div>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Threads</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <ColorInput label="Warp 1 (vertical)" value={params.warpColor1} onChange={(v) => set({ warpColor1: v })} />
              <ColorInput label="Warp 2 (vertical)" value={params.warpColor2} onChange={(v) => set({ warpColor2: v })} />
              <ColorInput label="Weft 1 (horizontal)" value={params.weftColor1} onChange={(v) => set({ weftColor1: v })} />
              <ColorInput label="Weft 2 (horizontal)" value={params.weftColor2} onChange={(v) => set({ weftColor2: v })} />
            </div>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Pattern</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <ColorInput label="Pattern Primary" value={params.patternColor1} onChange={(v) => set({ patternColor1: v })} />
              <ColorInput label="Pattern Secondary" value={params.patternColor2} onChange={(v) => set({ patternColor2: v })} />
              <ColorInput label="Pattern Accent" value={params.patternAccent} onChange={(v) => set({ patternAccent: v })} />
            </div>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Text</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <ColorInput label="Text Color" value={params.textColor} onChange={(v) => set({ textColor: v })} />
              <ColorInput label="Text Shadow" value={params.textShadowColor} onChange={(v) => set({ textShadowColor: v })} />
              <div>
                <label htmlFor="shadow-direction" className="block text-xs font-medium text-gray-600 mb-1">
                  Shadow Direction
                </label>
                <select
                  id="shadow-direction"
                  value={params.textShadowDirection}
                  onChange={(e) => set({ textShadowDirection: e.target.value })}
                  className="w-full text-sm px-2 py-1.5 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  {SHADOW_DIRECTION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4 flex flex-col items-center gap-4">
          <div className="w-full flex flex-wrap items-center justify-between gap-2 text-sm text-gray-600">
            <span>
              {layout.width} × {layout.height} px
              {(fitPreview || previewAtDisplay) &&
                Math.abs(previewZoom - 1) > 0.001 &&
                ` · preview at ${Math.round(previewZoom * 100)}%`}
            </span>
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={previewAtDisplay}
                  onChange={(e) => setPreviewAtDisplay(e.target.checked)}
                  className="mr-2 h-4 w-4"
                />
                Preview at display size ({params.minDisplayWidth} px)
              </label>
              <label className={`flex items-center cursor-pointer ${previewAtDisplay ? 'opacity-50' : ''}`}>
                <input
                  type="checkbox"
                  checked={fitPreview}
                  disabled={previewAtDisplay}
                  onChange={(e) => setFitPreview(e.target.checked)}
                  className="mr-2 h-4 w-4"
                />
                Fit preview to window
              </label>
            </div>
          </div>
          <div
            className={`relative w-full flex ${previewAtDisplay || fitPreview ? 'justify-center' : 'overflow-auto'}`}
            aria-busy={rendering}
          >
            <canvas
              ref={canvasRef}
              className={`border border-gray-200 shrink-0 transition-opacity ${rendering ? 'opacity-60' : ''}`}
              style={{
                // At display size the browser downscales the canvas the way a feed
                // or mail client would, so any moiré shows here before export.
                ...(previewAtDisplay
                  ? { width: `${params.minDisplayWidth}px`, height: 'auto' }
                  : fitPreview
                    ? { maxWidth: '100%', maxHeight: '70vh', width: 'auto', height: 'auto' }
                    : {}),
                backgroundImage: 'repeating-conic-gradient(#e5e7eb 0% 25%, #ffffff 0% 50%)',
                backgroundSize: '16px 16px',
              }}
            />
            {rendering && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div
                  role="status"
                  className="h-10 w-10 rounded-full border-4 border-white/70 border-t-blue-600 animate-spin shadow"
                >
                  <span className="sr-only">Rendering…</span>
                </div>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2 justify-center items-center">
            <label htmlFor="export-scale" className="text-sm text-gray-700">Export scale</label>
            <select
              id="export-scale"
              value={params.exportScale}
              onChange={(e) => set({ exportScale: Number(e.target.value) })}
              className="px-2 py-2 border border-gray-300 rounded-md text-sm"
            >
              {EXPORT_SCALES.map((s) => (
                <option key={s} value={s}>{s}×</option>
              ))}
            </select>
            <button onClick={exportPNG} className={`${buttonClass} bg-blue-600 hover:bg-blue-700 focus:ring-blue-500`}>
              Export PNG ({exportWidth} × {exportHeight})
            </button>
            <button onClick={exportJSON} className={`${buttonClass} bg-green-600 hover:bg-green-700 focus:ring-green-500`}>
              Export JSON
            </button>
            <label className={`${buttonClass} bg-gray-600 hover:bg-gray-700 focus-within:ring-2 focus-within:ring-gray-500 cursor-pointer`}>
              Import JSON
              <input type="file" accept=".json" onChange={importJSON} className="sr-only" />
            </label>
            <button onClick={copyLink} className={`${buttonClass} bg-gray-800 hover:bg-gray-900 focus:ring-gray-700`}>
              {linkCopied ? 'Link copied' : 'Copy link'}
            </button>
          </div>
        </div>

        <p className="mt-4 text-sm text-gray-500">
          Text appears solid because both warp and weft use the same text color in text areas.
          Warp threads run vertically, weft threads run horizontally. Fringe extends from whichever thread direction you choose.
          The design is saved in the page address, so the link reproduces it.
        </p>
      </div>
    </div>
  );
};

export default WovenTextile;
