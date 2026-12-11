// Réalité augmentée : la caméra filme, et on superpose les vrais lieux Wikipédia autour de nous
// dans la direction où ils se trouvent (GPS + boussole + inclinaison), comme au TD4 mais avec des données réelles.
import { position } from './sensors/geoloc.js';
import { orientation } from './sensors/orientation.js';
import { nearby } from './services/wiki.js';
import { distance, bearing, angleDiff, formatDistance } from './utils/geo.js';
import { escapeHtml } from './ui.js';

const layer = document.getElementById('ar-layer');
const radar = document.getElementById('ar-radar');
const rctx = radar.getContext('2d');
const RADIUS = 10000;   // 10 km

let pois = [];
let running = false;
let lastFetch = null;
let onSelect = () => {};

export async function startAR(selectCallback) {
  onSelect = selectCallback;
  running = true;
  try { await refresh(true); } catch { lastFetch = null; }   // réseau : on réessaiera dans la boucle
  loop();
}

export function stopAR() {
  running = false;
  layer.innerHTML = '';
}

export function getArPois() { return pois; }

let fetching = false, lastTry = 0;
async function refresh(force = false) {
  if (!force && (fetching || Date.now() - lastTry < 5000 || (lastFetch && distance(lastFetch, position) < 300))) return;
  fetching = true; lastTry = Date.now();
  let list;
  try { list = await nearby(position.lat, position.lon, RADIUS, 50); } finally { fetching = false; }
  lastFetch = { lat: position.lat, lon: position.lon };
  layer.innerHTML = '';
  pois = list.map(p => {
    const el = document.createElement('div');
    el.className = 'ar-tag';
    el.innerHTML = `${p.image ? `<img src="${escapeHtml(p.image)}" alt="">` : '<i></i>'}<div><b>${escapeHtml(p.title)}</b><small></small></div>`;
    el.addEventListener('click', () => onSelect(p));
    layer.appendChild(el);
    return { ...p, el, small: el.querySelector('small') };
  });
}

function loop() {
  if (!running) return;
  requestAnimationFrame(loop);

  const W = window.innerWidth, H = window.innerHeight;
  const heading = orientation.heading ?? 0;
  const beta = orientation.beta ?? 90;          // 90° = téléphone vertical
  const hfov = W < H ? 50 : 66;                  // champ de vision horizontal de la caméra (°)
  const vfov = W < H ? 66 : 50;
  const horizon = H / 2 + (beta - 90) * (H / vfov);

  // calcul position + distance de chaque lieu
  for (const p of pois) {
    p.dist = distance(position, p);
    p.diff = angleDiff(bearing(position, p), heading);
  }

  // du plus proche au plus loin, en évitant que les étiquettes se chevauchent
  const placed = [];
  const visible = pois.filter(p => Math.abs(p.diff) < hfov / 2 + 8).sort((a, b) => a.dist - b.dist).slice(0, 14);
  const visibleSet = new Set(visible);

  for (const p of pois) {
    if (!visibleSet.has(p)) { p.el.style.display = 'none'; continue; }
    const scale = Math.max(0.6, Math.min(1.1, 1.15 - p.dist / 9000));
    const w = 210 * scale, h = 56 * scale;
    let x = W / 2 + p.diff * (W / hfov) - w / 2;
    let y = horizon - 60 - Math.min(140, Math.log10(Math.max(p.dist, 10)) * 30) - h;
    // si ça chevauche une étiquette déjà placée, on monte
    for (let tries = 0; tries < 8; tries++) {
      const hit = placed.find(b => x < b.x + b.w && x + w > b.x && y < b.y + b.h && y + h > b.y);
      if (!hit) break;
      y = hit.y - h - 6;
    }
    placed.push({ x, y, w, h });
    p.el.style.display = 'flex';
    p.el.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    p.el.style.zIndex = String(1000 - Math.round(p.dist / 10));
    p.small.textContent = formatDistance(p.dist);
  }

  drawRadar(heading);
  refresh().catch(() => {});
}

// Mini-radar : nous au centre, le haut = là où pointe le téléphone
function drawRadar(heading) {
  const s = radar.width, c = s / 2;
  rctx.clearRect(0, 0, s, s);
  rctx.strokeStyle = '#ffffff22';
  for (const r of [0.33, 0.66, 0.98]) { rctx.beginPath(); rctx.arc(c, c, c * r, 0, Math.PI * 2); rctx.stroke(); }
  // cône de vision
  rctx.fillStyle = '#5be1ff22';
  rctx.beginPath(); rctx.moveTo(c, c); rctx.arc(c, c, c, -Math.PI / 2 - 0.44, -Math.PI / 2 + 0.44); rctx.fill();
  for (const p of pois) {
    const r = Math.min(1, p.dist / RADIUS) * c * 0.95;
    const a = (p.diff - 90) * Math.PI / 180;
    rctx.fillStyle = Math.abs(p.diff) < 25 ? '#5be1ff' : '#a77bff';
    rctx.beginPath(); rctx.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, 3.5, 0, Math.PI * 2); rctx.fill();
  }
  rctx.fillStyle = '#fff';
  rctx.beginPath(); rctx.arc(c, c, 4, 0, Math.PI * 2); rctx.fill();
  // N
  const na = (-heading - 90) * Math.PI / 180;
  rctx.font = 'bold 14px sans-serif'; rctx.textAlign = 'center'; rctx.textBaseline = 'middle';
  rctx.fillStyle = '#ff5d73';
  rctx.fillText('N', c + Math.cos(na) * (c - 10), c + Math.sin(na) * (c - 10));
}
