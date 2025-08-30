import Database from 'better-sqlite3';
import { app } from 'electron';
import { join } from 'path';
import { readFileSync } from 'fs';

export class Database {
  private db: Database.Database | null = null;
  private dbPath: string;

  constructor() {
    // Store database in user data directory
    const userDataPath = app.getPath('userData');
    this.dbPath = join(userDataPath, 'pianocoach.db');
  }

  initialize() {
    try {
      // Open database connection
      this.db = new Database(this.dbPath);
      
      // Enable foreign keys
      this.db.pragma('foreign_keys = ON');
      
      // Load and execute schema
      const schemaPath = join(__dirname, '../../db/schema.sql');
      const schema = readFileSync(schemaPath, 'utf-8');
      this.db.exec(schema);
      
      // Load seed data if database is new
      if (this.isNewDatabase()) {
        const seedPath = join(__dirname, '../../db/seed.sql');
        const seed = readFileSync(seedPath, 'utf-8');
        this.db.exec(seed);
      }
      
      console.log('Database initialized successfully at:', this.dbPath);
    } catch (error) {
      console.error('Failed to initialize database:', error);
      throw error;
    }
  }

  private isNewDatabase(): boolean {
    if (!this.db) return false;
    const result = this.db.prepare('SELECT COUNT(*) as count FROM scales').get() as any;
    return result.count === 0;
  }

  // Generic query methods
  query(sql: string, params?: any[]): any[] {
    if (!this.db) throw new Error('Database not initialized');
    const stmt = this.db.prepare(sql);
    return params ? stmt.all(...params) : stmt.all();
  }

  get(sql: string, params?: any[]): any {
    if (!this.db) throw new Error('Database not initialized');
    const stmt = this.db.prepare(sql);
    return params ? stmt.get(...params) : stmt.get();
  }

  run(sql: string, params?: any[]): Database.RunResult {
    if (!this.db) throw new Error('Database not initialized');
    const stmt = this.db.prepare(sql);
    return params ? stmt.run(...params) : stmt.run();
  }

  // Session management
  startSession(data: {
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
  }): number {
    if (!this.db) throw new Error('Database not initialized');
    
    const result = this.db.prepare(`
      INSERT INTO sessions (
        user_id, scale_id, hands, direction, octaves, starting_octave,
        mode, used_metronome, showed_notes, showed_fingering
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      data.userId, data.scaleId, data.hands, data.direction,
      data.octaves, data.startingOctave, data.mode,
      data.usedMetronome ? 1 : 0, data.showedNotes ? 1 : 0, data.showedFingering ? 1 : 0
    );
    
    return result.lastInsertRowid as number;
  }

  endSession(sessionId: number, data: {
    accuracy: number;
    notesPlayed: number;
    notesCorrect: number;
    tempoBpm?: number;
    postSessionNote?: string;
  }): void {
    if (!this.db) throw new Error('Database not initialized');
    
    this.db.prepare(`
      UPDATE sessions
      SET 
        ended_at = CURRENT_TIMESTAMP,
        duration_seconds = (strftime('%s', 'now') - strftime('%s', started_at)),
        accuracy = ?,
        notes_played = ?,
        notes_correct = ?,
        tempo_bpm = ?,
        post_session_note = ?
      WHERE id = ?
    `).run(
      data.accuracy,
      data.notesPlayed,
      data.notesCorrect,
      data.tempoBpm || null,
      data.postSessionNote || null,
      sessionId
    );
  }

  addNoteEvent(sessionId: number, event: {
    eventType: 'note_on' | 'note_off';
    expectedNote?: number;
    actualNote: number;
    velocity: number;
    deltaMs?: number;
    positionInScale?: number;
  }): void {
    if (!this.db) throw new Error('Database not initialized');
    
    this.db.prepare(`
      INSERT INTO note_events (
        session_id, event_type, expected_note, actual_note,
        velocity, delta_ms, position_in_scale
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      sessionId,
      event.eventType,
      event.expectedNote || null,
      event.actualNote,
      event.velocity,
      event.deltaMs || null,
      event.positionInScale || null
    );
  }

  // Scale operations
  getAllScales(): any[] {
    if (!this.db) throw new Error('Database not initialized');
    return this.db.prepare(`
      SELECT * FROM scales
      ORDER BY scale_type, num_sharps
    `).all();
  }

  getScalesByKey(keySignature: string): any[] {
    if (!this.db) throw new Error('Database not initialized');
    return this.db.prepare(`
      SELECT * FROM scales
      WHERE key_signature = ?
    `).all(keySignature);
  }

  // Progress tracking
  getProgress(userId: number, scaleId: number): any {
    if (!this.db) throw new Error('Database not initialized');
    return this.db.prepare(`
      SELECT * FROM progress
      WHERE user_id = ? AND scale_id = ?
    `).get(userId, scaleId);
  }

  updateProgress(userId: number, scaleId: number, data: any): void {
    if (!this.db) throw new Error('Database not initialized');
    
    // Upsert progress record
    this.db.prepare(`
      INSERT INTO progress (
        user_id, scale_id, first_attempted, last_practiced,
        total_attempts, total_practice_time_seconds,
        best_accuracy, best_tempo, current_mastery_score
      ) VALUES (?, ?, date('now'), date('now'), 1, ?, ?, ?, ?)
      ON CONFLICT(user_id, scale_id) DO UPDATE SET
        last_practiced = date('now'),
        total_attempts = total_attempts + 1,
        total_practice_time_seconds = total_practice_time_seconds + excluded.total_practice_time_seconds,
        best_accuracy = MAX(best_accuracy, excluded.best_accuracy),
        best_tempo = MAX(best_tempo, excluded.best_tempo),
        current_mastery_score = excluded.current_mastery_score
    `).run(
      userId, scaleId,
      data.practiceTime || 0,
      data.accuracy || 0,
      data.tempo || 0,
      data.masteryScore || 0
    );
  }

  // Analytics
  getRecentSessions(userId: number, limit: number = 10): any[] {
    if (!this.db) throw new Error('Database not initialized');
    return this.db.prepare(`
      SELECT 
        s.*,
        sc.key_signature,
        sc.scale_type,
        sc.num_sharps
      FROM sessions s
      JOIN scales sc ON s.scale_id = sc.id
      WHERE s.user_id = ?
      ORDER BY s.started_at DESC
      LIMIT ?
    `).all(userId, limit);
  }

  getTroubleSpots(userId: number): any[] {
    if (!this.db) throw new Error('Database not initialized');
    return this.db.prepare(`
      SELECT 
        sc.key_signature,
        sc.scale_type,
        ne.position_in_scale,
        COUNT(*) as error_count,
        AVG(ne.delta_ms) as avg_hesitation_ms
      FROM note_events ne
      JOIN sessions s ON ne.session_id = s.id
      JOIN scales sc ON s.scale_id = sc.id
      WHERE s.user_id = ? AND ne.expected_note != ne.actual_note
      GROUP BY sc.id, ne.position_in_scale
      HAVING error_count > 3
      ORDER BY error_count DESC
      LIMIT 20
    `).all(userId);
  }

  close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}
