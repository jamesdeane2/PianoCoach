<template>
  <div class="animate-fade-in h-full flex flex-col">

    <!-- Post-session summary overlay (Part 7) -->
    <div v-if="sessionComplete && sessionSummary" class="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50">
      <div class="bg-slate-800 rounded-2xl p-8 w-96 shadow-2xl">
        <h3 class="text-2xl font-bold mb-2">{{ sessionSummary.scale }}</h3>
        <p class="text-slate-400 mb-6">Scale complete</p>

        <div class="grid grid-cols-2 gap-4 mb-6">
          <div class="stat-card">
            <div
              class="stat-value text-3xl"
              :class="sessionSummary.accuracy >= 90 ? 'text-emerald-400' : sessionSummary.accuracy >= 70 ? 'text-amber-400' : 'text-red-400'"
            >
              {{ sessionSummary.accuracy }}%
            </div>
            <div class="stat-label">Accuracy</div>
            <div
              v-if="sessionSummary.lastAccuracy !== null"
              class="text-xs mt-1"
              :class="sessionSummary.accuracy >= sessionSummary.lastAccuracy ? 'text-emerald-400' : 'text-slate-500'"
            >
              {{ sessionSummary.accuracy >= sessionSummary.lastAccuracy ? '↑' : '↓' }} last: {{ sessionSummary.lastAccuracy }}%
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-value text-3xl">{{ sessionSummary.tempo }}</div>
            <div class="stat-label">BPM</div>
          </div>
        </div>

        <div class="bg-slate-700 rounded-lg p-4 mb-6">
          <p class="text-sm text-slate-400 mb-1">Try next</p>
          <p class="font-medium">{{ sessionSummary.suggestion }}</p>
        </div>

        <div class="flex gap-3">
          <button @click="practiceAgain" class="btn-primary flex-1">Again</button>
          <button @click="goHome" class="btn-secondary flex-1">Done</button>
        </div>
      </div>
    </div>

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
            :class="['btn-secondary', { 'bg-blue-600': useMetronome }]"
          >
            🎵 {{ tempoBpm }} BPM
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
import { useNavigation } from '../composables/useNavigation';
import type { Scale } from '@shared/types';

const {
  startSession,
  endSession,
  addNoteEvent,
  sessionTime,
  sessionElapsed,
  isSessionActive,
} = useSession();

const { selectedScale, getScaleNotes } = useScales();
const { onNoteOn, onNoteOff } = useMidi();
const { currentUser, updateProgress } = useUser();
const { navigateTo } = useNavigation();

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
const useMetronome = ref(false);
const showSettings = ref(false);

// Practice state
const notesPlayed = ref(0);
const notesCorrect = ref(0);
const currentPosition = ref(0);
const expectedNotes = ref<number[]>([]);
const currentNoteDisplay = ref('--');
const lastPlayedNote = ref<number | null>(null);

// Post-session summary state (Part 7)
const sessionComplete = ref(false);
const sessionSummary = ref<{
  scale: string;
  accuracy: number;
  duration: number;
  tempo: number;
  lastAccuracy: number | null;
  suggestion: string;
} | null>(null);

// Cleanup functions
const cleanupMidi = ref<(() => void)[]>([]);

// Metronome state (Part 5)
let audioContext: AudioContext | null = null;
let metronomeInterval: number | null = null;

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
  sheetMusicContainer.value.innerHTML = '';
  const VF = Vex.Flow;
  renderer = new VF.Renderer(sheetMusicContainer.value, VF.Renderer.Backends.SVG);
  renderer.resize(800, 200);
  context = renderer.getContext();
  drawScale();
};

// Draw the scale on the staff once; subsequent highlighting uses SVG manipulation
const drawScale = () => {
  if (!context || !selectedScale.value) return;

  // Clear and re-render from scratch
  if (sheetMusicContainer.value) {
    sheetMusicContainer.value.innerHTML = '';
  }
  const VF = Vex.Flow;
  renderer = new VF.Renderer(sheetMusicContainer.value!, VF.Renderer.Backends.SVG);
  renderer.resize(800, 200);
  context = renderer.getContext();

  const clef = hands.value === 'left' ? 'bass' : 'treble';
  const stave = new VF.Stave(10, 40, 780);
  stave.addClef(clef);

  const keySig = getKeySignature(selectedScale.value);
  if (keySig) {
    stave.addKeySignature(keySig);
  }
  stave.setContext(context).draw();

  expectedNotes.value = generateExpectedNotes();

  const vexNotes = expectedNotes.value.map((midiNote) => {
    const noteName = midiToVexNote(midiNote, clef);
    const note = new VF.StaveNote({
      keys: [noteName],
      duration: 'q',
      clef: clef
    });

    const accidental = getAccidental(midiNote, selectedScale.value!);
    if (accidental) {
      note.addModifier(new VF.Accidental(accidental), 0);
    }

    return note;
  });

  const voice = new VF.Voice({ num_beats: expectedNotes.value.length, beat_value: 4 });
  voice.addTickables(vexNotes);
  new VF.Formatter().joinVoices([voice]).format([voice], 750);
  voice.draw(context, stave);

  // Apply initial highlighting
  updateNoteHighlight(currentPosition.value);
};

// Part 4: SVG-based note highlighting without full redraw
const updateNoteHighlight = (currentPos: number) => {
  if (!sheetMusicContainer.value) return;
  const noteElements = sheetMusicContainer.value.querySelectorAll('.vf-stavenote');
  noteElements.forEach((el, index) => {
    const noteHead = el.querySelector('path, rect');
    if (!noteHead) return;
    if (index < currentPos) {
      (noteHead as SVGElement).style.fill = '#10b981'; // green - played correctly
      (noteHead as SVGElement).style.stroke = '#10b981';
    } else if (index === currentPos) {
      (noteHead as SVGElement).style.fill = '#3b82f6'; // blue - current
      (noteHead as SVGElement).style.stroke = '#3b82f6';
    } else {
      (noteHead as SVGElement).style.fill = '';
      (noteHead as SVGElement).style.stroke = '';
    }
  });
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
  // Part 3: Fix octave adjustment bug
  const adjustedOctave = clef === 'bass' ? octave - 1 : octave;
  return `${noteName}/${adjustedOctave}`;
};

// Part 3: Fixed accidental logic — key-signature-aware
const getAccidental = (midiNote: number, scale: Scale): string | null => {
  const noteClass = midiNote % 12;
  const isBlackKey = [1, 3, 6, 8, 10].includes(noteClass);
  if (!isBlackKey) return null;
  // Sharp keys: num_sharps >= 0; flat keys: num_sharps < 0
  return scale.num_sharps >= 0 ? '#' : 'b';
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

// Part 5: AudioContext metronome
const startMetronome = (bpm: number) => {
  if (metronomeInterval !== null) stopMetronome();
  audioContext = new AudioContext();
  const intervalMs = (60 / bpm) * 1000;

  const tick = () => {
    if (!audioContext) return;
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.connect(gain);
    gain.connect(audioContext.destination);
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.3, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.05);
    osc.start(audioContext.currentTime);
    osc.stop(audioContext.currentTime + 0.05);
  };

  tick();
  metronomeInterval = window.setInterval(tick, intervalMs);
};

const stopMetronome = () => {
  if (metronomeInterval !== null) {
    clearInterval(metronomeInterval);
    metronomeInterval = null;
  }
  audioContext?.close();
  audioContext = null;
};

// Part 5: Real toggle metronome
const toggleMetronome = () => {
  useMetronome.value = !useMetronome.value;
  if (useMetronome.value && isSessionActive.value) {
    startMetronome(tempoBpm.value);
  } else {
    stopMetronome();
  }
};

// Part 7: Suggest relative minor/major as next scale
const getSuggestedNextScale = (): string => {
  if (!selectedScale.value) return 'C Major';
  const isMinor = selectedScale.value.scale_type.toLowerCase().includes('minor');
  const key = selectedScale.value.key_signature;
  const relativeMinors: Record<string, string> = {
    'C': 'Am', 'G': 'Em', 'D': 'Bm', 'A': 'F#m', 'E': 'C#m', 'B': 'G#m',
    'F#': 'D#m', 'Db': 'Bbm', 'Ab': 'Fm', 'Eb': 'Cm', 'Bb': 'Gm', 'F': 'Dm'
  };
  const relativeMajors: Record<string, string> = Object.fromEntries(
    Object.entries(relativeMinors).map(([k, v]) => [v, k])
  );
  if (!isMinor) {
    return `${relativeMinors[key] || 'Am'} Minor — the relative minor`;
  } else {
    return `${relativeMajors[key] || 'C'} Major — the relative major`;
  }
};

// Part 7: Complete scale handler
const completeScale = async () => {
  // Snapshot accuracy before stopPractice resets state
  const finalAccuracy = accuracy.value;

  const progress = selectedScale.value
    ? await window.electronAPI.progress.get(1, selectedScale.value.id)
    : null;

  await stopPractice();

  sessionSummary.value = {
    scale: `${scaleInfo.value.keySignature} ${scaleInfo.value.scaleType}`,
    accuracy: finalAccuracy,
    duration: Math.floor(sessionElapsed.value),
    tempo: tempoBpm.value,
    lastAccuracy: progress?.best_accuracy ? Math.round(progress.best_accuracy * 100) : null,
    suggestion: getSuggestedNextScale()
  };
  sessionComplete.value = true;
};

// Part 7: Summary card actions
const practiceAgain = () => {
  sessionComplete.value = false;
  sessionSummary.value = null;
};

const goHome = () => {
  sessionComplete.value = false;
  sessionSummary.value = null;
  navigateTo('circle');
};

// Start practice session
const startPractice = async () => {
  if (!selectedScale.value || !currentUser.value) return;

  notesPlayed.value = 0;
  notesCorrect.value = 0;
  currentPosition.value = 0;

  expectedNotes.value = generateExpectedNotes();

  // Redraw with reset position
  drawScale();

  await startSession({
    userId: currentUser.value.id,
    scaleId: selectedScale.value.id,
    hands: hands.value,
    direction: direction.value,
    octaves: octaves.value,
    startingOctave: startingOctave.value,
    mode: 'practice',
    usedMetronome: useMetronome.value,
    showedNotes: true,
    showedFingering: false
  });

  // Start metronome if enabled
  if (useMetronome.value) {
    startMetronome(tempoBpm.value);
  }

  const cleanupNoteOn = onNoteOn(handleNoteOn);
  const cleanupNoteOff = onNoteOff(handleNoteOff);
  cleanupMidi.value = [cleanupNoteOn, cleanupNoteOff];
};

// Stop practice session
const stopPractice = async () => {
  stopMetronome();

  cleanupMidi.value.forEach(cleanup => cleanup());
  cleanupMidi.value = [];

  await endSession({
    accuracy: accuracy.value / 100,
    notesPlayed: notesPlayed.value,
    notesCorrect: notesCorrect.value,
    tempoBpm: tempoBpm.value
  });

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

  const expectedNote = expectedNotes.value[currentPosition.value];
  const isCorrect = note === expectedNote;

  notesPlayed.value++;
  if (isCorrect) {
    notesCorrect.value++;
    currentPosition.value++;

    // Part 4: highlight via SVG instead of full redraw
    updateNoteHighlight(currentPosition.value);

    // Check if scale complete
    if (currentPosition.value >= expectedNotes.value.length) {
      await completeScale();
      return;
    }
  }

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
  await addNoteEvent({
    eventType: 'note_off',
    actualNote: note,
    velocity: velocity
  });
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

onMounted(() => {
  initializeSheetMusic();
});

onUnmounted(() => {
  stopMetronome();
  cleanupMidi.value.forEach(cleanup => cleanup());
  if (isSessionActive.value) {
    stopPractice();
  }
});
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
</style>
