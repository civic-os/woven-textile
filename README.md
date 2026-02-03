# Woven Textile

An interactive web application for designing and visualizing woven textile patterns. Create beautiful warp and weft thread simulations with customizable colors, decorative patterns, text overlays, and fringe.

## Features

- **Thread Customization**: Adjust warp and weft thread counts and colors
- **Pattern Styles**: Choose from 6 decorative patterns (simple, zigzag, diamond, afghan-border, tribal-stripe, kilim)
- **Text Overlays**: Add multi-line text with customizable fonts, colors, and shadow effects
- **Fringe**: Add vertical or horizontal fringe with adjustable length and density
- **Export/Import**: Save designs as PNG images or JSON configuration files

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

## Deployment

The app automatically deploys to GitHub Pages when changes are pushed to the `main` branch via GitHub Actions.

To deploy manually:
```bash
npm run build
```
Then upload the `dist/` folder to your hosting provider.

## License

MIT
