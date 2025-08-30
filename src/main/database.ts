import { app } from 'electron';
import { join } from 'path';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import initSqlJs from 'sql.js';

export class PianoDatabase {
  private db: any = null;
  private dbPath: string;
  private SQL: any = null;

  constructor() {
    // Store database in user data directory
    const userDataPath = app.getPath('userData');
    
    // Ensure the directory exists
    if (!existsSync(userDataPath)) {
      mkdirSync(userDataPath, { recursive: true });
    }
    
    this.dbPath = join(userDataPath, 'pianocoach.db');
  }

  async initialize() {
    try {
      // Initialize sql.js
      this.SQL = await initSqlJs({
        locateFile: (file: string) => {
          // Point to the wasm file in node_modules
          return join(__dirname, '../../node_modules/sql.js/dist/', file);
        }
      });

      // Load existing database or create new one
      if (existsSync(this.dbPath)) {
        const buffer = readFileSync(this.dbPath);
        this.db = new this.SQL.Database(buffer);
      } else {
        this.db = new this.SQL.Database();
        
        // Load and execute schema
        const schemaPath = join(__dirname, '../../db/schema.sql');
        if (existsSync(schemaPath)) {
          const schema = readFileSync(schemaPath, 'utf-8');
          this.db.exec(schema);
        }
        
        // Load seed data
        const seedPath = join(__dirname, '../../db/seed.sql');
        if (existsSync(seedPath)) {
          const seed = readFileSync(seedPath, 'utf-8');
          this.db.exec(seed);
        }
        
        // Save the database
        this.save();
      }
      
      console.log('Database initialized successfully at:', this.dbPath);
    } catch (error) {
      console.error('Failed to initialize database:', error);
      // Create a simple in-memory database as fallback
      this.SQL = await initSqlJs();
      this.db = new this.SQL.Database();
      
      // Try to load schema at least
      try {
        const schemaPath = join(__dirname, '../../db/schema.sql');
        if (existsSync(schemaPath)) {
          const schema = readFileSync(schemaPath, 'utf-8');
          this.db.exec(schema);
        }
      } catch (schemaError) {
        console.error('Failed to load schema:', schemaError);
      }
    }
  }

  private save() {
    if (!this.db) return;
    try {
      const data = this.db.export();
      writeFileSync(this.dbPath, Buffer.from(data));
    } catch (error) {
      console.error('Failed to save database:', error);
    }
  }

  private isNewDatabase(): boolean {
    if (!this.db) return false;
    try {
      const result = this.db.exec('SELECT COUNT(*) as count FROM scales');
      return result.length === 0 || result[0].values[0][0] === 0;
    } catch {
      return true;
    }
  }

  // Convert sql.js result format to better-sqlite3 format
  private formatResults(result: any): any[] {
    if (!result || result.length === 0) return [];
    
    const columns = result[0].columns;
    const values = result[0].values;
    
    return values.map((row: any[]) => {
      const obj: any = {};
      columns.forEach((col: string, index: number) => {
        obj[col] = row[index];
      });
      return obj;
    });
  }

  // Generic query methods
  query(sql: string, params?: any[]): any[] {
    if (!this.db) throw new Error('Database not initialized');
    
    try {
      const stmt = this.db.prepare(sql);
      if (params) {
        stmt.bind(params);
      }
      
      const results = [];
      while (stmt.step()) {
        results.push(stmt.getAsObject());
      }
      stmt.free();
      
      // Save after write operations
      if (sql.trim().toUpperCase().startsWith('INSERT') || 
          sql.trim().toUpperCase().startsWith('UPDATE') || 
          sql.trim().toUpperCase().startsWith('DELETE')) {
        this.save();
      }
      
      return results;
    } catch (error) {
      console.error('Query error:', error, sql);
      return [];
    }
  }

  get(sql: string, params?: any[]): any {
    const results = this.query(sql, params);
    return results.length > 0 ? results[0] : null;
  }

  run(sql: string, params?: any[]): any {
    if (!this.db) throw new Error('Database not initialized');
    
    try {
      const stmt = this.db.prepare(sql);
      if (params) {
        stmt.bind(params);
      }
      stmt.step();
      
      const result = {
        lastInsertRowid: this.db.exec('SELECT last_insert_rowid()')[0]?.values[0][0] || 0,
        changes: this.db.getRowsModified()
      };
      
      stmt.free();
      this.save();
      
      return result;
    } catch (error) {
      console.error('Run error:', error, sql);
      return { lastInsertRowid: 0, changes: 0 };
    }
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
    
    const result = this.run(`
      INSERT INTO sessions (
        user_id, scale_id, hands, direction, octaves, starting_octave,
        mode, used_metronome, showed_notes, showed_fingering
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.userId, data.scaleId, data.hands, data.direction,
        data.octaves, data.startingOctave, data.mode,
        data.usedMetronome ? 1 : 0, data.showedNotes ? 1 : 0, data.showedFingering ? 1 : 0
      ]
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
    
    this.run(`
      UPDATE sessions
      SET 
        ended_at = datetime('now'),
        duration_seconds = (strftime('%s', 'now') - strftime('%s', started_at)),
        accuracy = ?,
        notes_played = ?,
        notes_correct = ?,
        tempo_bpm = ?,
        post_session_note = ?
      WHERE id = ?`,
      [
        data.accuracy,
        data.notesPlayed,
        data.notesCorrect,
        data.tempoBpm || null,
        data.postSessionNote || null,
        sessionId
      ]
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
    
    this.run(`
      INSERT INTO note_events (
        session_id, event_type, expected_note, actual_note,
        velocity, delta_ms, position_in_scale
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        sessionId,
        event.eventType,
        event.expectedNote || null,
        event.actualNote,
        event.velocity,
        event.deltaMs || null,
        event.positionInScale || null
      ]
    );
  }

  // Scale operations
  getAllScales(): any[] {
    if (!this.db) throw new Error('Database not initialized');
    return this.query(`
      SELECT * FROM scales
      ORDER BY scale_type, num_sharps
    `);
  }

  getScalesByKey(keySignature: string): any[] {
    if (!this.db) throw new Error('Database not initialized');
    return this.query(`
      SELECT * FROM scales
      WHERE key_signature = ?`,
      [keySignature]
    );
  }

  // Progress tracking
  getProgress(userId: number, scaleId: number): any {
    if (!this.db) throw new Error('Database not initialized');
    return this.get(`
      SELECT * FROM progress
      WHERE user_id = ? AND scale_id = ?`,
      [userId, scaleId]
    );
  }

  updateProgress(userId: number, scaleId: number, data: any): void {
    if (!this.db) throw new Error('Database not initialized');
    
    // Upsert progress record
    this.run(`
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
        current_mastery_score = excluded.current_mastery_score`,
      [
        userId, scaleId,
        data.practiceTime || 0,
        data.accuracy || 0,
        data.tempo || 0,
        data.masteryScore || 0
      ]
    );
  }

  // Analytics
  getRecentSessions(userId: number, limit: number = 10): any[] {
    if (!this.db) throw new Error('Database not initialized');
    return this.query(`
      SELECT 
        s.*,
        sc.key_signature,
        sc.scale_type,
        sc.num_sharps
      FROM sessions s
      JOIN scales sc ON s.scale_id = sc.id
      WHERE s.user_id = ?
      ORDER BY s.started_at DESC
      LIMIT ?`,
      [userId, limit]
    );
  }

  getTroubleSpots(userId: number): any[] {
    if (!this.db) throw new Error('Database not initialized');
    return this.query(`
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
      LIMIT 20`,
      [userId]
    );
  }

  close(): void {
    if (this.db) {
      this.save();
      this.db.close();
      this.db = null;
    }
  }
}
