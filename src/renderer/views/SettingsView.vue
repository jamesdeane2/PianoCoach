<template>
  <div class="animate-fade-in">
    <h2 class="text-3xl font-bold mb-8">Settings</h2>
    
    <div class="max-w-2xl mx-auto space-y-6">
      <!-- MIDI Settings -->
      <div class="card">
        <h3 class="text-xl font-bold mb-4">MIDI Device</h3>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2">Select MIDI Input</label>
            <select v-model="selectedMidiDevice" class="input-field w-full">
              <option value="">No device</option>
              <option v-for="device in midiDevices" :key="device.id" :value="device.id">
                {{ device.name }}
              </option>
            </select>
          </div>
        </div>
      </div>
      
      <!-- Display Settings -->
      <div class="card">
        <h3 class="text-xl font-bold mb-4">Display Preferences</h3>
        <div class="space-y-4">
          <label class="flex items-center gap-3">
            <input type="checkbox" v-model="showNoteNames" class="w-5 h-5">
            <span>Show note names on sheet music</span>
          </label>
          <label class="flex items-center gap-3">
            <input type="checkbox" v-model="showFingering" class="w-5 h-5">
            <span>Show suggested fingering</span>
          </label>
          <label class="flex items-center gap-3">
            <input type="checkbox" v-model="showKeySignature" class="w-5 h-5">
            <span>Always display key signature</span>
          </label>
        </div>
      </div>
      
      <!-- Practice Settings -->
      <div class="card">
        <h3 class="text-xl font-bold mb-4">Practice Defaults</h3>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2">Default Tempo (BPM)</label>
            <input 
              type="number" 
              v-model="defaultTempo" 
              min="40" 
              max="200" 
              class="input-field w-32"
            >
          </div>
          
          <div>
            <label class="block text-sm font-medium mb-2">Default Octaves</label>
            <div class="radio-group">
              <label class="radio-option" :class="{ selected: defaultOctaves === 1 }">
                <input type="radio" v-model="defaultOctaves" :value="1" class="sr-only">
                <span>1 Octave</span>
              </label>
              <label class="radio-option" :class="{ selected: defaultOctaves === 2 }">
                <input type="radio" v-model="defaultOctaves" :value="2" class="sr-only">
                <span>2 Octaves</span>
              </label>
            </div>
          </div>
          
          <div>
            <label class="block text-sm font-medium mb-2">Skill Level</label>
            <div class="radio-group">
              <label class="radio-option" :class="{ selected: skillLevel === 'beginner' }">
                <input type="radio" v-model="skillLevel" value="beginner" class="sr-only">
                <span>Beginner</span>
              </label>
              <label class="radio-option" :class="{ selected: skillLevel === 'intermediate' }">
                <input type="radio" v-model="skillLevel" value="intermediate" class="sr-only">
                <span>Intermediate</span>
              </label>
              <label class="radio-option" :class="{ selected: skillLevel === 'advanced' }">
                <input type="radio" v-model="skillLevel" value="advanced" class="sr-only">
                <span>Advanced</span>
              </label>
            </div>
          </div>
        </div>
      </div>
      
      <button @click="saveSettings" class="btn-primary w-full">
        Save Settings
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useMidi } from '../composables/useMidi';
import { useUser } from '../composables/useUser';

const { getAvailableDevices, selectDevice } = useMidi();
const { getUserPreference, updateUserPreference } = useUser();

const midiDevices = ref<any[]>([]);
const selectedMidiDevice = ref('');

const showNoteNames = ref(true);
const showFingering = ref(true);
const showKeySignature = ref(true);
const defaultTempo = ref(80);
const defaultOctaves = ref(1);
const skillLevel = ref<'beginner' | 'intermediate' | 'advanced'>('intermediate');

onMounted(() => {
  // Load MIDI devices
  midiDevices.value = getAvailableDevices();
  
  // Load user preferences
  showNoteNames.value = getUserPreference('showNoteNames', true);
  showFingering.value = getUserPreference('showFingering', true);
  showKeySignature.value = getUserPreference('showKeySignature', true);
  defaultTempo.value = getUserPreference('defaultTempo', 80);
  defaultOctaves.value = getUserPreference('defaultOctaves', 1);
  skillLevel.value = getUserPreference('skillLevel', 'intermediate');
});

const saveSettings = async () => {
  // Save all preferences
  await updateUserPreference('showNoteNames', showNoteNames.value);
  await updateUserPreference('showFingering', showFingering.value);
  await updateUserPreference('showKeySignature', showKeySignature.value);
  await updateUserPreference('defaultTempo', defaultTempo.value);
  await updateUserPreference('defaultOctaves', defaultOctaves.value);
  await updateUserPreference('skillLevel', skillLevel.value);
  
  // Update MIDI device if changed
  if (selectedMidiDevice.value) {
    selectDevice(selectedMidiDevice.value);
  }
  
  console.log('Settings saved');
};
</script>
