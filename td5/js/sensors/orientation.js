// Boussole + inclinaison du téléphone
// - Android : événement "deviceorientationabsolute" (alpha relatif au nord) + formule du TD4
// - iPhone  : "deviceorientation" avec webkitCompassHeading (demande d'autorisation obligatoire)

export const orientation = { heading: null, beta: null, gamma: null, available: false };
const listeners = new Set();
export function onOrientation(cb) { listeners.add(cb); return () => listeners.delete(cb); }

// iOS 13+ : doit être appelé dans un clic utilisateur
export async function requestOrientationPermission() {
  const DOE = window.DeviceOrientationEvent;
  if (DOE && typeof DOE.requestPermission === 'function') {
    try { return (await DOE.requestPermission()) === 'granted'; } catch { return false; }
  }
  return true;
}

// Cap compensé en inclinaison (formule W3C, déjà utilisée au TD4)
function compassHeading(alpha, beta, gamma) {
  const d = Math.PI / 180;
  const a = alpha * d, b = beta * d, g = gamma * d;
  const rA = -Math.cos(a) * Math.sin(g) - Math.sin(a) * Math.sin(b) * Math.cos(g);
  const rB = -Math.sin(a) * Math.sin(g) + Math.cos(a) * Math.sin(b) * Math.cos(g);
  let h = Math.atan(rA / rB);
  if (rB < 0) h += Math.PI;
  else if (rA < 0) h += 2 * Math.PI;
  return h / d;
}

let smooth = null; // cap lissé (filtre passe-bas circulaire)

function handle(e) {
  let raw = null;
  if (typeof e.webkitCompassHeading === 'number') raw = e.webkitCompassHeading;          // iPhone
  else if (e.absolute && e.alpha !== null) raw = compassHeading(e.alpha, e.beta, e.gamma); // Android
  if (raw === null || Number.isNaN(raw)) return;

  // Écran tourné en paysage -> on corrige
  raw = (raw + (screen.orientation?.angle || 0) + 360) % 360;

  if (smooth === null) smooth = raw;
  let diff = raw - smooth;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  smooth = (smooth + diff * 0.15 + 360) % 360;

  orientation.heading = smooth;
  orientation.beta = e.beta;
  orientation.gamma = e.gamma;
  orientation.available = true;
  listeners.forEach(cb => cb(orientation));
}

export function startOrientation() {
  if ('ondeviceorientationabsolute' in window) window.addEventListener('deviceorientationabsolute', handle, true);
  else window.addEventListener('deviceorientation', handle, true);
}
