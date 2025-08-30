-- Seed data for Piano Coach
-- Populate reference tables with initial data

-- Insert default user
INSERT OR IGNORE INTO users (id, username, skill_level, preferences) 
VALUES (1, 'default', 'intermediate', '{"theme": "light"}');

-- Insert error types
INSERT OR IGNORE INTO error_types (name, description) VALUES
('wrong_note', 'Played incorrect note'),
('missed_note', 'Failed to play expected note'),
('extra_note', 'Played additional unexpected note'),
('timing_early', 'Note played too early'),
('timing_late', 'Note played too late'),
('wrong_octave', 'Correct note but wrong octave');

-- Insert major scales (C Major through B Major)
-- Using C4 (60) as the reference middle C
INSERT OR IGNORE INTO scales (root_note, scale_type, key_signature, num_sharps, notes, intervals) VALUES
-- No sharps/flats
(60, 'major', 'C', 0, '[60, 62, 64, 65, 67, 69, 71, 72]', '[2, 2, 1, 2, 2, 2, 1]'),

-- Sharp keys
(67, 'major', 'G', 1, '[67, 69, 71, 72, 74, 76, 78, 79]', '[2, 2, 1, 2, 2, 2, 1]'),
(62, 'major', 'D', 2, '[62, 64, 66, 67, 69, 71, 73, 74]', '[2, 2, 1, 2, 2, 2, 1]'),
(69, 'major', 'A', 3, '[69, 71, 73, 74, 76, 78, 80, 81]', '[2, 2, 1, 2, 2, 2, 1]'),
(64, 'major', 'E', 4, '[64, 66, 68, 69, 71, 73, 75, 76]', '[2, 2, 1, 2, 2, 2, 1]'),
(71, 'major', 'B', 5, '[71, 73, 75, 76, 78, 80, 82, 83]', '[2, 2, 1, 2, 2, 2, 1]'),
(66, 'major', 'F#', 6, '[66, 68, 70, 71, 73, 75, 77, 78]', '[2, 2, 1, 2, 2, 2, 1]'),
(61, 'major', 'C#', 7, '[61, 63, 65, 66, 68, 70, 72, 73]', '[2, 2, 1, 2, 2, 2, 1]'),

-- Flat keys
(65, 'major', 'F', -1, '[65, 67, 69, 70, 72, 74, 76, 77]', '[2, 2, 1, 2, 2, 2, 1]'),
(70, 'major', 'Bb', -2, '[70, 72, 74, 75, 77, 79, 81, 82]', '[2, 2, 1, 2, 2, 2, 1]'),
(63, 'major', 'Eb', -3, '[63, 65, 67, 68, 70, 72, 74, 75]', '[2, 2, 1, 2, 2, 2, 1]'),
(68, 'major', 'Ab', -4, '[68, 70, 72, 73, 75, 77, 79, 80]', '[2, 2, 1, 2, 2, 2, 1]'),
(61, 'major', 'Db', -5, '[61, 63, 65, 66, 68, 70, 72, 73]', '[2, 2, 1, 2, 2, 2, 1]'),
(66, 'major', 'Gb', -6, '[66, 68, 70, 71, 73, 75, 77, 78]', '[2, 2, 1, 2, 2, 2, 1]'),
(59, 'major', 'Cb', -7, '[59, 61, 63, 64, 66, 68, 70, 71]', '[2, 2, 1, 2, 2, 2, 1]'),

-- Natural minor scales (A minor through G# minor)
(57, 'natural_minor', 'Am', 0, '[57, 59, 60, 62, 64, 65, 67, 69]', '[2, 1, 2, 2, 1, 2, 2]'),
(64, 'natural_minor', 'Em', 1, '[64, 66, 67, 69, 71, 72, 74, 76]', '[2, 1, 2, 2, 1, 2, 2]'),
(71, 'natural_minor', 'Bm', 2, '[71, 73, 74, 76, 78, 79, 81, 83]', '[2, 1, 2, 2, 1, 2, 2]'),
(66, 'natural_minor', 'F#m', 3, '[66, 68, 69, 71, 73, 74, 76, 78]', '[2, 1, 2, 2, 1, 2, 2]'),
(61, 'natural_minor', 'C#m', 4, '[61, 63, 64, 66, 68, 69, 71, 73]', '[2, 1, 2, 2, 1, 2, 2]'),
(68, 'natural_minor', 'G#m', 5, '[68, 70, 71, 73, 75, 76, 78, 80]', '[2, 1, 2, 2, 1, 2, 2]'),
(63, 'natural_minor', 'D#m', 6, '[63, 65, 66, 68, 70, 71, 73, 75]', '[2, 1, 2, 2, 1, 2, 2]'),
(58, 'natural_minor', 'A#m', 7, '[58, 60, 61, 63, 65, 66, 68, 70]', '[2, 1, 2, 2, 1, 2, 2]'),

(62, 'natural_minor', 'Dm', -1, '[62, 64, 65, 67, 69, 70, 72, 74]', '[2, 1, 2, 2, 1, 2, 2]'),
(67, 'natural_minor', 'Gm', -2, '[67, 69, 70, 72, 74, 75, 77, 79]', '[2, 1, 2, 2, 1, 2, 2]'),
(60, 'natural_minor', 'Cm', -3, '[60, 62, 63, 65, 67, 68, 70, 72]', '[2, 1, 2, 2, 1, 2, 2]'),
(65, 'natural_minor', 'Fm', -4, '[65, 67, 68, 70, 72, 73, 75, 77]', '[2, 1, 2, 2, 1, 2, 2]'),
(70, 'natural_minor', 'Bbm', -5, '[70, 72, 73, 75, 77, 78, 80, 82]', '[2, 1, 2, 2, 1, 2, 2]'),
(63, 'natural_minor', 'Ebm', -6, '[63, 65, 66, 68, 70, 71, 73, 75]', '[2, 1, 2, 2, 1, 2, 2]'),
(68, 'natural_minor', 'Abm', -7, '[68, 70, 71, 73, 75, 76, 78, 80]', '[2, 1, 2, 2, 1, 2, 2]');

-- Add some common modes and other scales for C root only (can be transposed later)
INSERT OR IGNORE INTO scales (root_note, scale_type, key_signature, num_sharps, notes, intervals) VALUES
(60, 'harmonic_minor', 'Cm_harmonic', -3, '[60, 62, 63, 65, 67, 68, 71, 72]', '[2, 1, 2, 2, 1, 3, 1]'),
(60, 'melodic_minor', 'Cm_melodic', -3, '[60, 62, 63, 65, 67, 69, 71, 72]', '[2, 1, 2, 2, 2, 2, 1]'),
(60, 'dorian', 'C_dorian', -2, '[60, 62, 63, 65, 67, 69, 70, 72]', '[2, 1, 2, 2, 2, 1, 2]'),
(60, 'phrygian', 'C_phrygian', -4, '[60, 61, 63, 65, 67, 68, 70, 72]', '[1, 2, 2, 2, 1, 2, 2]'),
(60, 'lydian', 'C_lydian', 1, '[60, 62, 64, 66, 67, 69, 71, 72]', '[2, 2, 2, 1, 2, 2, 1]'),
(60, 'mixolydian', 'C_mixolydian', -1, '[60, 62, 64, 65, 67, 69, 70, 72]', '[2, 2, 1, 2, 2, 1, 2]'),
(60, 'locrian', 'C_locrian', -5, '[60, 61, 63, 65, 66, 68, 70, 72]', '[1, 2, 2, 1, 2, 2, 2]');

-- Set up scale relationships (just a few examples)
INSERT OR IGNORE INTO scale_relationships (scale_id_1, scale_id_2, relationship, shared_notes, difficulty_delta) 
SELECT 
    s1.id, s2.id, 'relative', 7, 0
FROM scales s1, scales s2
WHERE s1.scale_type = 'major' AND s2.scale_type = 'natural_minor'
    AND s1.num_sharps = s2.num_sharps;
