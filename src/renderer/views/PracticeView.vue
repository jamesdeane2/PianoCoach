<template>
  <div class="animate-fade-in h-full flex flex-col">
    <!-- Header with scale info and controls -->
    <div class="bg-slate-800 p-4 rounded-lg mb-4">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-2xl font-bold">{{ scaleInfo.keySignature }} {{ scaleInfo.scaleType }}</h2>
          <p class="text-slate-400">{{ scaleInfo.direction }} - {{ scaleInfo.octaves }} octave(s)</p>
        </div>
        
        <!-- Practice Controls -->
        <div class="flex gap-4">
          <button
            @click="toggleMetronome"
            :class="['btn-secondary', { 'bg-blue-600': metronome.isPlaying.value }]"
          >
            {{ metronome.isPlaying.value ? '🔊' : '🔇' }} {{ tempoBpm }} BPM
          </button>
          
          <button
            v-if="!isSessionActive"
            @click="startPractice"
            class="btn-primary"
          >
            Start Practice
          </button>
          <button
            v-else
            @click="stopPractice"
            class="btn-secondary bg-red-600 hover:bg-red-700"
          >
            Stop ({{ sessionTime }})
          </button>
        </div>
      </div>
    </div>

    <!-- Sheet Music Display -->
    <div class="flex-1 bg-white rounded-lg p-8 overflow-auto">
      <div id="sheet-music" ref="sheetMusicContainer"></div>

      <!-- Visual Piano Keyboard -->
      <div class="mt-8 flex justify-center">
        <div class="inline-flex gap-0.5 relative">
          <div
            v-for="noteNum in visibleKeys"
            :key="noteNum"
            :class="[
              'piano-key',
              isBlackKey(noteNum) ? 'black-key' : 'white-key',
              { 'active': activeKeys.has(noteNum) },
              { 'correct': isExpectedNote(noteNum) && activeKeys.has(noteNum) },
              { 'incorrect': !isExpectedNote(noteNum) && activeKeys.has(noteNum) }
            ]"
            :title="getNoteDisplay(noteNum)"
          >
          </div>
        </div>
      </div>
    </div>

    <!-- Real-time Feedback -->
    <div class="bg-slate-800 p-4 rounded-lg mt-4">
      <div class="grid grid-cols-3 gap-4">
        <div class="stat-card">
          <div class="stat-value">{{ accuracy }}%</div>
          <div class="stat-label">Accuracy</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ notesPlayed }}</div>
          <div class="stat-label">Notes Played</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ currentNoteDisplay }}</div>
          <div class="stat-label">Current Note</div>
        </div>
      </div>
      
      <!-- Progress bar showing position in scale -->
      <div class="mt-4">
        <div class="progress-bar">
          <div 
            class="progress-fill"
            :style="{ width: `${progressPercentage}%` }"
          ></div>
        </div>
        <p class="text-sm text-slate-400 mt-1">Position: {{ currentPosition }} / {{ totalNotes }}</p>
      </div>
    </div>

    <!-- Settings Panel -->
    <div v-if="showSettings" class="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
      <div class="bg-slate-800 p-6 rounded-lg w-96">
        <h3 class="text-xl font-bold mb-4">Practice Settings</h3>
        
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2">Hands</label>
            <div class="radio-group">
              <label class="radio-option" :class="{ selected: hands === 'right' }">
                <input type="radio" v-model="hands" value="right" class="sr-only">
                <span>Right</span>
              </label>
              <label class="radio-option" :class="{ selected: hands === 'left' }">
                <input type="radio" v-model="hands" value="left" class="sr-only">
                <span>Left</span>
              </label>
              <label class="radio-option" :class="{ selected: hands === 'both' }">
                <input type="radio" v-model="hands" value="both" class="sr-only">
                <span>Both</span>
              </label>
            </div>
          </div>
          
          <div>
            <label class="block text-sm font-medium mb-2">Direction</label>
            <div class="radio-group">
              <label class="radio-option" :class="{ selected: direction === 'ascending' }">
                <input type="radio" v-model="direction" value="ascending" class="sr-only">
                <span>Up</span>
              </label>
              <label class="radio-option" :class="{ selected: direction === 'descending' }">
                <input type="radio" v-model="direction" value="descending" class="sr-only">
                <span>Down</span>
              </label>
              <label class="radio-option" :class="{ selected: direction === 'both' }">
                <input type="radio" v-model="direction" value="both" class="sr-only">
                <span>Both</span>
              </label>
            </div>
          </div>
          
          <div>
            <label class="block text-sm font-medium mb-2">Octaves</label>
            <div class="radio-group">
              <label class="radio-option" :class="{ selected: octaves === 1 }">
                <input type="radio" v-model="octaves" :value="1" class="sr-only">
                <span>1</span>
              </label>
              <label class="radio-option" :class="{ selected: octaves === 2 }">
                <input type="radio" v-model="octaves" :value="2" class="sr-only">
                <span>2</span>
              </label>
            </div>
          </div>
          
          <div>
            <label class="block text-sm font-medium mb-2">Tempo (BPM)</label>
            <input 
              type="number" 
              v-model="tempoBpm" 
              min="40" 
              max="200" 
              class="input-field w-32"
            >
          </div>
        </div>
        
        <div class="flex gap-4 mt-6">
          <button @click="applySettings" class="btn-primary flex-1">Apply</button>
          <button @click="showSettings = false" class="btn-secondary flex-1">Cancel</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import Vex from 'vexflow';
import { useSession } from '../composables/useSession';
import { useScales } from '../composables/useScales';
import { useMidi } from '../composables/useMidi';
import { useUser } from '../composables/useUser';
import { useMetronome } from '../composables/useMetronome';
import type { Scale } from '@shared/types';

const {
  startSession,
  endSession,
  addNoteEvent,
  sessionTime,
  isSessionActive
} = useSession();

const { selectedScale, getScaleNotes } = useScales();
const { onNoteOn, onNoteOff } = useMidi();
const { currentUser, updateProgress } = useUser();
const metronome = useMetronome();

// Sheet music container
const sheetMusicContainer = ref<HTMLDivElement | null>(null);
let renderer: any = null;
let context: any = null;

// Practice settings
const hands = ref<'right' | 'left' | 'both'>('right');
const direction = ref<'ascending' | 'descending' | 'both'>('ascending');
const octaves = ref(1);
const startingOctave = ref(4);
const tempoBpm = ref(80);
const showSettings = ref(false);

// Sync metronome tempo with tempoBpm
watch(tempoBpm, (newTempo) => {
  metronome.setTempo(newTempo);
});

// Practice state
const notesPlayed = ref(0);
const notesCorrect = ref(0);
const currentPosition = ref(0);
const expectedNotes = ref<number[]>([]);
const currentNoteDisplay = ref('--');
const lastPlayedNote = ref<number | null>(null);
const activeKeys = ref<Set<number>>(new Set());

// Visual keyboard
const visibleKeys = computed(() => {
  // Show 2 octaves starting from C4 (MIDI note 60)
  const startNote = 60;
  const keys = [];
  for (let i = 0; i < 25; i++) { // 2 octaves = 24 notes + 1
    keys.push(startNote + i);
  }
  return keys;
});

// Cleanup functions
const cleanupMidi = ref<(() => void)[]>([]);

// Computed properties
const accuracy = computed(() => {
  if (notesPlayed.value === 0) return 0;
  return Math.round((notesCorrect.value / notesPlayed.value) * 100);
});

const progressPercentage = computed(() => {
  if (expectedNotes.value.length === 0) return 0;
  return Math.round((currentPosition.value / expectedNotes.value.length) * 100);
});

const totalNotes = computed(() => expectedNotes.value.length);

const scaleInfo = computed(() => {
  if (!selectedScale.value) {
    return {
      keySignature: 'C',
      scaleType: 'Major',
      direction: direction.value,
      octaves: octaves.value
    };
  }
  
  return {
    keySignature: selectedScale.value.key_signature,
    scaleType: selectedScale.value.scale_type,
    direction: direction.value,
    octaves: octaves.value
  };
});

// Initialize sheet music display
const initializeSheetMusic = () => {
  if (!sheetMusicContainer.value || !selectedScale.value) return;
  
  // Clear existing content
  sheetMusicContainer.value.innerHTML = '';
  
  // Create VexFlow renderer
  const VF = Vex.Flow;
  renderer = new VF.Renderer(
    sheetMusicContainer.value,
    VF.Renderer.Backends.SVG
  );
  
  renderer.resize(800, 200);
  context = renderer.getContext();
  
  drawScale();
};

// Draw the scale on the staff
const drawScale = () => {
  if (!context || !selectedScale.value) return;
  
  const VF = Vex.Flow;
  
  // Create a stave
  const stave = new VF.Stave(10, 40, 780);
  
  // Add clef and key signature
  const clef = hands.value === 'left' ? 'bass' : 'treble';
  stave.addClef(clef);
  
  // Add key signature
  const keySig = getKeySignature(selectedScale.value);
  if (keySig) {
    stave.addKeySignature(keySig);
  }
  
  stave.setContext(context).draw();
  
  // Generate scale notes
  expectedNotes.value = generateExpectedNotes();
  
  // Convert MIDI notes to VexFlow notes
  const vexNotes = expectedNotes.value.map((midiNote, index) => {
    const noteName = midiToVexNote(midiNote, clef);
    const note = new VF.StaveNote({
      keys: [noteName],
      duration: 'q',
      clef: clef
    });
    
    // Add accidentals if needed
    const accidental = getAccidental(midiNote, selectedScale.value!);
    if (accidental) {
      note.addModifier(new VF.Accidental(accidental), 0);
    }
    
    // Highlight current note
    if (index === currentPosition.value) {
      note.setStyle({ fillStyle: 'blue', strokeStyle: 'blue' });
    }
    
    return note;
  });
  
  // Create voice and format notes
  const voice = new VF.Voice({ num_beats: expectedNotes.value.length, beat_value: 4 });
  voice.addTickables(vexNotes);
  
  new VF.Formatter().joinVoices([voice]).format([voice], 750);
  voice.draw(context, stave);
};

// Generate expected notes based on settings
const generateExpectedNotes = (): number[] => {
  if (!selectedScale.value) return [];
  
  const baseNotes = getScaleNotes(selectedScale.value, octaves.value, startingOctave.value);
  
  switch (direction.value) {
    case 'ascending':
      return baseNotes;
    case 'descending':
      return [...baseNotes].reverse();
    case 'both':
      return [...baseNotes, ...baseNotes.slice(0, -1).reverse()];
    default:
      return baseNotes;
  }
};

// Convert MIDI note to VexFlow notation
const midiToVexNote = (midiNote: number, clef: string): string => {
  const noteNames = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];
  const noteName = noteNames[midiNote % 12];
  const octave = Math.floor(midiNote / 12) - 1;
  
  // Adjust octave for clef
  const adjustedOctave = clef === 'bass' ? octave : octave;
  
  return `${noteName}/${adjustedOctave}`;
};

// Get accidental for note
const getAccidental = (midiNote: number, scale: Scale): string | null => {
  const isFlat = scale.num_sharps < 0;

  // This is simplified - you'd need more complex logic for proper accidentals
  const noteClass = midiNote % 12;
  if ([1, 3, 6, 8, 10].includes(noteClass)) {
    return isFlat ? 'b' : '#';
  }

  return null;
};

// Get key signature string
const getKeySignature = (scale: Scale): string => {
  const sharpKeys: Record<number, string> = {
    0: 'C', 1: 'G', 2: 'D', 3: 'A', 4: 'E', 5: 'B', 6: 'F#', 7: 'C#'
  };
  const flatKeys: Record<number, string> = {
    0: 'C', [-1]: 'F', [-2]: 'Bb', [-3]: 'Eb', [-4]: 'Ab', [-5]: 'Db', [-6]: 'Gb', [-7]: 'Cb'
  };
  
  if (scale.num_sharps >= 0) {
    return sharpKeys[scale.num_sharps] || 'C';
  } else {
    return flatKeys[scale.num_sharps] || 'C';
  }
};

// Note name display
const getNoteDisplay = (midiNote: number): string => {
  const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const noteName = noteNames[midiNote % 12];
  const octave = Math.floor(midiNote / 12) - 1;
  return `${noteName}${octave}`;
};

// Piano key helpers
const isBlackKey = (midiNote: number): boolean => {
  const noteClass = midiNote % 12;
  return [1, 3, 6, 8, 10].includes(noteClass); // C#, D#, F#, G#, A#
};

const isExpectedNote = (midiNote: number): boolean => {
  if (!isSessionActive.value || currentPosition.value >= expectedNotes.value.length) {
    return false;
  }
  return expectedNotes.value[currentPosition.value] === midiNote;
};

// Start practice session
const startPractice = async () => {
  if (!selectedScale.value || !currentUser.value) return;
  
  // Reset state
  notesPlayed.value = 0;
  notesCorrect.value = 0;
  currentPosition.value = 0;
  
  // Generate expected notes
  expectedNotes.value = generateExpectedNotes();
  
  // Start session in database
  await startSession({
    userId: currentUser.value.id,
    scaleId: selectedScale.value.id,
    hands: hands.value,
    direction: direction.value,
    octaves: octaves.value,
    startingOctave: startingOctave.value,
    mode: 'practice',
    usedMetronome: metronome.isPlaying.value,
    showedNotes: true,
    showedFingering: false
  });
  
  // Set up MIDI listeners
  const cleanupNoteOn = onNoteOn(handleNoteOn);
  const cleanupNoteOff = onNoteOff(handleNoteOff);
  cleanupMidi.value = [cleanupNoteOn, cleanupNoteOff];
};

// Stop practice session
const stopPractice = async () => {
  // Clean up MIDI listeners
  cleanupMidi.value.forEach(cleanup => cleanup());
  cleanupMidi.value = [];
  
  // End session with stats
  await endSession({
    accuracy: accuracy.value / 100,
    notesPlayed: notesPlayed.value,
    notesCorrect: notesCorrect.value,
    tempoBpm: tempoBpm.value
  });
  
  // Update progress
  if (selectedScale.value) {
    await updateProgress(selectedScale.value.id, {
      practiceTime: Math.floor(sessionElapsed.value),
      accuracy: accuracy.value / 100,
      tempo: tempoBpm.value
    });
  }
};

// Handle MIDI note on
const handleNoteOn = async (data: { note: number; velocity: number }) => {
  const { note, velocity } = data;
  lastPlayedNote.value = note;
  currentNoteDisplay.value = getNoteDisplay(note);

  // Visual feedback - add to active keys
  activeKeys.value.add(note);

  // Check if it's the expected note
  const expectedNote = expectedNotes.value[currentPosition.value];
  const isCorrect = note === expectedNote;

  notesPlayed.value++;
  if (isCorrect) {
    notesCorrect.value++;
    currentPosition.value++;

    // Redraw scale with new position
    drawScale();

    // Check if scale complete
    if (currentPosition.value >= expectedNotes.value.length) {
      // Scale complete - could auto-stop or loop
      currentPosition.value = 0;
    }
  }

  // Record note event
  await addNoteEvent({
    eventType: 'note_on',
    expectedNote: expectedNote,
    actualNote: note,
    velocity: velocity,
    positionInScale: currentPosition.value
  });
};

// Handle MIDI note off
const handleNoteOff = async (data: { note: number; velocity: number }) => {
  const { note, velocity } = data;

  // Visual feedback - remove from active keys
  activeKeys.value.delete(note);

  // Record note off event
  await addNoteEvent({
    eventType: 'note_off',
    actualNote: note,
    velocity: velocity
  });
};

// Toggle metronome
const toggleMetronome = () => {
  metronome.toggle();
};

// Apply settings
const applySettings = () => {
  showSettings.value = false;
  drawScale();
};

// Watch for scale changes
watch(selectedScale, () => {
  initializeSheetMusic();
});

// Initialize on mount
onMounted(() => {
  initializeSheetMusic();
});

// Cleanup on unmount
onUnmounted(() => {
  cleanupMidi.value.forEach(cleanup => cleanup());
  if (isSessionActive.value) {
    stopPractice();
  }
});

// Import sessionElapsed for the stopPractice function
const { sessionElapsed } = useSession();
</script>

<style scoped>
#sheet-music {
  min-height: 200px;
  display: flex;
  justify-content: center;
  align-items: center;
}

#sheet-music :deep(svg) {
  max-width: 100%;
  height: auto;
}

/* Piano Keyboard Styles */
.piano-key {
  transition: all 0.1s ease;
  cursor: default;
  user-select: none;
}

.white-key {
  width: 32px;
  height: 120px;
  background: white;
  border: 2px solid #333;
  border-radius: 0 0 4px 4px;
}

.black-key {
  width: 20px;
  height: 75px;
  background: #222;
  border: 2px solid #000;
  border-radius: 0 0 3px 3px;
  position: relative;
  margin: 0 -10px;
  z-index: 10;
}

.piano-key.active {
  transform: translateY(2px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

.white-key.active {
  background: #e0e0e0;
}

.black-key.active {
  background: #444;
}

.piano-key.correct {
  background: #10b981 !important;
  box-shadow: 0 0 15px rgba(16, 185, 129, 0.6) !important;
}

.piano-key.incorrect {
  background: #ef4444 !important;
  box-shadow: 0 0 15px rgba(239, 68, 68, 0.6) !important;
}
</style>