"""Dev-only moiré check for exported PNGs (not shipped; needs opencv-python, numpy).

usage: moire_check.py export.png [x0 y0 x1 y1 [repeat_frac]]
  x0 y0 x1 y1  box of plain ground (no letters, no border), as fractions of the image
  repeat_frac  weave repeat / image width = 2 × step × exportScale / export width

Downscales the way a site and a feed would (to WordPress 'large', then to the
LinkedIn desktop feed width and its 2× version), blurs away the regular weave and
reports what is left: the beating. Lower is cleaner; ≤ 3.0 reads as clean.
"""
import sys

import cv2
import numpy as np

img = cv2.imread(sys.argv[1])
box = [float(v) for v in sys.argv[2:6]] or [0.80, 0.17, 0.95, 0.30]
repeat_frac = float(sys.argv[6]) if len(sys.argv) > 6 else 16 / 2400  # weave repeat / image width
src = cv2.resize(img, (1024, round(img.shape[0] * 1024 / img.shape[1])), interpolation=cv2.INTER_LANCZOS4)  # WordPress 'large'
for w in (552, 1104):
    for name, it in (('bilinear', cv2.INTER_LINEAR), ('area', cv2.INTER_AREA)):
        d = cv2.resize(src, (w, round(src.shape[0] * w / src.shape[1])), interpolation=it)
        g = cv2.cvtColor(d, cv2.COLOR_BGR2GRAY).astype(np.float32)
        H, W = g.shape
        reg = g[int(H * box[1]):int(H * box[3]), int(W * box[0]):int(W * box[2])]
        sigma = max(repeat_frac * w, 1.0)  # blur away the regular weave; what's left is beating
        print(f'{w:5d}px {name:8s} beat-std {cv2.GaussianBlur(reg, (0, 0), sigma).std():.2f}')
