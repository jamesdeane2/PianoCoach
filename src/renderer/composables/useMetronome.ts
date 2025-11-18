import { ref, watch } from 'vue';

export function useMetronome() {
  const isPlaying = ref(false);
  const bpm = ref(120);
  const audioContext = ref<AudioContext | null>(null);
  const nextNoteTime = ref(0);
  const scheduleAheadTime = 0.1; // How far ahead to schedule audio (sec)
  const lookahead = 25.0; // How frequently to call scheduling function (ms)
  let timerID: number | null = null;

  // Initialize audio context
  const initAudio = () => {
    if (!audioContext.value) {
      audioContext.value = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  };

  // Play a metronome click sound
  const playClick = (time: number) => {
    if (!audioContext.value) return;

    // Create oscillator for click sound
    const oscillator = audioContext.value.createOscillator();
    const gainNode = audioContext.value.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.value.destination);

    // High-pitched click sound
    oscillator.frequency.value = 1000;
    oscillator.type = 'sine';

    // Short envelope for click sound
    gainNode.gain.setValueAtTime(0.3, time);
    gainNode.gain.exponentialRampToValueAtTime(0.01, time + 0.03);

    oscillator.start(time);
    oscillator.stop(time + 0.03);
  };

  // Schedule next note
  const scheduleNote = () => {
    if (!audioContext.value) return;

    const secondsPerBeat = 60.0 / bpm.value;

    while (nextNoteTime.value < audioContext.value.currentTime + scheduleAheadTime) {
      playClick(nextNoteTime.value);
      nextNoteTime.value += secondsPerBeat;
    }
  };

  // Scheduler function
  const scheduler = () => {
    scheduleNote();
  };

  // Start metronome
  const start = () => {
    if (isPlaying.value) return;

    initAudio();
    if (!audioContext.value) return;

    isPlaying.value = true;
    nextNoteTime.value = audioContext.value.currentTime;
    timerID = window.setInterval(scheduler, lookahead);
  };

  // Stop metronome
  const stop = () => {
    if (!isPlaying.value) return;

    isPlaying.value = false;
    if (timerID) {
      clearInterval(timerID);
      timerID = null;
    }
  };

  // Toggle metronome
  const toggle = () => {
    if (isPlaying.value) {
      stop();
    } else {
      start();
    }
  };

  // Set tempo
  const setTempo = (newBpm: number) => {
    bpm.value = Math.max(40, Math.min(240, newBpm));
  };

  // Watch for BPM changes
  watch(bpm, (newBpm) => {
    if (newBpm < 40) bpm.value = 40;
    if (newBpm > 240) bpm.value = 240;
  });

  return {
    isPlaying,
    bpm,
    start,
    stop,
    toggle,
    setTempo
  };
}
