# Camera Position Tracker

A React/TypeScript application for tracking and replaying precise camera positions using GPS and device orientation sensors.

## Features

- 📍 Drop pins to save camera positions with GPS coordinates and device orientation
- 📱 Real-time device orientation tracking (heading, pitch, roll)
- 🎯 AR-style guide mode with animated directional arrows to help reposition camera to saved locations
- 💾 Local storage for persistent saved locations
- 🖼️ Fullscreen mode for distraction-free camera view
- ✨ Smooth animations and transitions throughout the app
- 🎨 Visual cues with pulsing arrows showing exact direction to adjust camera

## Setup Instructions

### Prerequisites

- Node.js 18+ installed
- A smartphone with GPS and orientation sensors for best results

### Installation

1. **Create project directory:**
```bash
mkdir camera-position-tracker
cd camera-position-tracker
```

2. **Create the following files:**

```
camera-position-tracker/
├── package.json
├── vite.config.ts
├── tsconfig.json
├── tailwind.config.js
├── postcss.config.js
├── index.html
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── App.css
    └── index.css
```

3. **Install dependencies:**
```bash
npm install
```

### Development

**For desktop testing:**
```bash
npm run dev
```
Visit `http://localhost:5173`

**For mobile testing (REQUIRED for full functionality):**

1. Find your computer's local IP address:
   - Mac: `ifconfig | grep "inet " | grep -v 127.0.0.1`
   - Windows: `ipconfig`
   - Linux: `ip addr show`

2. Start the dev server:
```bash
npm run dev
```

3. On your Galaxy S24, connect to the same WiFi network and visit:
```
http://[YOUR-IP]:5173
```
For example: `http://192.168.1.100:5173`

4. Allow camera and location permissions when prompted

### Mobile Testing Tips

- **Camera permissions:** Mobile browsers will prompt for camera access on first use
- **Location permissions:** Enable "Precise Location" for best GPS accuracy
- **Orientation sensors:** Some Android devices require enabling "Motion & Orientation" in site settings
- **HTTPS Note:** For production, deploy with HTTPS. Camera/GPS work over HTTP on local network for development.

### Production Build

```bash
npm run build
```

The built files will be in the `dist/` directory. Deploy to any static hosting service (Vercel, Netlify, GitHub Pages, etc.)

**Important for Production:**
- Must be served over HTTPS for camera/GPS access
- Configure your hosting to serve as PWA if needed

### Deployment Options

**Vercel (Recommended):**
```bash
npm i -g vercel
vercel
```

**Netlify:**
```bash
npm run build
# Drag the dist/ folder to netlify.com/drop
```

**GitHub Pages:**
```bash
npm run build
# Push dist/ to gh-pages branch
```

## Usage

1. **Camera View:** Shows live camera feed with current orientation data
2. **Fullscreen Toggle:** Click the fullscreen button to enter/exit fullscreen mode for distraction-free viewing
3. **Drop Pin:** Saves current GPS location and device orientation
4. **List View:** See all saved locations with details
5. **Guide Mode:** Use visual cues to reposition camera to match a saved location

## Browser Compatibility

- Chrome/Edge 90+ (Recommended for mobile)
- Safari 14+ (iOS requires permission prompts)
- Firefox 88+

## Troubleshooting

**Camera not working:**
- Check browser permissions in site settings
- Ensure HTTPS in production (or localhost/LAN for dev)
- Try a different browser

**GPS not accurate:**
- Enable "High Accuracy" mode in device settings
- Test outdoors for better GPS signal
- Check that location services are enabled

**Orientation not updating:**
- On Android, enable "Motion & Orientation" in Chrome site settings
- On iOS, app will request permission automatically

## License

MIT