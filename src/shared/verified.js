// Gym verification display state. The backend gym record is authoritative.
import { useEffect, useState } from 'react';

const EVT = 'fitaval-verified-change';
const verificationByGym = new Map();
try { if (typeof window !== 'undefined') window.localStorage.removeItem('fitaval_verified_gyms'); } catch { /* ignore */ }
export const CRM_GYM_ID = '';

export const isVerified = (id) => Boolean(id && verificationByGym.get(String(id)) === true);

export function setVerified(id, on, emit = true) {
  if (!id) return;
  const key = String(id);
  const flag = Boolean(on);
  if (verificationByGym.get(key) === flag) return;
  verificationByGym.set(key, flag);
  if (emit && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EVT, { detail: { id: key, verified: flag } }));
  }
}

export function useVerified(id) {
  const [value, setValue] = useState(() => isVerified(id));
  useEffect(() => {
    const sync = (event) => {
      if (!event?.detail || event.detail.id === String(id)) setValue(isVerified(id));
    };
    sync();
    window.addEventListener(EVT, sync);
    return () => window.removeEventListener(EVT, sync);
  }, [id]);
  return value;
}
