// API base URL comes from the environment (Vite: VITE_API_BASE_URL).
// Legacy names (VITE_BASE_API_URL / BASE_API_URL, used by the Docker build) still work.
export function getApiBaseUrl(env = import.meta.env) {
  return (
    env.VITE_API_BASE_URL ||
    env.VITE_BASE_API_URL ||
    env.BASE_API_URL ||
    ""
  ).replace(/\/$/, "");
}

export const API_BASE_URL = getApiBaseUrl();
