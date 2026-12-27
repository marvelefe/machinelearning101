import { computed, onMounted, onUnmounted, readonly, ref, watch } from 'vue';
import type { Chart } from 'chart.js';

/** Track the OS motion preference after hydration, including changes while the page is open. */
export function useReducedMotion() {
  const reduced = ref(false);
  let query: MediaQueryList | undefined;
  const update = () => {
    reduced.value = query?.matches ?? false;
  };

  onMounted(() => {
    query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    update();
    query?.addEventListener('change', update);
  });
  onUnmounted(() => query?.removeEventListener('change', update));

  return readonly(reduced);
}

/** Set Chart.js motion for new charts and finish any current transition when the preference changes. */
export function useChartAnimation(getCharts: () => (Chart | null)[]) {
  const reduced = useReducedMotion();
  const animation = computed<false | undefined>(() => reduced.value ? false : undefined);

  watch(animation, (value) => {
    for (const chart of getCharts()) {
      if (!chart) continue;
      chart.stop();
      chart.options.animation = value;
      chart.update('none');
    }
  });

  return animation;
}
