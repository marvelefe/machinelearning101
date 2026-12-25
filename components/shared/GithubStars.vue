<template>
  <a :href="repoUrl" target="_blank" rel="noopener noreferrer"
    class="inline-flex items-center space-x-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-gray-700 transition-colors hover:border-gray-400 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
    :title="`View ${repo} on GitHub`"
    :aria-label="`View ${repo} on GitHub — ${stars ?? 0} stars`">
    <Icon name="mdi:github" class="h-5 w-5" aria-hidden="true" />
    <span class="inline-flex items-center space-x-0.5 text-sm font-medium tabular-nums">
      <Icon name="mdi:star" class="h-4 w-4 text-amber-400" aria-hidden="true" />
      <span v-if="isLoading && formattedStars === null"
        class="inline-block h-4 w-6 animate-pulse rounded bg-gray-200" aria-hidden="true" />
      <span v-else>{{ formattedStars ?? '—' }}</span>
    </span>
  </a>
</template>

<script setup lang="ts">
// Requirements: repository star count + link shown in the header.
const { repo, repoUrl, stars, formattedStars, isLoading } = useGithubStars();
</script>
