/**
 * Build-time hosting configuration for GitHub Pages project sites.
 *
 * Local development and local `next start` keep the site at the domain root.
 * Production builds on GitHub Actions set GITHUB_PAGES=true, which enables
 * the static export and the repository base path.
 */
const PROJECT_NAME = "Frontend-Project-CityPulse";
const OWNER = "Aliahasan399";

export const GITHUB_PAGES_ENABLED = process.env.GITHUB_PAGES === "true";

/** Empty locally; "/Frontend-Project-CityPulse" for GitHub Pages builds. */
export const BASE_PATH = GITHUB_PAGES_ENABLED ? `/${PROJECT_NAME}` : "";

export const SITE_URL = GITHUB_PAGES_ENABLED
  ? `https://${OWNER.toLowerCase()}.github.io`
  : "http://localhost:3000";

/** Absolute origin + base path with a trailing slash, e.g. for metadataBase. */
export const SITE_ORIGIN = `${SITE_URL}${BASE_PATH}/`;

/**
 * Prefix a root-relative app URL with the deployment base path.
 * External URLs, protocol-relative URLs, hash links, and already-prefixed
 * paths are returned unchanged.
 */
export function withBasePath(path: string): string {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  if (!BASE_PATH) return path;
  if (path === BASE_PATH || path.startsWith(`${BASE_PATH}/`) || path.startsWith(`${BASE_PATH}?`) || path.startsWith(`${BASE_PATH}#`)) {
    return path;
  }
  return `${BASE_PATH}${path}`;
}
