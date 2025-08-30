# Piano Coach 🎹

A touch-friendly piano scale learning application with real-time MIDI feedback and comprehensive progress tracking.

## Features

### Core Functionality
- **Circle of Fifths Interface** - Visual, touch-friendly scale selection
- **Sheet Music Display** - Real-time notation using VexFlow
- **MIDI Support** - Direct connection to MIDI keyboards via Web MIDI API
- **Progress Tracking** - SQLite database tracks every practice session
- **Session Recording** - Capture MIDI data for later analysis

### Practice Modes
- **Hands**: Right, Left, Both, or Alternating
- **Direction**: Ascending, Descending, or Both
- **Octaves**: 1 or 2 octave practice
- **Tempo**: Adjustable BPM with metronome placeholder
- **Visual Aids**: Toggle note names and fingering suggestions

### Analytics & Insights
- Practice session history
- Accuracy tracking per scale
- Trouble spot identification
- Practice streak monitoring
- Export data for AI coaching analysis

## Tech Stack

- **Frontend**: Vue 3 + TypeScript
- **UI**: Tailwind CSS (touch-optimized)
- **Music Notation**: VexFlow
- **Desktop**: Electron
- **Database**: SQLite (better-sqlite3)
- **MIDI**: Web MIDI API
- **Build Tool**: Vite

## Installation

```bash
# Clone the repository
git clone https://github.com/jamesdeane2/PianoCoach.git
cd PianoCoach

# Install dependencies
npm install

# Run the application
./run.sh

# Or manually:
npm run build
npm run electron
```

## Development

```bash
# Run in development mode
npm run dev

# Build for production
npm run build

# Package for distribution
npm run dist
```

## Database Schema

The application uses a comprehensive SQLite database with the following key tables:

- `users` - User profiles and preferences
- `scales` - All musical scales with intervals and notes
- `sessions` - Practice session metadata
- `note_events` - Individual MIDI events for deep analysis
- `progress` - Mastery tracking per scale
- `insights` - Cached analytics and patterns

## AI Coaching Integration

The database is designed for integration with Claude via MCP (Model Context Protocol):

1. Practice normally with the app
2. Your progress is stored in `~/Library/Application Support/piano-coach/pianocoach.db`
3. Add the database to your Claude project
4. Claude can query your practice data directly and provide personalized coaching

Example insights Claude can provide:
- Pattern recognition in your mistakes
- Personalized practice recommendations
- Technical advice based on your playing patterns
- Progress tracking and goal setting

## Usage

1. **Select a Scale**: Click on the Circle of Fifths to choose a key
2. **Configure Practice**: Set hands, octaves, and tempo
3. **Start Practice**: The sheet music displays your selected scale
4. **Play Along**: MIDI input is tracked in real-time
5. **Review Progress**: Check your accuracy and timing stats

## Project Structure

```
piano-coach/
├── src/
│   ├── main/           # Electron main process
│   │   ├── database.ts # SQLite operations
│   │   └── index.ts    # App initialization
│   ├── renderer/       # Vue application
│   │   ├── views/      # Main app views
│   │   ├── composables/# Vue composition functions
│   │   └── style.css   # Tailwind styles
│   └── shared/         # Shared TypeScript types
├── db/                 # Database schema and seeds
├── dist/              # Built web assets
└── dist-electron/    # Built Electron files
```

## Known Issues

- Metronome is placeholder only (audio not implemented)
- Fingering display not yet implemented
- Some VexFlow rendering optimizations needed

## Future Enhancements

- [ ] Audio metronome implementation
- [ ] Fingering patterns display
- [ ] Rhythm patterns for scales
- [ ] Export to MIDI file
- [ ] Cloud sync for multi-device support
- [ ] More scale types (blues, pentatonic, etc.)

## License

MIT License - See LICENSE file

## Author

James Deane (jamesdeane2)

---

Built with ❤️ for piano learners transitioning from beginner to intermediate level.