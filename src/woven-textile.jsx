import React, { useRef, useEffect, useState } from 'react';

const WovenTextile = () => {
  const canvasRef = useRef(null);
  const [params, setParams] = useState({
    threadCountW: 80,
    threadCountH: 32,
    threadWidth: 5,
    patternRows: 3,
    fringeLength: 20,
    showPattern: true,
    patternStyle: 'afghan-border', // 'simple', 'zigzag', 'diamond', 'afghan-border', 'tribal-stripe'
    patternColor1: '#C9C84E', // primary pattern color
    patternColor2: '#3A7859', // secondary pattern color
    patternAccent: '#6BC4EA', // accent/edge color
    text: 'Woven',
    showText: true,
    textScale: 0.65,
    textFont: 'Poppins',
    fringePosition: 'horizontal', // 'vertical' = top/bottom, 'horizontal' = left/right
    // Color assignments - warp is vertical, weft is horizontal
    warpColor1: '#3A7859', // green
    warpColor2: '#515151', // gray
    weftColor1: '#C9C84E', // yellow
    weftColor2: '#6BC4EA', // blue
    textColor: '#FFFFFF',  // text uses SAME color for both directions = solid text
    textShadowColor: '#2C2C2C', // drop shadow color
    textShadowDirection: 'br' // shadow direction: tl, t, tr, l, r, bl, b, br
  });

  const colorOptions = [
    { value: '#3A7859', label: 'Green' },
    { value: '#C9C84E', label: 'Yellow' },
    { value: '#515151', label: 'Gray' },
    { value: '#6BC4EA', label: 'Blue' },
    { value: '#FFFFFF', label: 'White' },
    { value: '#2C2C2C', label: 'Charcoal' },
    { value: '#8B4513', label: 'Brown' },
    { value: '#DC143C', label: 'Crimson' }
  ];

  const fontOptions = [
    { value: 'Arial', label: 'Arial' },
    { value: 'Poppins', label: 'Poppins' },
    { value: 'Roboto', label: 'Roboto' },
    { value: 'Georgia', label: 'Georgia (Serif)' },
    { value: 'Times New Roman', label: 'Times New Roman' },
    { value: 'Courier New', label: 'Courier (Mono)' },
    { value: 'Impact', label: 'Impact' },
    { value: 'Trebuchet MS', label: 'Trebuchet' },
    { value: 'Verdana', label: 'Verdana' },
    { value: 'Comic Sans MS', label: 'Comic Sans' }
  ];

  // Load Google Fonts
  React.useEffect(() => {
    const link = document.createElement('link');
    link.href = 'https://fonts.googleapis.com/css2?family=Poppins:wght@700&family=Roboto:wght@700&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);
    return () => {
      document.head.removeChild(link);
    };
  }, []);

  // PNG Export function
  const exportPNG = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const link = document.createElement('a');
    link.download = `woven-textile-${params.text || 'design'}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  // JSON Export function
  const exportJSON = () => {
    const json = JSON.stringify(params, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const link = document.createElement('a');
    link.download = `woven-textile-${params.text || 'design'}.json`;
    link.href = URL.createObjectURL(blob);
    link.click();
    URL.revokeObjectURL(link.href);
  };

  // JSON Import function
  const importJSON = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target.result);
        setParams(prev => ({ ...prev, ...imported }));
      } catch (err) {
        alert('Invalid JSON file');
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset input
  };

  const shadowDirectionOptions = [
    { value: 'tl', label: '↖ Top-Left' },
    { value: 't', label: '↑ Top' },
    { value: 'tr', label: '↗ Top-Right' },
    { value: 'l', label: '← Left' },
    { value: 'r', label: '→ Right' },
    { value: 'bl', label: '↙ Bottom-Left' },
    { value: 'b', label: '↓ Bottom' },
    { value: 'br', label: '↘ Bottom-Right' }
  ];

  const patternStyleOptions = [
    { value: 'simple', label: 'Simple Border' },
    { value: 'zigzag', label: 'Zigzag' },
    { value: 'diamond', label: 'Diamond' },
    { value: 'afghan-border', label: 'Afghan Border' },
    { value: 'tribal-stripe', label: 'Tribal Stripe' },
    { value: 'kilim', label: 'Kilim Motif' }
  ];

  const ColorSelect = ({ label, value, onChange }) => (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      <div className="flex items-center gap-2">
        <div 
          className="w-6 h-6 rounded border border-gray-300" 
          style={{ backgroundColor: value }}
        />
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 text-sm px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          {colorOptions.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>
    </div>
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    const { 
      threadCountW, threadCountH, threadWidth, patternRows, fringeLength, 
      showPattern, patternStyle, patternColor1, patternColor2, patternAccent,
      text, showText, textScale, textFont, fringePosition,
      warpColor1, warpColor2, weftColor1, weftColor2, textColor, textShadowColor, textShadowDirection
    } = params;
    
    const gap = 2;
    const step = threadWidth + gap;
    const weaveWidth = threadCountW * step;
    const weaveHeight = threadCountH * step;
    
    // Calculate canvas size based on fringe position
    const isVerticalFringe = fringePosition === 'vertical';
    if (isVerticalFringe) {
      canvas.width = weaveWidth + 60;
      canvas.height = weaveHeight + fringeLength * 2 + 40;
    } else {
      canvas.width = weaveWidth + fringeLength * 2 + 40;
      canvas.height = weaveHeight + 60;
    }
    
    const offsetX = isVerticalFringe ? 30 : fringeLength + 20;
    const offsetY = isVerticalFringe ? fringeLength + 20 : 30;

    // Background
    ctx.fillStyle = '#f5f0e6';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Adjust color brightness
    function adjustColor(hex, amount) {
      let r, g, b;
      if (hex.startsWith('#')) {
        const num = parseInt(hex.slice(1), 16);
        r = (num >> 16) & 0xFF;
        g = (num >> 8) & 0xFF;
        b = num & 0xFF;
      } else if (hex.startsWith('rgb')) {
        const match = hex.match(/(\d+),\s*(\d+),\s*(\d+)/);
        if (match) {
          r = parseInt(match[1]);
          g = parseInt(match[2]);
          b = parseInt(match[3]);
        } else {
          return hex;
        }
      } else {
        return hex;
      }
      r = Math.min(255, Math.max(0, r + amount));
      g = Math.min(255, Math.max(0, g + amount));
      b = Math.min(255, Math.max(0, b + amount));
      return `rgb(${r},${g},${b})`;
    }

    // Helper to draw a single thread segment with 3D effect
    const drawThread = (x, y, width, height, color, isVertical, isOver) => {
      const lightColor = adjustColor(color, 30);
      const darkColor = adjustColor(color, -40);
      const shadowColor = 'rgba(0,0,0,0.25)';
      
      // Shadow if thread is "over"
      if (isOver) {
        ctx.fillStyle = shadowColor;
        ctx.fillRect(x + 2, y + 2, width, height);
      }
      
      // Main thread body
      ctx.fillStyle = color;
      ctx.fillRect(x, y, width, height);
      
      // Highlight (top/left edge)
      ctx.fillStyle = lightColor;
      if (isVertical) {
        ctx.fillRect(x, y, 2, height);
      } else {
        ctx.fillRect(x, y, width, 2);
      }
      
      // Shadow (bottom/right edge)
      ctx.fillStyle = darkColor;
      if (isVertical) {
        ctx.fillRect(x + width - 2, y, 2, height);
      } else {
        ctx.fillRect(x, y + height - 2, width, 2);
      }
    };

    // Generate text as a bitmap pattern (supports multiple lines)
    // Returns { textBitmap, shadowBitmap } for separate color handling
    function generateTextBitmaps(text, width, height) {
      if (!text || !showText) return { textBitmap: null, shadowBitmap: null };
      
      // Split text into lines
      const lines = text.split('\n').filter(line => line.length > 0);
      if (lines.length === 0) return { textBitmap: null, shadowBitmap: null };
      
      // Calculate font size based on textScale parameter and number of lines
      const totalTextHeight = height * textScale;
      const lineHeight = totalTextHeight / lines.length;
      let fontSize = Math.floor(lineHeight * 0.85);
      
      // Create temp canvas to measure text
      const measureCanvas = document.createElement('canvas');
      const measureCtx = measureCanvas.getContext('2d');
      measureCtx.font = `bold ${fontSize}px "${textFont}", sans-serif`;
      
      // Check if any line is too wide, reduce font size if needed
      let maxWidth = 0;
      for (const line of lines) {
        maxWidth = Math.max(maxWidth, measureCtx.measureText(line).width);
      }
      
      while (maxWidth > width * 0.95 && fontSize > 8) {
        fontSize -= 1;
        measureCtx.font = `bold ${fontSize}px "${textFont}", sans-serif`;
        maxWidth = 0;
        for (const line of lines) {
          maxWidth = Math.max(maxWidth, measureCtx.measureText(line).width);
        }
      }
      
      // Calculate starting Y position to center all lines vertically
      const actualLineHeight = fontSize * 1.2;
      const totalHeight = actualLineHeight * lines.length;
      const startY = (height - totalHeight) / 2 + actualLineHeight / 2;
      
      // Calculate shadow offset based on direction
      const shadowOffsets = {
        'tl': [-1, -1], 't': [0, -1], 'tr': [1, -1],
        'l': [-1, 0],                  'r': [1, 0],
        'bl': [-1, 1],  'b': [0, 1],  'br': [1, 1]
      };
      const [shadowOffsetX, shadowOffsetY] = shadowOffsets[textShadowDirection] || [1, 1];
      
      // Create shadow bitmap (offset based on direction)
      const shadowCanvas = document.createElement('canvas');
      shadowCanvas.width = width;
      shadowCanvas.height = height;
      const shadowCtx = shadowCanvas.getContext('2d');
      shadowCtx.fillStyle = 'white';
      shadowCtx.fillRect(0, 0, width, height);
      shadowCtx.fillStyle = 'black';
      shadowCtx.textAlign = 'center';
      shadowCtx.textBaseline = 'middle';
      shadowCtx.font = `bold ${fontSize}px "${textFont}", sans-serif`;
      
      lines.forEach((line, index) => {
        const y = startY + index * actualLineHeight;
        shadowCtx.fillText(line, width / 2 + shadowOffsetX, y + shadowOffsetY);
      });
      
      // Create main text bitmap
      const textCanvas = document.createElement('canvas');
      textCanvas.width = width;
      textCanvas.height = height;
      const textCtx = textCanvas.getContext('2d');
      textCtx.fillStyle = 'white';
      textCtx.fillRect(0, 0, width, height);
      textCtx.fillStyle = 'black';
      textCtx.textAlign = 'center';
      textCtx.textBaseline = 'middle';
      textCtx.font = `bold ${fontSize}px "${textFont}", sans-serif`;
      
      lines.forEach((line, index) => {
        const y = startY + index * actualLineHeight;
        textCtx.fillText(line, width / 2, y);
      });
      
      // Convert to bitmaps
      const shadowData = shadowCtx.getImageData(0, 0, width, height);
      const textData = textCtx.getImageData(0, 0, width, height);
      
      const shadowBitmap = [];
      const textBitmap = [];
      
      for (let y = 0; y < height; y++) {
        const shadowRow = [];
        const textRow = [];
        for (let x = 0; x < width; x++) {
          const idx = (y * width + x) * 4;
          const shadowBrightness = (shadowData.data[idx] + shadowData.data[idx + 1] + shadowData.data[idx + 2]) / 3;
          const textBrightness = (textData.data[idx] + textData.data[idx + 1] + textData.data[idx + 2]) / 3;
          shadowRow.push(shadowBrightness < 128);
          textRow.push(textBrightness < 128);
        }
        shadowBitmap.push(shadowRow);
        textBitmap.push(textRow);
      }
      
      return { textBitmap, shadowBitmap };
    }

    const { textBitmap, shadowBitmap } = generateTextBitmaps(text, threadCountW, threadCountH);

    // Check if position is in text area (main text, not shadow)
    const isTextArea = (col, row) => {
      return textBitmap && textBitmap[row] && textBitmap[row][col];
    };

    // Check if position is in shadow area (shadow but NOT main text)
    const isShadowArea = (col, row) => {
      const inShadow = shadowBitmap && shadowBitmap[row] && shadowBitmap[row][col];
      const inText = textBitmap && textBitmap[row] && textBitmap[row][col];
      return inShadow && !inText;
    };

    // Determine warp (vertical) thread colors
    const getWarpColor = (col, row) => {
      // Text areas use the text color for BOTH directions (solid text)
      if (isTextArea(col, row)) {
        return textColor;
      }
      // Shadow areas use shadow color
      if (isShadowArea(col, row)) {
        return textShadowColor;
      }
      return col % 2 === 0 ? warpColor1 : warpColor2;
    };

    // Determine weft (horizontal) thread colors with pattern bands
    const getWeftColor = (row, col) => {
      // Text areas use the text color for BOTH directions (solid text)
      if (isTextArea(col, row)) {
        return textColor;
      }
      // Shadow areas use shadow color
      if (isShadowArea(col, row)) {
        return textShadowColor;
      }
      
      if (showPattern && (row < patternRows || row >= threadCountH - patternRows)) {
        // Pattern rows at top and bottom
        const isTopPattern = row < patternRows;
        const patternIndex = isTopPattern ? row : (threadCountH - 1 - row);
        
        // Get pattern color based on style
        return getPatternColor(col, patternIndex, threadCountW);
      } else {
        // Main body - alternating
        return row % 2 === 0 ? weftColor1 : weftColor2;
      }
    };

    // Pattern color function - different styles
    const getPatternColor = (col, patternIndex, width) => {
      switch (patternStyle) {
        case 'simple': {
          // Simple blocks
          const blockSize = 3;
          const block = Math.floor(col / blockSize);
          const inBlock = (block + patternIndex) % 2 === 0;
          if (patternIndex === 0) return patternAccent;
          return inBlock ? patternColor1 : patternColor2;
        }
        
        case 'zigzag': {
          // Zigzag/chevron pattern
          const zigWidth = 4;
          const pos = col % (zigWidth * 2);
          const rising = pos < zigWidth;
          const zigPos = rising ? pos : (zigWidth * 2 - pos - 1);
          const threshold = patternIndex % zigWidth;
          if (patternIndex === 0) return patternAccent;
          return zigPos <= threshold ? patternColor1 : patternColor2;
        }
        
        case 'diamond': {
          // Diamond/lozenge pattern
          const diamondSize = 6;
          const cx = col % diamondSize;
          const cy = patternIndex % diamondSize;
          const distFromCenter = Math.abs(cx - diamondSize/2) + Math.abs(cy - diamondSize/2);
          if (patternIndex === 0) return patternAccent;
          return distFromCenter < diamondSize/2 ? patternColor1 : patternColor2;
        }
        
        case 'afghan-border': {
          // Traditional Afghan-style border with multiple decorative rows
          if (patternIndex === 0) {
            // Outer edge - solid accent
            return patternAccent;
          } else if (patternIndex === 1) {
            // Second row - alternating small blocks
            return col % 2 === 0 ? patternColor1 : patternColor2;
          } else if (patternIndex === 2) {
            // Third row - solid secondary
            return patternColor2;
          } else {
            // Inner rows - triangular/stepped motif
            const stepWidth = 4;
            const pos = col % (stepWidth * 2);
            const mirror = pos >= stepWidth ? (stepWidth * 2 - 1 - pos) : pos;
            const rowInPattern = patternIndex - 3;
            if (mirror <= rowInPattern % stepWidth) {
              return patternColor1;
            }
            return patternColor2;
          }
        }
        
        case 'tribal-stripe': {
          // Bold tribal stripes with accent details
          const stripeWidth = 5;
          const stripePos = col % stripeWidth;
          if (patternIndex === 0) return patternAccent;
          if (patternIndex % 2 === 1) {
            // Odd rows: striped
            return stripePos < 2 ? patternColor1 : patternColor2;
          } else {
            // Even rows: inverse striped
            return stripePos >= 3 ? patternColor1 : patternColor2;
          }
        }
        
        case 'kilim': {
          // Kilim-inspired hooked/geometric motif
          const motifWidth = 8;
          const mx = col % motifWidth;
          const my = patternIndex % 4;
          
          if (patternIndex === 0) return patternAccent;
          
          // Create hook/geometric shape
          const inHook = (
            (my === 0 && mx >= 2 && mx <= 5) ||
            (my === 1 && (mx === 2 || mx === 5)) ||
            (my === 2 && (mx === 1 || mx === 2 || mx === 5 || mx === 6)) ||
            (my === 3 && (mx === 0 || mx === 1 || mx === 6 || mx === 7))
          );
          return inHook ? patternColor1 : patternColor2;
        }
        
        default:
          return patternColor1;
      }
    };

    // Draw the weave - we need to draw in correct order for overlaps
    // First pass: draw all "under" segments
    // Second pass: draw all "over" segments
    
    for (let pass = 0; pass < 2; pass++) {
      for (let row = 0; row < threadCountH; row++) {
        for (let col = 0; col < threadCountW; col++) {
          const x = offsetX + col * step;
          const y = offsetY + row * step;
          
          // Basic plain weave: alternate over/under
          // At intersection (row, col): if (row + col) % 2 === 0, warp is over
          const warpIsOver = (row + col) % 2 === 0;
          
          const warpColor = getWarpColor(col, row);
          const weftColor = getWeftColor(row, col);
          
          // Draw warp (vertical) segment at this intersection
          if ((pass === 0 && !warpIsOver) || (pass === 1 && warpIsOver)) {
            drawThread(
              x, y,
              threadWidth, threadWidth + gap,
              warpColor,
              true,
              warpIsOver
            );
          }
          
          // Draw weft (horizontal) segment at this intersection
          if ((pass === 0 && warpIsOver) || (pass === 1 && !warpIsOver)) {
            drawThread(
              x, y,
              threadWidth + gap, threadWidth,
              weftColor,
              false,
              !warpIsOver
            );
          }
        }
      }
    }

    // Draw fringe helper
    function drawFringe(ctx, startX, startY, dirX, dirY, length, color, seed) {
      // Seeded random for consistent fringe
      const random = (s) => {
        const x = Math.sin(s * 9999) * 10000;
        return x - Math.floor(x);
      };
      
      const threadLen = length * (0.6 + random(seed) * 0.4);
      const waviness = 3 + random(seed + 1) * 4;
      const waves = 2 + Math.floor(random(seed + 2) * 3);
      
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(2, threadWidth * 0.4);
      ctx.lineCap = 'round';
      
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      
      // Draw wavy line for fringe
      for (let t = 0; t <= 1; t += 0.05) {
        const dist = threadLen * t;
        const wave = Math.sin(t * Math.PI * waves + seed) * waviness * t;
        
        // Apply wave perpendicular to direction
        const px = startX + dirX * dist + (-dirY) * wave;
        const py = startY + dirY * dist + dirX * wave;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
      
      // Add slight fray at end
      const endX = startX + dirX * threadLen + (-dirY) * Math.sin(Math.PI * waves + seed) * waviness;
      const endY = startY + dirY * threadLen + dirX * Math.sin(Math.PI * waves + seed) * waviness;
      
      ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        const frayAngle = (random(seed + 10 + i) - 0.5) * Math.PI * 0.5;
        const frayLen = 5 + random(seed + 20 + i) * 8;
        ctx.beginPath();
        ctx.moveTo(endX, endY);
        ctx.lineTo(
          endX + (dirX * Math.cos(frayAngle) - dirY * Math.sin(frayAngle)) * frayLen,
          endY + (dirY * Math.cos(frayAngle) + dirX * Math.sin(frayAngle)) * frayLen
        );
        ctx.stroke();
      }
    }

    if (isVerticalFringe) {
      // Draw fringe at top (warp threads extending up)
      for (let col = 0; col < threadCountW; col++) {
        const x = offsetX + col * step + threadWidth / 2;
        const baseY = offsetY;
        const fringeColor = col % 2 === 0 ? warpColor1 : warpColor2;
        drawFringe(ctx, x, baseY, 0, -1, fringeLength, fringeColor, col);
      }

      // Draw fringe at bottom (warp threads extending down)
      for (let col = 0; col < threadCountW; col++) {
        const x = offsetX + col * step + threadWidth / 2;
        const baseY = offsetY + weaveHeight;
        const fringeColor = col % 2 === 0 ? warpColor1 : warpColor2;
        drawFringe(ctx, x, baseY, 0, 1, fringeLength, fringeColor, col + threadCountW);
      }
    } else {
      // Draw fringe at left (weft threads extending left)
      for (let row = 0; row < threadCountH; row++) {
        const baseX = offsetX;
        const y = offsetY + row * step + threadWidth / 2;
        const fringeColor = row % 2 === 0 ? weftColor1 : weftColor2;
        drawFringe(ctx, baseX, y, -1, 0, fringeLength, fringeColor, row);
      }

      // Draw fringe at right (weft threads extending right)
      for (let row = 0; row < threadCountH; row++) {
        const baseX = offsetX + weaveWidth;
        const y = offsetY + row * step + threadWidth / 2;
        const fringeColor = row % 2 === 0 ? weftColor1 : weftColor2;
        drawFringe(ctx, baseX, y, 1, 0, fringeLength, fringeColor, row + threadCountH);
      }
    }

  }, [params]);

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">Woven Textile Simulator</h1>
        
        <div className="bg-white rounded-lg shadow p-4 mb-4">
          {/* Dimensions and basic controls */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Width (threads)
              </label>
              <input
                type="range"
                min="16"
                max="160"
                value={params.threadCountW}
                onChange={(e) => setParams({...params, threadCountW: parseInt(e.target.value)})}
                className="w-full"
              />
              <span className="text-sm text-gray-500">{params.threadCountW}</span>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Height (threads)
              </label>
              <input
                type="range"
                min="16"
                max="80"
                value={params.threadCountH}
                onChange={(e) => setParams({...params, threadCountH: parseInt(e.target.value)})}
                className="w-full"
              />
              <span className="text-sm text-gray-500">{params.threadCountH}</span>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Thread Width
              </label>
              <input
                type="range"
                min="4"
                max="16"
                value={params.threadWidth}
                onChange={(e) => setParams({...params, threadWidth: parseInt(e.target.value)})}
                className="w-full"
              />
              <span className="text-sm text-gray-500">{params.threadWidth}px</span>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Pattern Rows
              </label>
              <input
                type="range"
                min="0"
                max="8"
                value={params.patternRows}
                onChange={(e) => setParams({...params, patternRows: parseInt(e.target.value)})}
                className="w-full"
              />
              <span className="text-sm text-gray-500">{params.patternRows}</span>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Fringe Length
              </label>
              <input
                type="range"
                min="0"
                max="80"
                value={params.fringeLength}
                onChange={(e) => setParams({...params, fringeLength: parseInt(e.target.value)})}
                className="w-full"
              />
              <span className="text-sm text-gray-500">{params.fringeLength}px</span>
            </div>
          </div>
          
          {/* Text and toggles */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Woven Text
              </label>
              <textarea
                value={params.text}
                onChange={(e) => setParams({...params, text: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                placeholder="Enter text... (use Enter for new lines)"
                rows={2}
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Text Scale
              </label>
              <input
                type="range"
                min="20"
                max="100"
                value={params.textScale * 100}
                onChange={(e) => setParams({...params, textScale: parseInt(e.target.value) / 100})}
                className="w-full"
              />
              <span className="text-sm text-gray-500">{Math.round(params.textScale * 100)}%</span>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Font
              </label>
              <select
                value={params.textFont}
                onChange={(e) => setParams({...params, textFont: e.target.value})}
                className="w-full px-2 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {fontOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            
            <div className="flex items-end pb-2">
              <label className="flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={params.showText}
                  onChange={(e) => setParams({...params, showText: e.target.checked})}
                  className="mr-2 h-4 w-4"
                />
                <span className="text-sm font-medium text-gray-700">Show Text</span>
              </label>
            </div>
            
            <div className="flex items-end pb-2">
              <label className="flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={params.showPattern}
                  onChange={(e) => setParams({...params, showPattern: e.target.checked})}
                  className="mr-2 h-4 w-4"
                />
                <span className="text-sm font-medium text-gray-700">Edge Pattern</span>
              </label>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Pattern Style
              </label>
              <select
                value={params.patternStyle}
                onChange={(e) => setParams({...params, patternStyle: e.target.value})}
                className="w-full px-2 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={!params.showPattern}
              >
                {patternStyleOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Fringe Position
              </label>
              <select
                value={params.fringePosition}
                onChange={(e) => setParams({...params, fringePosition: e.target.value})}
                className="w-full px-2 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="vertical">Top / Bottom</option>
                <option value="horizontal">Left / Right</option>
              </select>
            </div>
          </div>
          
          {/* Color controls */}
          <div className="border-t pt-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Thread Colors</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <ColorSelect 
                label="Warp 1 (vertical)" 
                value={params.warpColor1} 
                onChange={(v) => setParams({...params, warpColor1: v})}
              />
              <ColorSelect 
                label="Warp 2 (vertical)" 
                value={params.warpColor2} 
                onChange={(v) => setParams({...params, warpColor2: v})}
              />
              <ColorSelect 
                label="Weft 1 (horizontal)" 
                value={params.weftColor1} 
                onChange={(v) => setParams({...params, weftColor1: v})}
              />
              <ColorSelect 
                label="Weft 2 (horizontal)" 
                value={params.weftColor2} 
                onChange={(v) => setParams({...params, weftColor2: v})}
              />
            </div>
            
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Pattern Colors</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
              <ColorSelect 
                label="Pattern Primary" 
                value={params.patternColor1} 
                onChange={(v) => setParams({...params, patternColor1: v})}
              />
              <ColorSelect 
                label="Pattern Secondary" 
                value={params.patternColor2} 
                onChange={(v) => setParams({...params, patternColor2: v})}
              />
              <ColorSelect 
                label="Pattern Accent" 
                value={params.patternAccent} 
                onChange={(v) => setParams({...params, patternAccent: v})}
              />
            </div>
            
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Text Colors</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <ColorSelect 
                label="Text Color" 
                value={params.textColor} 
                onChange={(v) => setParams({...params, textColor: v})}
              />
              <ColorSelect 
                label="Text Shadow" 
                value={params.textShadowColor} 
                onChange={(v) => setParams({...params, textShadowColor: v})}
              />
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Shadow Direction</label>
                <select
                  value={params.textShadowDirection}
                  onChange={(e) => setParams({...params, textShadowDirection: e.target.value})}
                  className="w-full text-sm px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  {shadowDirectionOptions.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4 flex flex-col items-center gap-4 overflow-auto">
          <canvas 
            ref={canvasRef} 
            className="border border-gray-200"
          />
          <div className="flex flex-wrap gap-2 justify-center">
            <button
              onClick={exportPNG}
              className="px-4 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
            >
              Export PNG
            </button>
            <button
              onClick={exportJSON}
              className="px-4 py-2 bg-green-600 text-white font-medium rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-colors"
            >
              Export JSON
            </button>
            <label className="px-4 py-2 bg-gray-600 text-white font-medium rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors cursor-pointer">
              Import JSON
              <input
                type="file"
                accept=".json"
                onChange={importJSON}
                className="hidden"
              />
            </label>
          </div>
        </div>
        
        <p className="mt-4 text-sm text-gray-500">
          Text appears solid because both warp and weft use the same text color in text areas.
          Warp threads run vertically, weft threads run horizontally. Fringe extends from whichever thread direction you choose.
        </p>
      </div>
    </div>
  );
};

export default WovenTextile;