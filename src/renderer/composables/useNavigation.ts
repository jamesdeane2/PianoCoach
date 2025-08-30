import { ref } from 'vue';

// Simple navigation state
const activeTab = ref('circle');

export function useNavigation() {
  const navigateTo = (tab: string) => {
    activeTab.value = tab;
  };

  return {
    activeTab,
    navigateTo
  };
}