# PianoCoach - Windows Setup Guide

This guide will help you build and run PianoCoach on Windows.

## Prerequisites

1. **Node.js** (v18 or higher)
   - Download from: https://nodejs.org/
   - Verify installation: `node --version`

2. **Git** (optional, for cloning)
   - Download from: https://git-scm.com/download/win

3. **MIDI Keyboard** (for full functionality)
   - Any USB MIDI keyboard should work
   - Windows will automatically detect it

## Installation

```bash
# Clone or download the repository
git clone https://github.com/jamesdeane2/PianoCoach.git
cd PianoCoach

# Install dependencies
npm install

# The Windows-specific build dependency (@rollup/rollup-win32-x64-msvc)
# will be automatically installed
```

## Running in Development Mode

```bash
# Build the web files and start Electron
npm run electron:dev

# Or use the dev server (hot reload)
npm run dev
```

## Building for Windows

```bash
# Build the full application
npm run build

# Create Windows installer (NSIS)
npm run dist
```

The installer will be created in the `release` folder as:
- `Piano Coach Setup x.x.x.exe`

## MIDI Setup on Windows

1. **Connect your MIDI keyboard** via USB
2. **Windows will install drivers** automatically (usually)
3. **Launch PianoCoach** - it should detect your keyboard
4. **Check the MIDI indicator** in the top-right (should show "MIDI Connected")

### Troubleshooting MIDI

If your keyboard isn't detected:

1. **Check Device Manager**:
   - Press `Win + X`, select "Device Manager"
   - Look under "Sound, video and game controllers"
   - Your MIDI keyboard should be listed

2. **Test in Chrome/Edge**:
   - Open: `chrome://flags/#enable-web-midi`
   - Enable "Web MIDI API"
   - Restart browser

3. **Try a different USB port**

## Database Location

PianoCoach stores your practice data in:
```
%APPDATA%/piano-coach/pianocoach.db
```

To backup your data, simply copy this file.

## Common Issues

### "MIDI not supported" error
- Make sure you're using a modern browser (Chrome/Edge)
- Web MIDI API is not supported in Firefox or Safari

### Build fails with "node-gyp" errors
- Install Visual Studio Build Tools:
  ```bash
  npm install --global windows-build-tools
  ```

### Application won't start
- Check antivirus isn't blocking it
- Try running as administrator (right-click → "Run as administrator")

## Performance Tips

1. **Close other MIDI applications** while using PianoCoach
2. **Update audio drivers** for best performance
3. **Disable Windows Game Mode** if experiencing latency

## Building a Portable Version

To create a portable version that doesn't require installation:

```bash
# Modify package.json build config:
"win": {
  "target": "portable"
}

# Then build
npm run dist
```

## Support

If you encounter issues:
1. Check this guide first
2. Look at the main README.md
3. Open an issue on GitHub

## Features

All features from the main application work on Windows:
- ✅ MIDI keyboard input
- ✅ Real-time sheet music display
- ✅ Circle of Fifths with mastery tracking
- ✅ Working metronome
- ✅ Visual piano keyboard feedback
- ✅ Progress analytics
- ✅ Auto-save

Enjoy practicing! 🎹
