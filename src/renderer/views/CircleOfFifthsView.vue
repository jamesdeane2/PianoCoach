<template>
  <div class="flex flex-col items-center animate-fade-in">
    <h2 class="text-3xl font-bold mb-8">Select a Key to Practice</h2>

    <!-- Circle of Fifths SVG -->
    <div class="relative">
      <svg
        :width="svgSize"
        :height="svgSize"
        class="drop-shadow-2xl"
        @mouseleave="hoveredKey = null"
      >
        <!-- Background circle -->
        <circle
          :cx="centerX"
          :cy="centerY"
          :r="outerRadius + 20"
          fill="#1e293b"
          stroke="#334155"
          stroke-width="2"
        />

        <!-- Major keys (outer circle) -->
        <g v-for="key in majorKeys" :key="key.name">
          <circle
            :cx="key.x"
            :cy="key.y"
            :r="keyRadius"
            :fill="getKeyColor(key)"
            stroke="#e2e8f0"
            stroke-width="2"
            class="circle-key cursor-pointer transition-all"
            :class="{ 'selected': selectedKey?.name === key.name }"
            @click="selectKey(key)"
            @mouseenter="hoveredKey = key"
          />
          <text
            :x="key.x"
            :y="key.y + 5"
            text-anchor="middle"
            font-size="20"
            font-weight="bold"
            fill="white"
            pointer-events="none"
          >
            {{ key.name }}
          </text>
        </g>

        <!-- Minor keys (inner circle) -->
        <g v-for="key in minorKeys" :key="key.name">
          <circle
            :cx="key.x"
            :cy="key.y"
            :r="keyRadius * 0.8"
            :fill="getKeyColor(key)"
            stroke="#94a3b8"
            stroke-width="2"
            class="circle-key cursor-pointer transition-all"
            :class="{ 'selected': selectedKey?.name === key.name }"
            @click="selectKey(key)"
            @mouseenter="hoveredKey = key"
          />
          <text
            :x="key.x"
            :y="key.y + 4"
            text-anchor="middle"
            font-size="16"
            fill="white"
            pointer-events="none"
          >
            {{ key.name }}
          </text>
        </g>

        <!-- Center label -->
        <text
          :x="centerX"
          :y="centerY - 10"
          text-anchor="middle"
          font-size="14"
          fill="#94a3b8"
        >
          Major
        </text>
        <text
          :x="centerX"
          :y="centerY + 10"
          text-anchor="middle"
          font-size="14"
          fill="#64748b"
        >
          minor
        </text>
      </svg>

      <!-- Tooltip -->
      <transition name="fade">
        <div
          v-if="hoveredKey"
          class="absolute bg-slate-700 text-white px-3 py-2 rounded-lg shadow-lg pointer-events-none"
          :style="tooltipStyle"
        >
          <div class="font-bold">{{ hoveredKey.name }}</div>
          <div class="text-sm text-slate-300">
            {{ hoveredKey.sharps > 0 ? `${hoveredKey.sharps} sharp${hoveredKey.sharps > 1 ? 's' : ''}` :
               hoveredKey.sharps < 0 ? `${Math.abs(hoveredKey.sharps)} flat${Math.abs(hoveredKey.sharps) > 1 ? 's' : ''}` :
               'No sharps or flats' }}
          </div>
          <div v-if="getKeyMastery(hoveredKey) > 0" class="text-sm text-blue-400">
            Mastery: {{ Math.round(getKeyMastery(hoveredKey) * 100) }}%
          </div>
        </div>
      </transition>
    </div>

    <!-- Selected Key Info -->
    <transition name="fade">
      <div v-if="selectedKey" class="card mt-8 w-full max-w-2xl">
        <h3 class="text-xl font-bold mb-4">{{ selectedKey.name }} {{ selectedKey.isMinor ? 'Minor' : 'Major' }}</h3>

        <div class="grid grid-cols-2 gap-4 mb-6">
          <div class="stat-card">
            <div class="stat-value">{{ Math.abs(selectedKey.sharps) }}</div>
            <div class="stat-label">{{ selectedKey.sharps > 0 ? 'Sharps' : selectedKey.sharps < 0 ? 'Flats' : 'Accidentals' }}</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ getScalePracticeCount(selectedKey) }}</div>
            <div class="stat-label">Times Practiced</div>
          </div>
        </div>

        <button
          @click="startPractice"
          class="btn-primary w-full text-lg"
        >
          Practice {{ selectedKey.name }} {{ selectedKey.isMinor ? 'Minor' : 'Major' }} Scale
        </button>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useScales } from '../composables/useScales';
import { useNavigation } from '../composables/useNavigation';
import type { CircleOfFifthsKey, ProgressSummary } from '@shared/types';

const { selectScale, getScalePracticeCount } = useScales();
const { navigateTo } = useNavigation();

// Circle dimensions
const svgSize = 600;
const centerX = svgSize / 2;
const centerY = svgSize / 2;
const outerRadius = 220;
const innerRadius = 140;
const keyRadius = 35;

// State
const selectedKey = ref<CircleOfFifthsKey | null>(null);
const hoveredKey = ref<CircleOfFifthsKey | null>(null);

// Part 6: Real progress data from DB
const masteryMap = ref<Record<string, number>>({});

// Generate major keys positions (clockwise from C at top)
const majorKeyNames = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'];
const majorKeySharps = [0, 1, 2, 3, 4, 5, 6, -5, -4, -3, -2, -1];

const majorKeys = computed(() => {
  return majorKeyNames.map((name, index) => {
    const angle = (index * 30 - 90) * Math.PI / 180;
    return {
      name,
      position: index,
      x: centerX + Math.cos(angle) * outerRadius,
      y: centerY + Math.sin(angle) * outerRadius,
      sharps: majorKeySharps[index],
      isMinor: false
    };
  });
});

// Generate minor keys positions (relative minors)
const minorKeyNames = ['Am', 'Em', 'Bm', 'F#m', 'C#m', 'G#m', 'D#m', 'Bbm', 'Fm', 'Cm', 'Gm', 'Dm'];
const minorKeySharps = [0, 1, 2, 3, 4, 5, 6, -5, -4, -3, -2, -1];

const minorKeys = computed(() => {
  return minorKeyNames.map((name, index) => {
    const angle = (index * 30 - 90) * Math.PI / 180;
    return {
      name,
      position: index,
      x: centerX + Math.cos(angle) * innerRadius,
      y: centerY + Math.sin(angle) * innerRadius,
      sharps: minorKeySharps[index],
      isMinor: true
    };
  });
});

// Tooltip positioning
const tooltipStyle = computed(() => {
  if (!hoveredKey.value) return {};
  return {
    left: `${hoveredKey.value.x}px`,
    top: `${hoveredKey.value.y - 80}px`,
    transform: 'translateX(-50%)'
  };
});

// Get color based on real mastery data
const getKeyColor = (key: CircleOfFifthsKey): string => {
  const mastery = getKeyMastery(key);
  if (mastery === 0) {
    return '#475569'; // slate-600 - not practiced
  } else if (mastery < 0.3) {
    return '#dc2626'; // red-600
  } else if (mastery < 0.7) {
    return '#f59e0b'; // amber-500
  } else {
    return '#10b981'; // emerald-500
  }
};

// Part 6: Real mastery from DB
const getKeyMastery = (key: CircleOfFifthsKey): number => {
  return masteryMap.value[key.name] ?? 0;
};

const selectKey = (key: CircleOfFifthsKey) => {
  selectedKey.value = key;
  selectScale(key.name);
};

const startPractice = () => {
  if (!selectedKey.value) return;
  navigateTo('practice');
};

// Part 6: Load all progress on mount
onMounted(async () => {
  try {
    const allProgress: ProgressSummary[] = await window.electronAPI.progress.getAll(1);
    const newMastery: Record<string, number> = {};
    allProgress.forEach((p) => {
      // key_signature is e.g. "C", "G", "Am", "Em"
      newMastery[p.key_signature] = p.current_mastery_score;
    });
    masteryMap.value = newMastery;
  } catch (error) {
    console.error('Failed to load progress:', error);
  }
});
</script>

<style scoped>
.circle-key:hover {
  filter: brightness(1.2);
  transform: scale(1.1);
}

.circle-key.selected {
  filter: drop-shadow(0 0 20px rgba(59, 130, 246, 0.8));
}
</style>
