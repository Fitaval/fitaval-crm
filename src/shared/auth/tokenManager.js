/**
 * Browser session manager.
 * Access JWTs are held only in memory. Refresh JWTs are held by the API as a
 * Secure, HttpOnly cookie and are never readable by application JavaScript.
 * sessionStorage contains non-secret UI metadata only.
 */
const STORAGE_KEYS = { SESSION: 'fitaval_session', LEGACY_REFRESH: 'fitaval_refresh_token' };
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
let memoryAccessToken = null;
const authListeners = new Set();

function ss() {
  try { return typeof window !== 'undefined' ? window.sessionStorage : null; }
  catch { return null; }
}
function ls() {
  try { return typeof window !== 'undefined' ? window.localStorage : null; }
  catch { return null; }
}
function notifyListeners(event, data) {
  authListeners.forEach((listener) => {
    try { listener(event, data); } catch (err) { console.error('Auth listener failed:', err); }
  });
}

export const tokenManager = {
  getAccessToken() { return memoryAccessToken; },
  setAccessToken(token) { memoryAccessToken = token || null; },
  // Refresh tokens must never be read or written by frontend JavaScript.
  getRefreshToken() { return null; },
  setRefreshToken() {},
  getSession() {
    try {
      // Remove legacy browser-persisted JWTs from previous releases.
      ls()?.removeItem(STORAGE_KEYS.SESSION);
      ls()?.removeItem(STORAGE_KEYS.LEGACY_REFRESH);
      ss()?.removeItem(STORAGE_KEYS.LEGACY_REFRESH);
      const raw = ss()?.getItem(STORAGE_KEYS.SESSION);
      if (!raw) return null;
      const session = JSON.parse(raw);
      if (session?.expiresAt && Date.now() > session.expiresAt) {
        this.clearSession();
        return null;
      }
      return { ...session, token: memoryAccessToken };
    } catch { return null; }
  },
  setSession(session) {
    if (!session) { this.clearSession(); return; }
    const { token, refreshToken, refresh_token, ...safeSession } = session;
    memoryAccessToken = token || null;
    const persisted = { ...safeSession, expiresAt: safeSession.expiresAt || Date.now() + SESSION_TTL_MS };
    try {
      ss()?.setItem(STORAGE_KEYS.SESSION, JSON.stringify(persisted));
      // Remove credentials written by older versions of Fitaval.
      ls()?.removeItem(STORAGE_KEYS.SESSION);
      ls()?.removeItem(STORAGE_KEYS.LEGACY_REFRESH);
      ss()?.removeItem(STORAGE_KEYS.LEGACY_REFRESH);
    } catch { /* storage can be disabled by browser policy */ }
    notifyListeners('login', { ...persisted, token: null });
  },
  clearSession() {
    memoryAccessToken = null;
    try {
      ss()?.removeItem(STORAGE_KEYS.SESSION);
      ss()?.removeItem(STORAGE_KEYS.LEGACY_REFRESH);
      ls()?.removeItem(STORAGE_KEYS.SESSION);
      ls()?.removeItem(STORAGE_KEYS.LEGACY_REFRESH);
    } catch { /* ignore storage failures */ }
    notifyListeners('logout', null);
  },
  onAuthChange(callback) { authListeners.add(callback); return () => authListeners.delete(callback); },
};
