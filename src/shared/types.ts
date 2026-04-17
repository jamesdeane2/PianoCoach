// Shared type definitions

export interface Scale {
  id: number;
  root_note: number;
  scale_type: string;
  key_signature: string;
  num_sharps: number;
  notes: number[];
  intervals: number[];
}

export interface Session {
  id?: number;
  user_id: number;
  scale_id: number;
  hands: 'right' | 'left' | 'both' | 'alternating';
  direction: 'ascending' | 'descending' | 'both';
  octaves: number;
  starting_octave: number;
  started_at?: string;
  ended_at?: string;
  duration_seconds?: number;
  tempo_bpm?: number;
  accuracy?: number;
  notes_played?: number;
  notes_correct?: number;
  mode: 'practice' | 'test' | 'sight_read';
  used_metronome: boolean;
  showed_notes: boolean;
  showed_fingering: boolean;
  pre_session_note?: string;
  post_session_note?: string;
}

export interface NoteEvent {
  id?: number;
  session_id: number;
  event_time?: string;
  event_type: 'note_on' | 'note_off';
  expected_note?: number;
  actual_note: number;
  velocity: number;
  delta_ms?: number;
  position_in_scale?: number;
  hand?: 'R' | 'L';
  error_type_id?: number;
  error_semitones?: number;
  error_ms?: number;
}

export interface Progress {
  id?: number;
  user_id: number;
  scale_id: number;
  first_attempted?: string;
  last_practiced?: string;
  total_attempts: number;
  total_practice_time_seconds: number;
  best_accuracy: number;
  best_tempo: number;
  current_mastery_score: number;
}

export interface ProgressSummary {
  current_mastery_score: number;
  key_signature: string;
  scale_type: string;
}

export interface User {
  id: number;
  username: string;
  created_at: string;
  skill_level: 'beginner' | 'intermediate' | 'advanced';
  preferences: Record<string, any>;
}

export interface CircleOfFifthsKey {
  name: string;
  position: number;
  x: number;
  y: number;
  sharps: number;
  isMinor: boolean;
  practiced?: boolean;
  lastPracticed?: string;
  mastery?: number;
}

export interface MidiDevice {
  id: string;
  name: string;
  manufacturer?: string;
  state: 'connected' | 'disconnected';
}

// Practice session settings
export interface PracticeSettings {
  scale: Scale;
  hands: 'right' | 'left' | 'both' | 'alternating';
  direction: 'ascending' | 'descending' | 'both';
  octaves: number;
  startingOctave: number;
  tempo: number;
  useMetronome: boolean;
  showNotes: boolean;
  showFingering: boolean;
  showKeySignature: boolean;
}

// Type for Electron API in renderer
declare global {
  interface Window {
    electronAPI: {
      db: {
        query: (sql: string, params?: any[]) => Promise<any[]>;
        run: (sql: string, params?: any[]) => Promise<any>;
        get: (sql: string, params?: any[]) => Promise<any>;
      };
      session: {
        start: (data: any) => Promise<number>;
        end: (sessionId: number, data: any) => Promise<void>;
        addNoteEvent: (sessionId: number, event: any) => Promise<void>;
      };
      scales: {
        getAll: () => Promise<Scale[]>;
        getByKey: (keySignature: string) => Promise<Scale[]>;
      };
      progress: {
        get: (userId: number, scaleId: number) => Promise<Progress>;
        update: (userId: number, scaleId: number, data: any) => Promise<void>;
        getAll: (userId: number) => Promise<ProgressSummary[]>;
      };
      analytics: {
        getRecentSessions: (userId: number, limit?: number) => Promise<Session[]>;
        getTroubleSpots: (userId: number) => Promise<any[]>;
      };
    };
  }
}
