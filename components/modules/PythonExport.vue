<template>
  <details v-if="supportsPythonExport(moduleId)" class="mb-4 rounded-lg bg-white shadow-sm"
    @toggle="open = ($event.target as HTMLDetailsElement).open">
    <summary class="cursor-pointer p-4 font-semibold text-blue-700">Export as Python</summary>
    <div v-if="open" class="px-4 pb-4">
      <template v-if="code">
        <div class="mb-3 flex flex-wrap items-center gap-3">
          <span class="text-sm text-gray-700">Run with scikit-learn. The code includes your current dataset.</span>
          <Button size="sm" @click="copyCode">Copy code</Button>
          <span role="status" class="text-sm text-gray-700">{{ message }}</span>
        </div>
        <pre tabindex="0" aria-label="Python code" class="w-0 min-w-full overflow-auto rounded-lg bg-gray-900 p-4 text-sm text-gray-100"><code><span
          v-for="(token, index) in tokens" :key="index" :class="token.color">{{ token.text }}</span></code></pre>
      </template>
      <p v-else role="status">Waiting for the dataset…</p>
    </div>
  </details>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import Button from '~/components/shared/Button.vue';
import { useModuleStore } from '~/stores/module';
import { generatePython, supportsPythonExport } from '~/utils/python-export';

const props = defineProps<{ moduleId: string }>();
const moduleStore = useModuleStore();
const open = ref(false);
const message = ref('');

const code = computed(() => {
  if (!open.value || moduleStore.currentModule !== props.moduleId) return '';
  return generatePython(props.moduleId, moduleStore.parameters, moduleStore.dataset);
});

// Keep each data array in one text node, even for high-dimensional samples.
const tokens = computed(() => {
  const syntax = /(#.*|\[.*\]|"[^"\n]*"|\b(?:from|import|None)\b|\b\w+(?=\()|\b\d+(?:\.\d+)?\b)/g;
  return code.value.split(syntax).map((text, index) => {
    let color = '';
    if (index % 2) {
      if (text.startsWith('#')) color = 'text-gray-300';
      else if (text.startsWith('"')) color = 'text-green-300';
      else if (/^(from|import|None)$/.test(text)) color = 'text-purple-300';
      else if (/^\d/.test(text)) color = 'text-orange-300';
      else if (!text.startsWith('[')) color = 'text-blue-300';
    }
    return { text, color };
  });
});

watch(code, () => { message.value = ''; });

async function copyCode(): Promise<void> {
  const snippet = code.value;
  try {
    await navigator.clipboard.writeText(snippet);
    if (code.value === snippet) message.value = 'Copied!';
  } catch {
    if (code.value === snippet) message.value = 'Could not copy. Select the code and copy it manually.';
  }
}
</script>
