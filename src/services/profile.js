import { authFetch, getRefreshToken } from "./auth";

const API_BASE_URL = (
  window.__ENV__?.BASE_API_URL ||
  import.meta.env.BASE_API_URL ||
  ""
).replace(/\/$/, "");

// Login does not return the role, so it comes from the profile. Every page
// mounts its own layout, so keep one request per session.
let cached = { session: null, promise: null };

export function fetchRole() {
  const session = getRefreshToken();
  if (cached.promise && cached.session === session) return cached.promise;

  const promise = (async () => {
    const response = await authFetch(`${API_BASE_URL}/profile`);
    if (!response.ok) throw new Error("Unable to load your profile.");
    const payload = await response.json();
    return payload?.user?.role || "normal";
  })();
  // Do not keep a failure, so the next page tries again
  promise.catch(() => {
    if (cached.promise === promise) cached = { session: null, promise: null };
  });

  cached = { session, promise };
  return promise;
}
