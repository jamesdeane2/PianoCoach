-- Piano Coach Database Schema
-- SQLite database for tracking piano scale practice

-- Users table (single-user app — default user auto-created on init)
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    skill_level TEXT CHECK(skill_level IN ('beginner', 'intermediate', 'advanced')),
    preferences JSON
);

-- Scales reference table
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
    hands TEXT DEFAULT 'right' CHECK(hands IN ('right', 'left', 'both', 'alternating')),
    direction TEXT DEFAULT 'ascending' CHECK(direction IN ('ascending', 'descending', 'both')),
    octaves REAL DEFAULT 1.0,
    starting_octave INTEGER DEFAULT 4,
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ended_at TIMESTAMP,
    duration_seconds INTEGER,
    tempo_bpm INTEGER,
    accuracy REAL,
    notes_played INTEGER,
    notes_correct INTEGER,
    mode TEXT CHECK(mode IN ('practice', 'test', 'sight_read')),
    used_metronome BOOLEAN DEFAULT 0,
    showed_notes BOOLEAN DEFAULT 1,
    showed_fingering BOOLEAN DEFAULT 0,
    post_session_note TEXT,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(scale_id) REFERENCES scales(id)
);

-- Individual note events for analysis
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
    FOREIGN KEY(session_id) REFERENCES sessions(id)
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
