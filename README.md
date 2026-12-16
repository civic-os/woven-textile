# Woven Textile

An interactive web application for designing and visualizing woven textile patterns. Create beautiful warp and weft thread simulations with customizable colors, decorative patterns, text overlays, and fringe.

## Features

- **Thread Customization**: Adjust warp and weft thread counts and colors
- **Pattern Styles**: Choose from 6 decorative patterns (simple, zigzag, diamond, afghan-border, tribal-stripe, kilim)
- **Text Overlays**: Add multi-line text with customizable fonts, colors, and shadow effects
- **Fringe**: Add vertical or horizontal fringe with adjustable length and density
- **Size presets**: Open Graph, social posts, LinkedIn and X headers, slides, email, or a custom size, exported at 1×–4×
- **Anti-moiré**: Starts the threads at the finest width that stays clean at the width the graphic is shown at (warning if you go thinner) and shades every thread, lettering included, as a round yarn, so link previews, email and phone views show no interference bands. Choosing a size preset turns it on; "Preview at display size" shows the downscaled result before export
- **Export/Import**: Save designs as PNG images or JSON configuration files; every setting is also in the page URL, so a link reproduces the design

## Live Demo

[View the live app](https://civic-os.github.io/woven-textile/)

## Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint
```

## Checking for moiré

`scripts/moire_check.py` scores an exported PNG for interference bands after the downscaling a site and a feed apply (dev-only; needs `opencv-python` and `numpy`):

```bash
python3 scripts/moire_check.py export.png 0.80 0.17 0.95 0.30 0.0167
```

The four fractions are a box of plain ground (no letters or border); the last number is the weave repeat over the image width (2 × step × export scale / export width). Every row at or below 3.0 reads as clean.

## Deployment

The app automatically deploys to GitHub Pages when changes are pushed to the `main` branch via GitHub Actions.

To deploy manually:
```bash
npm run build
```
Then upload the `dist/` folder to your hosting provider.

## License

MIT
