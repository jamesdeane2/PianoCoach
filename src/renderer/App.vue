<template>
  <div class="h-screen flex flex-col bg-slate-900">
    <!-- Header -->
    <header class="bg-slate-800 shadow-lg px-6 py-4 flex items-center justify-between">
      <h1 class="text-2xl font-bold text-white">Piano Coach</h1>
      
      <!-- MIDI Status Indicator -->
      <div class="flex items-center gap-4">
        <div class="flex items-center gap-2">
          <span class="text-sm text-slate-400">MIDI:</span>
          <div 
            :class="['midi-indicator', midiConnected ? 'connected' : 'disconnected']"
            :title="midiConnected ? 'MIDI Connected' : 'No MIDI Device'"
          ></div>
        </div>
        
        <!-- User info -->
        <div class="text-sm text-slate-400">
          Practice Streak: <span class="text-blue-400 font-bold">{{ practiceStreak }}</span> days
        </div>
      </div>
    </header>

    <!-- Navigation Tabs -->
    <nav class="bg-slate-800 border-b border-slate-700 px-6 flex gap-2">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        @click="activeTab = tab.id"
        :class="['nav-tab', { active: activeTab === tab.id }]"
      >
        {{ tab.label }}
      </button>
    </nav>

    <!-- Main Content Area -->
    <main class="flex-1 overflow-auto p-6">
      <transition name="fade" mode="out-in">
        <component :is="currentTabComponent" />
      </transition>
    </main>

    <!-- Footer Status Bar -->
    <footer class="bg-slate-800 px-6 py-2 flex items-center justify-between text-sm text-slate-400">
      <div>Session: {{ sessionTime }}</div>
      <div>{{ statusMessage }}</div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import PracticeView from './views/PracticeView.vue';
import CircleOfFifthsView from './views/CircleOfFifthsView.vue';
import ProgressView from './views/ProgressView.vue';
import SettingsView from './views/SettingsView.vue';
import { useMidi } from './composables/useMidi';
import { useSession } from './composables/useSession';
import { useUser } from './composables/useUser';
import { useNavigation } from './composables/useNavigation';

// Composables
const { midiConnected, initializeMidi } = useMidi();
const { sessionTime, startSession, endSession } = useSession();
const { practiceStreak, loadUser } = useUser();
const { activeTab } = useNavigation();

// Navigation
const tabs = [
  { id: 'circle', label: 'Select Scale' },
  { id: 'practice', label: 'Practice' },
  { id: 'progress', label: 'Progress' },
  { id: 'settings', label: 'Settings' }
];
const statusMessage = ref('Ready to practice');

// Dynamic component loading
const currentTabComponent = computed(() => {
  switch (activeTab.value) {
    case 'circle': return CircleOfFifthsView;
    case 'practice': return PracticeView;
    case 'progress': return ProgressView;
    case 'settings': return SettingsView;
    default: return CircleOfFifthsView;
  }
});

// Lifecycle
onMounted(async () => {
  await loadUser();
  await initializeMidi();
  
  // Check if we have scales in the database
  try {
    const scales = await window.electronAPI.scales.getAll();
    console.log(`Loaded ${scales.length} scales from database`);
  } catch (error) {
    console.error('Failed to load scales:', error);
    statusMessage.value = 'Error loading scales';
  }
});

onUnmounted(() => {
  // Clean up any active session
  if (sessionTime.value !== '00:00') {
    endSession();
  }
});
</script>

<style scoped>
/* Fade transition */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
