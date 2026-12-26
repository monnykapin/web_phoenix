import { authFetch } from "./auth";

const API_BASE_URL = (
  window.__ENV__?.BASE_API_URL ||
  import.meta.env.BASE_API_URL ||
  ""
).replace(/\/$/, "");

const POSTERS_URL = `${API_BASE_URL}/posters`;

async function request(path, { body, ...options } = {}) {
  let response;
  try {
    response = await authFetch(`${POSTERS_URL}${path}`, {
      ...options,
      ...(body && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    });
  } catch (error) {
    throw new Error(
      "Unable to reach the server. The API may be rate-limited — please wait a moment and try again.",
      { cause: error },
    );
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(payload?.msg || "Poster request failed.");
    error.status = response.status;
    throw error;
  }
  return payload;
}

// Folder paths are relative to the media folder; "" is the media folder itself.
export const browseFolders = (path = "") =>
  request(`/browse?${new URLSearchParams({ path })}`);

export const startScan = (options) =>
  request("/scan", { method: "POST", body: options });

export const fetchScan = (since = 0) => request(`/scan?since=${since}`);

export const stopScan = () => request("/scan/stop", { method: "POST" });
