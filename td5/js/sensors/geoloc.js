// Suivi GPS continu
import { DEFAULT_POS } from '../config.js';

export const position = { ...DEFAULT_POS, accuracy: null, real: false };
const listeners = new Set();

export function onPosition(cb) { listeners.add(cb); return () => listeners.delete(cb); }

export function startGeoloc(onError) {
  if (!('geolocation' in navigator)) { onError?.('GPS non supporté'); return; }
  navigator.geolocation.watchPosition(
    p => {
      position.lat = p.coords.latitude;
      position.lon = p.coords.longitude;
      position.accuracy = p.coords.accuracy;
      position.real = true;
      listeners.forEach(cb => cb(position));
    },
    err => onError?.(err.message),
    { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }
  );
}
