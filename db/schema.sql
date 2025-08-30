-- Piano Coach Database Schema
-- SQLite database for tracking piano scale practice

-- Users table for future multi-profile support
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    skill_level TEXT CHECK(skill_level IN ('beginner', 'intermediate', 'advanced')),
    preferences JSON
);

-- Scales reference table - populate with all scales
CREATE TABLE IF NOT EXISTS scales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    root_note INTEGER NOT NULL,
    scale_type TEXT NOT NULL,
    key_signature TEXT NOT NULL,
    num_sharps INTEGER,
    notes JSON,
    intervals JSON,
    UNIQUE(root_note, scale_type)
);

-- Practice sessions
CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    scale_id INTEGER NOT NULL,
    
    -- Practice parameters
    hands TEXT DEFAULT 'right' CHECK(hands IN ('right', 'left', 'both', 'alternating')),
    direction TEXT DEFAULT 'ascending' CHECK(direction IN ('ascending', 'descending', 'both')),
    octaves REAL DEFAULT 1.0,
    starting_octave INTEGER DEFAULT 4,
    
    -- Timing
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ended_at TIMESTAMP,
    duration_seconds INTEGER,
    tempo_bpm INTEGER,
    
    -- Results
    accuracy REAL,
    notes_played INTEGER,
    notes_correct INTEGER,
    
    -- Context
    mode TEXT CHECK(mode IN ('practice', 'test', 'sight_read')),
    used_metronome BOOLEAN DEFAULT 0,
    showed_notes BOOLEAN DEFAULT 1,
    showed_fingering BOOLEAN DEFAULT 0,
    rhythm_pattern TEXT DEFAULT 'straight',
    articulation TEXT DEFAULT 'legato',
    
    -- Session context
    time_of_day TEXT GENERATED ALWAYS AS (
        CASE 
            WHEN CAST(strftime('%H', started_at) AS INTEGER) < 12 THEN 'morning'
            WHEN CAST(strftime('%H', started_at) AS INTEGER) < 17 THEN 'afternoon'
            ELSE 'evening'
        END
    ) STORED,
    days_since_last_practice INTEGER,
    pre_session_note TEXT,
    post_session_note TEXT,
    interrupted BOOLEAN DEFAULT 0,
    interruption_reason TEXT,
    valid_for_analysis BOOLEAN DEFAULT 1,
    
    metadata JSON,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(scale_id) REFERENCES scales(id)
);

-- Individual note events for deep analysis
CREATE TABLE IF NOT EXISTS note_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL,
    event_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    event_type TEXT CHECK(event_type IN ('note_on', 'note_off')),
    expected_note INTEGER,
    actual_note INTEGER,
    velocity INTEGER,
    delta_ms INTEGER,
    position_in_scale INTEGER,
    hand TEXT CHECK(hand IN ('R', 'L', NULL)),
    error_type_id INTEGER,
    error_semitones INTEGER,
    error_ms INTEGER,
    FOREIGN KEY(session_id) REFERENCES sessions(id),
    FOREIGN KEY(error_type_id) REFERENCES error_types(id)
);

-- Error types reference
CREATE TABLE IF NOT EXISTS error_types (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    description TEXT
);

-- Progress tracking
CREATE TABLE IF NOT EXISTS progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    scale_id INTEGER NOT NULL,
    first_attempted DATE,
    last_practiced DATE,
    total_attempts INTEGER DEFAULT 0,
    total_practice_time_seconds INTEGER DEFAULT 0,
    best_accuracy REAL DEFAULT 0,
    best_tempo INTEGER DEFAULT 0,
    current_mastery_score REAL DEFAULT 0,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(scale_id) REFERENCES scales(id),
    UNIQUE(user_id, scale_id)
);

-- Analysis cache
CREATE TABLE IF NOT EXISTS insights (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    insight_type TEXT,
    data JSON,
    expires_at TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
);

-- Scale relationships for smart recommendations
CREATE TABLE IF NOT EXISTS scale_relationships (
    scale_id_1 INTEGER NOT NULL,
    scale_id_2 INTEGER NOT NULL,
    relationship TEXT,
    shared_notes INTEGER,
    difficulty_delta INTEGER,
    PRIMARY KEY(scale_id_1, scale_id_2),
    FOREIGN KEY(scale_id_1) REFERENCES scales(id),
    FOREIGN KEY(scale_id_2) REFERENCES scales(id)
);

-- Milestones/achievements
CREATE TABLE IF NOT EXISTS milestones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    milestone_type TEXT,
    achieved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    data JSON,
    FOREIGN KEY(user_id) REFERENCES users(id)
);

-- Session recordings (MIDI files)
CREATE TABLE IF NOT EXISTS session_recordings (
    session_id INTEGER PRIMARY KEY,
    midi_file_path TEXT,
    file_size_kb INTEGER,
    FOREIGN KEY(session_id) REFERENCES sessions(id)
);

-- Practice patterns for analysis
CREATE TABLE IF NOT EXISTS practice_patterns (
    user_id INTEGER NOT NULL,
    date DATE NOT NULL,
    hour_of_day INTEGER NOT NULL,
    day_of_week INTEGER NOT NULL,
    session_count INTEGER DEFAULT 0,
    total_minutes INTEGER DEFAULT 0,
    avg_accuracy REAL,
    PRIMARY KEY(user_id, date, hour_of_day),
    FOREIGN KEY(user_id) REFERENCES users(id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_sessions_user_date ON sessions(user_id, started_at);
CREATE INDEX IF NOT EXISTS idx_note_events_session ON note_events(session_id, position_in_scale);
CREATE INDEX IF NOT EXISTS idx_progress_mastery ON progress(user_id, current_mastery_score);

-- Views for easy analysis
CREATE VIEW IF NOT EXISTS recent_activity AS
SELECT 
    s.started_at,
    sc.key_signature,
    sc.scale_type,
    s.accuracy,
    s.tempo_bpm,
    s.duration_seconds
FROM sessions s
JOIN scales sc ON s.scale_id = sc.id
ORDER BY s.started_at DESC
LIMIT 100;

CREATE VIEW IF NOT EXISTS trouble_spots AS
SELECT 
    sc.key_signature,
    sc.scale_type,
    ne.position_in_scale,
    COUNT(*) as error_count,
    AVG(ne.delta_ms) as avg_hesitation_ms
FROM note_events ne
JOIN sessions s ON ne.session_id = s.id
JOIN scales sc ON s.scale_id = sc.id
WHERE ne.expected_note != ne.actual_note
GROUP BY sc.id, ne.position_in_scale
HAVING error_count > 3
ORDER BY error_count DESC;
