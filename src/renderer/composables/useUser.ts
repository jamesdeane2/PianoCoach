import { ref, computed } from 'vue';
import type { User, Progress } from '@shared/types';

export function useUser() {
  const currentUser = ref<User | null>(null);
  const userProgress = ref<Map<number, Progress>>(new Map());
  const practiceStreak = ref(0);

  const loadUser = async (userId: number = 1): Promise<void> => {
    try {
      // Get user from database
      const user = await window.electronAPI.db.get(
        'SELECT * FROM users WHERE id = ?',
        [userId]
      );

      if (user) {
        currentUser.value = user;
        
        // Calculate practice streak
        await calculatePracticeStreak(userId);
        
        // Load user progress
        await loadUserProgress(userId);
      } else {
        // Create default user if doesn't exist
        await createDefaultUser();
      }
    } catch (error) {
      console.error('Failed to load user:', error);
      // Create default user on error
      await createDefaultUser();
    }
  };

  const createDefaultUser = async (): Promise<void> => {
    try {
      const result = await window.electronAPI.db.run(
        `INSERT OR IGNORE INTO users (id, username, skill_level, preferences) 
         VALUES (1, 'default', 'intermediate', '{"theme": "dark"}')`
      );
      
      currentUser.value = {
        id: 1,
        username: 'default',
        created_at: new Date().toISOString(),
        skill_level: 'intermediate',
        preferences: { theme: 'dark' }
      };
    } catch (error) {
      console.error('Failed to create default user:', error);
    }
  };

  const calculatePracticeStreak = async (userId: number): Promise<void> => {
    try {
      // Get practice dates
      const sessions = await window.electronAPI.db.query(
        `SELECT DISTINCT DATE(started_at) as practice_date 
         FROM sessions 
         WHERE user_id = ? 
         ORDER BY practice_date DESC`,
        [userId]
      );

      if (sessions.length === 0) {
        practiceStreak.value = 0;
        return;
      }

      // Check for consecutive days
      let streak = 0;
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      for (let i = 0; i < sessions.length; i++) {
        const practiceDate = new Date(sessions[i].practice_date);
        practiceDate.setHours(0, 0, 0, 0);
        
        const expectedDate = new Date(today);
        expectedDate.setDate(expectedDate.getDate() - i);
        
        if (practiceDate.getTime() === expectedDate.getTime()) {
          streak++;
        } else if (i === 0 && practiceDate.getTime() === today.getTime() - 86400000) {
          // Yesterday - still counts
          streak++;
        } else {
          break;
        }
      }
      
      practiceStreak.value = streak;
    } catch (error) {
      console.error('Failed to calculate practice streak:', error);
      practiceStreak.value = 0;
    }
  };

  const loadUserProgress = async (userId: number): Promise<void> => {
    try {
      const progress = await window.electronAPI.db.query(
        'SELECT * FROM progress WHERE user_id = ?',
        [userId]
      );

      userProgress.value.clear();
      progress.forEach((p: Progress) => {
        userProgress.value.set(p.scale_id, p);
      });
    } catch (error) {
      console.error('Failed to load user progress:', error);
    }
  };

  const updateProgress = async (scaleId: number, data: {
    practiceTime: number;
    accuracy: number;
    tempo: number;
    masteryScore?: number;
  }): Promise<void> => {
    if (!currentUser.value) return;

    try {
      await window.electronAPI.progress.update(currentUser.value.id, scaleId, data);
      
      // Reload progress
      await loadUserProgress(currentUser.value.id);
    } catch (error) {
      console.error('Failed to update progress:', error);
    }
  };

  const getScaleProgress = (scaleId: number): Progress | undefined => {
    return userProgress.value.get(scaleId);
  };

  const getScaleMastery = (scaleId: number): number => {
    const progress = userProgress.value.get(scaleId);
    return progress?.current_mastery_score || 0;
  };

  const updateUserPreference = async (key: string, value: any): Promise<void> => {
    if (!currentUser.value) return;

    try {
      const preferences = { ...currentUser.value.preferences, [key]: value };
      
      await window.electronAPI.db.run(
        'UPDATE users SET preferences = ? WHERE id = ?',
        [JSON.stringify(preferences), currentUser.value.id]
      );
      
      currentUser.value.preferences = preferences;
    } catch (error) {
      console.error('Failed to update user preference:', error);
    }
  };

  const getUserPreference = (key: string, defaultValue: any = null): any => {
    return currentUser.value?.preferences[key] || defaultValue;
  };

  return {
    currentUser,
    practiceStreak,
    userProgress,
    loadUser,
    updateProgress,
    getScaleProgress,
    getScaleMastery,
    updateUserPreference,
    getUserPreference
  };
}
