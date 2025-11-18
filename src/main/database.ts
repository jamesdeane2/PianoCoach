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
      // Initialize sql.js - try multiple paths for the wasm file
      this.SQL = await initSqlJs({
        locateFile: (file: string) => {
          // Try production path first
          const prodPath = join(process.resourcesPath || '', 'node_modules/sql.js/dist/', file);
          if (existsSync(prodPath)) {
            return prodPath;
          }
          // Fall back to dev path
          return join(__dirname, '../../node_modules/sql.js/dist/', file);
        }
      });

      // Load existing database or create new one
      if (existsSync(this.dbPath)) {
        const buffer = readFileSync(this.dbPath);
        this.db = new this.SQL.Database(buffer);
        console.log('Loaded existing database at:', this.dbPath);
      } else {
        console.log('Creating new database...');
        this.db = new this.SQL.Database();

        // Try to load schema from file
        let schema = '';
        let seed = '';

        // Try multiple paths for schema
        const schemaPaths = [
          join(__dirname, '../../db/schema.sql'),
          join(process.resourcesPath || '', 'db/schema.sql'),
          join(__dirname, '../../../db/schema.sql')
        ];

        for (const schemaPath of schemaPaths) {
          if (existsSync(schemaPath)) {
            schema = readFileSync(schemaPath, 'utf-8');
            console.log('Loaded schema from:', schemaPath);
            break;
          }
        }

        if (schema) {
          this.db.exec(schema);
        } else {
          console.warn('Schema file not found, database may not be fully initialized');
        }

        // Try to load seed data
        const seedPaths = [
          join(__dirname, '../../db/seed.sql'),
          join(process.resourcesPath || '', 'db/seed.sql'),
          join(__dirname, '../../../db/seed.sql')
        ];

        for (const seedPath of seedPaths) {
          if (existsSync(seedPath)) {
            seed = readFileSync(seedPath, 'utf-8');
            console.log('Loaded seed data from:', seedPath);
            break;
          }
        }

        if (seed) {
          this.db.exec(seed);
        } else {
          console.warn('Seed file not found, database will have no initial data');
        }

        // Save the database
        this.save();
      }

      console.log('Database initialized successfully at:', this.dbPath);
    } catch (error) {
      console.error('Failed to initialize database:', error);
      // Create a simple in-memory database as fallback
      try {
        this.SQL = await initSqlJs();
        this.db = new this.SQL.Database();
        console.log('Fallback to in-memory database');
      } catch (fallbackError) {
        console.error('Failed to create fallback database:', fallbackError);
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

    // Upsert progress record first
    this.run(`
      INSERT INTO progress (
        user_id, scale_id, first_attempted, last_practiced,
        total_attempts, total_practice_time_seconds,
        best_accuracy, best_tempo, current_mastery_score
      ) VALUES (?, ?, date('now'), date('now'), 1, ?, ?, ?, 0)
      ON CONFLICT(user_id, scale_id) DO UPDATE SET
        last_practiced = date('now'),
        total_attempts = total_attempts + 1,
        total_practice_time_seconds = total_practice_time_seconds + excluded.total_practice_time_seconds,
        best_accuracy = MAX(best_accuracy, excluded.best_accuracy),
        best_tempo = MAX(best_tempo, excluded.best_tempo)`,
      [
        userId, scaleId,
        data.practiceTime || 0,
        data.accuracy || 0,
        data.tempo || 0
      ]
    );

    // Calculate and update mastery score
    const masteryScore = this.calculateMasteryScore(userId, scaleId);
    this.run(`
      UPDATE progress
      SET current_mastery_score = ?
      WHERE user_id = ? AND scale_id = ?`,
      [masteryScore, userId, scaleId]
    );
  }

  // Calculate mastery score for a scale
  calculateMasteryScore(userId: number, scaleId: number): number {
    if (!this.db) throw new Error('Database not initialized');

    // Get recent sessions for this scale (last 10)
    const recentSessions = this.query(`
      SELECT accuracy, tempo_bpm, started_at
      FROM sessions
      WHERE user_id = ? AND scale_id = ?
      ORDER BY started_at DESC
      LIMIT 10`,
      [userId, scaleId]
    );

    if (recentSessions.length === 0) return 0;

    // Get progress data
    const progress = this.get(`
      SELECT total_attempts, best_accuracy, best_tempo,
             julianday('now') - julianday(last_practiced) as days_since
      FROM progress
      WHERE user_id = ? AND scale_id = ?`,
      [userId, scaleId]
    );

    if (!progress) return 0;

    // Calculate components of mastery score

    // 1. Accuracy component (40% weight) - average of recent sessions
    const avgAccuracy = recentSessions.reduce((sum: number, s: any) =>
      sum + (s.accuracy || 0), 0) / recentSessions.length;
    const accuracyScore = avgAccuracy;

    // 2. Consistency component (30% weight) - based on number of attempts
    const consistencyScore = Math.min(progress.total_attempts / 20, 1.0);

    // 3. Tempo component (20% weight) - reaching target tempo (120 BPM for intermediate)
    const targetTempo = 120;
    const tempoScore = Math.min((progress.best_tempo || 0) / targetTempo, 1.0);

    // 4. Recency component (10% weight) - decay if not practiced recently
    const daysSince = progress.days_since || 0;
    const recencyScore = Math.max(1.0 - (daysSince / 30), 0);

    // Calculate weighted average
    const masteryScore = (
      accuracyScore * 0.4 +
      consistencyScore * 0.3 +
      tempoScore * 0.2 +
      recencyScore * 0.1
    );

    return Math.max(0, Math.min(1, masteryScore));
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
