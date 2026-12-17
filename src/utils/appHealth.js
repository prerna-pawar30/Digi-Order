/**
 * App-wide helpers so the user always understands what went wrong:
 *
 *  - installAppHealth(): call once in main.jsx.
 *      • After a new deploy, old page files are gone: the browser fires "vite:preloadError".
 *        We reload the page once, so the user gets the new version instead of a blank screen.
 *      • Shows a bar at the top when the internet goes away, and "Back online" when it returns.
 *  - reportServerUnreachable(): shows "Cannot reach the server" (used by the API client when a
 *    request gets no response at all). Shown at most once every 8 seconds.
 *  - friendlyErrorMessage(error, fallback): one message for any axios / fetch error.
 *  - notifySessionExpired(): call right before a forced logout; the next page load (login page)
 *    shows "Your session expired. Please log in again." instead of a silent jump to login.
 *
 * No dependencies and inline styles, so it works in every app and even without the app's CSS.
 */

const RELOAD_KEY = "app:reloaded-at";
const SESSION_EXPIRED_KEY = "app:session-expired";
const BANNER_ID = "app-health-banner";

export const isChunkLoadError = (error) =>
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk \d+ failed|ChunkLoadError|Unable to preload CSS/i.test(
    String(error?.message || error || "")
  );

/** Reloads the page, but not twice within 30 seconds (avoids a reload loop). */
export const reloadOnce = () => {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
    if (Date.now() - last < 30000) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    // sessionStorage blocked: reload anyway
  }
  window.location.reload();
  return true;
};

let hideTimer = null;

/** Small bar fixed at the top of the screen. `sticky` = stays until hidden. */
export const showBanner = (text, { tone = "error", sticky = false, duration = 6000 } = {}) => {
  if (typeof document === "undefined") return;
  let bar = document.getElementById(BANNER_ID);
  if (!bar) {
    bar = document.createElement("div");
    bar.id = BANNER_ID;
    bar.setAttribute("role", "status");
    bar.setAttribute("aria-live", "polite");
    Object.assign(bar.style, {
      position: "fixed",
      top: "12px",
      left: "50%",
      transform: "translateX(-50%)",
      zIndex: "2147483647",
      maxWidth: "calc(100% - 24px)",
      padding: "10px 16px",
      borderRadius: "10px",
      fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
      fontSize: "13.5px",
      fontWeight: "600",
      boxShadow: "0 8px 24px rgba(15,23,42,0.18)",
      textAlign: "center",
      cursor: "pointer",
    });
    bar.title = "Click to close";
    bar.addEventListener("click", hideBanner);
    document.body.appendChild(bar);
  }
  const colors = {
    error: ["#fef2f2", "#991b1b", "#fecaca"],
    warning: ["#fffbeb", "#92400e", "#fde68a"],
    success: ["#ecfdf5", "#065f46", "#a7f3d0"],
  }[tone] || ["#f8fafc", "#0f172a", "#e2e8f0"];
  bar.style.background = colors[0];
  bar.style.color = colors[1];
  bar.style.border = `1px solid ${colors[2]}`;
  bar.textContent = text;
  bar.style.display = "block";
  clearTimeout(hideTimer);
  if (!sticky) hideTimer = setTimeout(hideBanner, duration);
};

export const hideBanner = () => {
  const bar = document.getElementById(BANNER_ID);
  if (bar) bar.style.display = "none";
};

export const OFFLINE_MESSAGE = "You are offline. Please check your internet connection.";
export const SERVER_UNREACHABLE_MESSAGE =
  "Cannot reach the server. Please check your internet, or try again in a minute.";
export const SERVER_ERROR_MESSAGE = "The server had a problem. Please try again in a moment.";

let lastUnreachableAt = 0;

/** Called by the API client when a request got no response (offline, server down, CORS). */
export const reportServerUnreachable = () => {
  if (Date.now() - lastUnreachableAt < 8000) return;
  lastUnreachableAt = Date.now();
  showBanner(navigator.onLine === false ? OFFLINE_MESSAGE : SERVER_UNREACHABLE_MESSAGE, { tone: "error" });
};

/**
 * One readable message for any request error (axios error, fetch TypeError, Error).
 * @param {*} error
 * @param {string} [fallback]
 */
export const friendlyErrorMessage = (error, fallback = "Something went wrong. Please try again.") => {
  if (!error) return fallback;
  if (error.friendlyMessage) return error.friendlyMessage;
  const response = error.response;
  if (error.isAxiosError && !response) return navigator.onLine === false ? OFFLINE_MESSAGE : SERVER_UNREACHABLE_MESSAGE;
  if (error instanceof TypeError && /fetch|network/i.test(error.message)) return SERVER_UNREACHABLE_MESSAGE;
  const message = response?.data?.message || response?.data?.error?.message;
  if (message && typeof message === "string") return message;
  if (response?.status >= 500) return SERVER_ERROR_MESSAGE;
  return error.message && !/^Request failed with status code/.test(error.message) ? error.message : fallback;
};

/** Remember that we logged the user out because the session ended (shown after the redirect). */
export const notifySessionExpired = () => {
  try {
    sessionStorage.setItem(SESSION_EXPIRED_KEY, "1");
  } catch {
    // ignore
  }
  showBanner("Your session expired. Please log in again.", { tone: "warning", duration: 7000 });
};

let installed = false;

export const installAppHealth = () => {
  if (installed || typeof window === "undefined") return;
  installed = true;

  // New deploy -> old lazy-loaded files are gone -> reload once to get the new version.
  window.addEventListener("vite:preloadError", (event) => {
    if (reloadOnce()) event.preventDefault();
  });

  window.addEventListener("offline", () => showBanner(OFFLINE_MESSAGE, { tone: "warning", sticky: true }));
  window.addEventListener("online", () => showBanner("Back online.", { tone: "success", duration: 2500 }));
  if (navigator.onLine === false) showBanner(OFFLINE_MESSAGE, { tone: "warning", sticky: true });

  try {
    if (sessionStorage.getItem(SESSION_EXPIRED_KEY)) {
      sessionStorage.removeItem(SESSION_EXPIRED_KEY);
      const show = () => showBanner("Your session expired. Please log in again.", { tone: "warning", duration: 7000 });
      if (document.body) show();
      else window.addEventListener("DOMContentLoaded", show, { once: true });
    }
  } catch {
    // ignore
  }
};
