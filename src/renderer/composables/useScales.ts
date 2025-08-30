import { ref, computed } from 'vue';
import type { Scale } from '@shared/types';

export function useScales() {
  const scales = ref<Scale[]>([]);
  const selectedScale = ref<Scale | null>(null);
  const scaleStats = ref<Map<number, { practiceCount: number; lastPracticed: string }>>(new Map());

  const loadScales = async (): Promise<void> => {
    try {
      const allScales = await window.electronAPI.scales.getAll();
      scales.value = allScales;
      
      // Load practice stats for each scale
      await loadScaleStats();
    } catch (error) {
      console.error('Failed to load scales:', error);
    }
  };

  const loadScaleStats = async (): Promise<void> => {
    try {
      const stats = await window.electronAPI.db.query(`
        SELECT 
          scale_id,
          COUNT(*) as practice_count,
          MAX(started_at) as last_practiced
        FROM sessions
        GROUP BY scale_id
      `);
      
      scaleStats.value.clear();
      stats.forEach((stat: any) => {
        scaleStats.value.set(stat.scale_id, {
          practiceCount: stat.practice_count,
          lastPracticed: stat.last_practiced
        });
      });
    } catch (error) {
      console.error('Failed to load scale stats:', error);
    }
  };

  const selectScale = async (keySignature: string): Promise<void> => {
    try {
      const matchingScales = await window.electronAPI.scales.getByKey(keySignature);
      if (matchingScales.length > 0) {
        selectedScale.value = matchingScales[0];
      }
    } catch (error) {
      console.error('Failed to select scale:', error);
    }
  };

  const getScaleById = (id: number): Scale | undefined => {
    return scales.value.find(s => s.id === id);
  };

  const getScalePracticeCount = (key: { name: string; isMinor: boolean }): number => {
    // Find the scale that matches this key
    const scale = scales.value.find(s => 
      s.key_signature === key.name && 
      (key.isMinor ? s.scale_type.includes('minor') : s.scale_type === 'major')
    );
    
    if (!scale) return 0;
    
    const stats = scaleStats.value.get(scale.id);
    return stats?.practiceCount || 0;
  };

  const getScaleNotes = (scale: Scale, octaves: number = 1, startingOctave: number = 4): number[] => {
    const notes: number[] = [];
    const startNote = (startingOctave * 12) + (scale.root_note % 12);
    
    // Parse intervals from JSON string if needed
    const intervals = typeof scale.intervals === 'string' 
      ? JSON.parse(scale.intervals) 
      : scale.intervals;
    
    // Generate notes for specified octaves
    let currentNote = startNote;
    notes.push(currentNote);
    
    for (let octave = 0; octave < octaves; octave++) {
      for (const interval of intervals) {
        currentNote += interval;
        notes.push(currentNote);
      }
    }
    
    return notes;
  };

  const generateScalePattern = (scale: Scale, direction: 'ascending' | 'descending' | 'both'): number[] => {
    const baseNotes = getScaleNotes(scale);
    
    switch (direction) {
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

  return {
    scales,
    selectedScale,
    scaleStats,
    loadScales,
    selectScale,
    getScaleById,
    getScalePracticeCount,
    getScaleNotes,
    generateScalePattern
  };
}
