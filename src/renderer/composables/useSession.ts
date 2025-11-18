import { ref, computed } from 'vue';
import type { NoteEvent } from '@shared/types';

export function useSession() {
  const currentSessionId = ref<number | null>(null);
  const sessionStartTime = ref<number | null>(null);
  const sessionElapsed = ref(0);
  const sessionNotes = ref<NoteEvent[]>([]);
  const intervalId = ref<number | null>(null);
  const autoSaveIntervalId = ref<number | null>(null);

  const sessionTime = computed(() => {
    const minutes = Math.floor(sessionElapsed.value / 60);
    const seconds = sessionElapsed.value % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  });

  const startSession = async (settings: {
    userId: number;
    scaleId: number;
    hands: string;
    direction: string;
    octaves: number;
    startingOctave: number;
    mode: string;
    usedMetronome: boolean;
    showedNotes: boolean;
    showedFingering: boolean;
  }): Promise<number> => {
    try {
      // End any existing session
      if (currentSessionId.value) {
        await endSession();
      }

      // Start new session in database
      const sessionId = await window.electronAPI.session.start(settings);
      currentSessionId.value = sessionId;
      sessionStartTime.value = Date.now();
      sessionElapsed.value = 0;
      sessionNotes.value = [];

      // Start timer
      intervalId.value = window.setInterval(() => {
        if (sessionStartTime.value) {
          sessionElapsed.value = Math.floor((Date.now() - sessionStartTime.value) / 1000);
        }
      }, 1000);

      // Start auto-save every 30 seconds
      autoSaveIntervalId.value = window.setInterval(() => {
        autoSaveSession();
      }, 30000);

      console.log('Session started:', sessionId);
      return sessionId;
    } catch (error) {
      console.error('Failed to start session:', error);
      throw error;
    }
  };

  const endSession = async (data?: {
    accuracy?: number;
    notesPlayed?: number;
    notesCorrect?: number;
    tempoBpm?: number;
    postSessionNote?: string;
  }): Promise<void> => {
    if (!currentSessionId.value) return;

    try {
      // Stop timers
      if (intervalId.value) {
        clearInterval(intervalId.value);
        intervalId.value = null;
      }
      if (autoSaveIntervalId.value) {
        clearInterval(autoSaveIntervalId.value);
        autoSaveIntervalId.value = null;
      }

      // Calculate session stats if not provided
      const finalData = data || {
        accuracy: calculateAccuracy(),
        notesPlayed: sessionNotes.value.filter(n => n.event_type === 'note_on').length,
        notesCorrect: sessionNotes.value.filter(n => 
          n.event_type === 'note_on' && n.expected_note === n.actual_note
        ).length
      };

      // End session in database
      await window.electronAPI.session.end(currentSessionId.value, finalData);

      console.log('Session ended:', currentSessionId.value);
      
      // Reset state
      currentSessionId.value = null;
      sessionStartTime.value = null;
      sessionElapsed.value = 0;
      sessionNotes.value = [];
    } catch (error) {
      console.error('Failed to end session:', error);
    }
  };

  const addNoteEvent = async (event: {
    eventType: 'note_on' | 'note_off';
    expectedNote?: number;
    actualNote: number;
    velocity: number;
    deltaMs?: number;
    positionInScale?: number;
  }): Promise<void> => {
    if (!currentSessionId.value) return;

    try {
      // Calculate delta from last note if not provided
      if (!event.deltaMs && sessionNotes.value.length > 0) {
        const lastNote = sessionNotes.value[sessionNotes.value.length - 1];
        event.deltaMs = Date.now() - (lastNote.event_time ? new Date(lastNote.event_time).getTime() : Date.now());
      }

      // Store in database
      await window.electronAPI.session.addNoteEvent(currentSessionId.value, event);

      // Store locally for quick access
      sessionNotes.value.push({
        session_id: currentSessionId.value,
        event_type: event.eventType,
        expected_note: event.expectedNote,
        actual_note: event.actualNote,
        velocity: event.velocity,
        delta_ms: event.deltaMs,
        position_in_scale: event.positionInScale
      });
    } catch (error) {
      console.error('Failed to add note event:', error);
    }
  };

  const calculateAccuracy = (): number => {
    const noteOnEvents = sessionNotes.value.filter(n => n.event_type === 'note_on');
    if (noteOnEvents.length === 0) return 0;

    const correct = noteOnEvents.filter(n => n.expected_note === n.actual_note).length;
    return correct / noteOnEvents.length;
  };

  const autoSaveSession = async (): Promise<void> => {
    if (!currentSessionId.value) return;

    try {
      // Auto-save current progress without ending the session
      const currentAccuracy = calculateAccuracy();
      const notesPlayedCount = sessionNotes.value.filter(n => n.event_type === 'note_on').length;
      const notesCorrectCount = sessionNotes.value.filter(n =>
        n.event_type === 'note_on' && n.expected_note === n.actual_note
      ).length;

      // Update session progress (this won't end the session, just update it)
      await window.electronAPI.db.run(`
        UPDATE sessions
        SET
          duration_seconds = ?,
          accuracy = ?,
          notes_played = ?,
          notes_correct = ?
        WHERE id = ?`,
        [
          sessionElapsed.value,
          currentAccuracy,
          notesPlayedCount,
          notesCorrectCount,
          currentSessionId.value
        ]
      );

      console.log('Session auto-saved:', currentSessionId.value);
    } catch (error) {
      console.error('Failed to auto-save session:', error);
    }
  };

  const isSessionActive = computed(() => currentSessionId.value !== null);

  return {
    currentSessionId,
    sessionTime,
    sessionElapsed,
    sessionNotes,
    isSessionActive,
    startSession,
    endSession,
    addNoteEvent,
    calculateAccuracy,
    autoSaveSession
  };
}
