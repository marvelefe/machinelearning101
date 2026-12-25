/**
 * GitHub repository helpers.
 *
 * Small, pure helpers used by the header's star counter. Kept separate from the
 * composable so they can be unit-tested without a browser or network.
 */

const GITHUB_API_BASE = "https://api.github.com";

/** Minimal shape of the GitHub repo API response we depend on. */
export interface GithubRepoResponse {
  stargazers_count: number;
  html_url: string;
}

/**
 * Build the public GitHub web URL for a `owner/repo` slug.
 */
export function buildGithubRepoUrl(repo: string): string {
  return `https://github.com/${repo}`;
}

/**
 * Build the GitHub REST API URL for a `owner/repo` slug.
 */
export function buildGithubRepoApiUrl(repo: string): string {
  return `${GITHUB_API_BASE}/repos/${repo}`;
}

/**
 * Format a star count the way GitHub does, e.g. 999 -> "999", 1234 -> "1.2k",
 * 12800 -> "13k", 1500000 -> "1.5m".
 */
export function formatStarCount(count: number): string {
  if (!Number.isFinite(count) || count <= 0) return "0";

  if (count < 1000) return String(Math.round(count));

  if (count < 10000) {
    return `${(count / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  }

  if (count < 1000000) {
    return `${Math.round(count / 1000)}k`;
  }

  return `${(count / 1000000).toFixed(1).replace(/\.0$/, "")}m`;
}
