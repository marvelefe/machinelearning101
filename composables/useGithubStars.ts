/**
 * GitHub stars composable.
 *
 * Fetches the stargazer count for the configured repository on the client and
 * caches it in localStorage so a visit only hits the (rate-limited) GitHub API
 * occasionally. The site is statically generated, so this cannot be fetched at
 * build time on the server.
 */

import {
  buildGithubRepoApiUrl,
  buildGithubRepoUrl,
  formatStarCount,
  type GithubRepoResponse,
} from "~/utils/github";

const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const DEFAULT_REPO = "marvelefe/machinelearning101";

// Dedupe concurrent fetches for the same repo within a single page load.
const inFlight = new Map<string, Promise<number>>();

interface CachedStars {
  count: number;
  fetchedAt: number;
}

export interface UseGithubStarsOptions {
  /** Override the `owner/repo` slug (defaults to runtime config). */
  repo?: string;
  /** Cache lifetime in ms before a background refresh is attempted. */
  ttlMs?: number;
}

export function useGithubStars(options: UseGithubStarsOptions = {}) {
  const config = useRuntimeConfig();
  const repo =
    options.repo ||
    (config.public.githubRepo as string | undefined) ||
    DEFAULT_REPO;
  const ttlMs = options.ttlMs ?? CACHE_TTL_MS;

  const repoUrl = buildGithubRepoUrl(repo);
  const apiUrl = buildGithubRepoApiUrl(repo);
  const cacheKey = `ml101:github-stars:${repo}`;

  const stars = ref<number | null>(null);
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  const formattedStars = computed(() =>
    stars.value === null ? null : formatStarCount(stars.value),
  );

  const readCache = (): CachedStars | null => {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(cacheKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as CachedStars;
      if (typeof parsed?.count !== "number" || typeof parsed?.fetchedAt !== "number") {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  };

  const writeCache = (count: number) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        cacheKey,
        JSON.stringify({ count, fetchedAt: Date.now() } satisfies CachedStars),
      );
    } catch {
      // Storage may be unavailable (private mode) — the fetch still works.
    }
  };

  const fetchStars = (): Promise<number> => {
    const existing = inFlight.get(repo);
    if (existing) return existing;

    const request = $fetch<GithubRepoResponse>(apiUrl, {
      headers: { Accept: "application/vnd.github+json" },
    })
      .then((data) => data.stargazers_count)
      .finally(() => inFlight.delete(repo));

    inFlight.set(repo, request);
    return request;
  };

  const load = async (force = false): Promise<void> => {
    if (typeof window === "undefined") return;

    if (!force) {
      const cached = readCache();
      if (cached) {
        stars.value = cached.count;
        if (Date.now() - cached.fetchedAt < ttlMs) return;
      }
    }

    isLoading.value = true;
    error.value = null;
    try {
      const count = await fetchStars();
      stars.value = count;
      writeCache(count);
    } catch (err) {
      error.value =
        err instanceof Error ? err.message : "Unable to load star count";
    } finally {
      isLoading.value = false;
    }
  };

  onMounted(() => {
    void load();
  });

  return {
    repo,
    repoUrl,
    stars,
    formattedStars,
    isLoading,
    error,
    refresh: () => load(true),
  };
}
