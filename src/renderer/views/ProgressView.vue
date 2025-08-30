<template>
  <div class="animate-fade-in">
    <h2 class="text-3xl font-bold mb-8">Your Progress</h2>
    
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div class="card">
        <h3 class="text-xl font-bold mb-4">Practice Statistics</h3>
        <div class="space-y-4">
          <div class="stat-card">
            <div class="stat-value">{{ totalSessions }}</div>
            <div class="stat-label">Total Sessions</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ totalPracticeTime }}</div>
            <div class="stat-label">Practice Time</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ averageAccuracy }}%</div>
            <div class="stat-label">Average Accuracy</div>
          </div>
        </div>
      </div>
      
      <div class="card">
        <h3 class="text-xl font-bold mb-4">Recent Sessions</h3>
        <div class="space-y-2 max-h-96 overflow-y-auto">
          <div v-for="session in recentSessions" :key="session.id" class="bg-slate-700 rounded p-3">
            <div class="flex justify-between items-center">
              <span class="font-medium">{{ session.key_signature }} {{ session.scale_type }}</span>
              <span class="text-sm text-slate-400">{{ formatDate(session.started_at) }}</span>
            </div>
            <div class="flex gap-4 mt-2 text-sm">
              <span>Accuracy: {{ Math.round(session.accuracy * 100) }}%</span>
              <span>Duration: {{ session.duration_seconds }}s</span>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <div class="card mt-6">
      <h3 class="text-xl font-bold mb-4">Trouble Spots</h3>
      <p class="text-slate-400">Analysis of common mistakes will appear here</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useUser } from '../composables/useUser';

const { currentUser } = useUser();

const totalSessions = ref(0);
const totalPracticeTime = ref('0h 0m');
const averageAccuracy = ref(0);
const recentSessions = ref<any[]>([]);

const formatDate = (dateStr: string): string => {
  const date = new Date(dateStr);
  return date.toLocaleDateString();
};

onMounted(async () => {
  if (!currentUser.value) return;
  
  // Load analytics
  try {
    const sessions = await window.electronAPI.analytics.getRecentSessions(currentUser.value.id, 20);
    recentSessions.value = sessions;
    
    // Calculate stats
    totalSessions.value = sessions.length;
    
    const totalSeconds = sessions.reduce((sum, s) => sum + (s.duration_seconds || 0), 0);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    totalPracticeTime.value = `${hours}h ${minutes}m`;
    
    const avgAcc = sessions.reduce((sum, s) => sum + (s.accuracy || 0), 0) / sessions.length;
    averageAccuracy.value = Math.round(avgAcc * 100);
  } catch (error) {
    console.error('Failed to load analytics:', error);
  }
});
</script>
