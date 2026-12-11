// Carte 3D : globe -> ville en 3D, satellite, relief, marqueurs, animations caméra
import * as maplibregl from 'https://cdn.jsdelivr.net/npm/maplibre-gl@6.22.0/dist/maplibre-gl.mjs';
import { TILES, DEFAULT_POS } from './config.js';
import { escapeHtml } from './ui.js';

export let map;
const state = { satellite: false, terrain: true, orbit: null, immersive: false };
let userMarker, userCone, targetMarker;
let poiMarkers = [];

export function initMap() {
  map = new maplibregl.Map({
    container: 'map',
    style: TILES.style,
    center: [DEFAULT_POS.lon, DEFAULT_POS.lat],
    zoom: 1.6,
    maxPitch: 85,
    attributionControl: { compact: true },
  });

  map.on('style.load', () => {
    map.setProjection({ type: 'globe' });   // vraie Terre ronde aux petits zooms

    // Atmosphère / ciel
    map.setSky({
      'sky-color': '#0a1a3a',
      'horizon-color': '#8fbaff',
      'fog-color': '#cfe0ff',
      'sky-horizon-blend': 0.6,
      'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 8, 0.8, 12, 0],
    });

    // Image satellite (cachée par défaut), placée sous les bâtiments 3D et les textes
    map.addSource('satellite', { type: 'raster', tiles: [TILES.satellite], tileSize: 256, maxzoom: 19,
      attribution: 'Imagery © Esri' });
    const firstSymbol = map.getStyle().layers.find(l => l.type === 'symbol')?.id;
    const before = map.getLayer('building-3d') ? 'building-3d' : firstSymbol;
    map.addLayer({ id: 'satellite', type: 'raster', source: 'satellite', layout: { visibility: 'none' } }, before);

    // Relief : modèle numérique de terrain
    map.addSource('dem', { type: 'raster-dem', tiles: [TILES.terrain], tileSize: 256, maxzoom: 13, encoding: 'terrarium',
      attribution: 'Terrain: Mapzen/AWS' });
    if (state.terrain) map.setTerrain({ source: 'dem', exaggeration: 1.3 });

    // Bâtiments un peu plus jolis (dégradé selon la hauteur)
    if (map.getLayer('building-3d')) {
      map.setPaintProperty('building-3d', 'fill-extrusion-color',
        ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 0], 0, '#d9dde6', 40, '#b9c6e3', 150, '#8fa8e0']);
      map.setPaintProperty('building-3d', 'fill-extrusion-opacity', 0.92);
    }
  });

  // Toute interaction manuelle arrête la visite automatique
  ['mousedown', 'touchstart', 'wheel'].forEach(ev => map.on(ev, () => stopOrbit()));
  return map;
}

// ---------- Caméra ----------
export function flyTo({ lat, lon, zoom = 16, pitch = 60, bearing = map.getBearing(), duration }) {
  stopOrbit();
  map.flyTo({ center: [lon, lat], zoom, pitch, bearing, duration: duration ?? 4500, curve: 1.6, essential: true });
}

export function showGlobe() {
  stopOrbit();
  map.flyTo({ center: map.getCenter(), zoom: 1.6, pitch: 0, bearing: 0, duration: 3000, essential: true });
}

export function zoomBy(delta) { map.easeTo({ zoom: map.getZoom() + delta, duration: 500 }); }

// Visite : la caméra tourne autour du point central
export function toggleOrbit() {
  if (state.orbit) { stopOrbit(); return false; }
  if (map.getPitch() < 40) map.easeTo({ pitch: 60, duration: 800 });
  const step = () => {
    map.setBearing(map.getBearing() + (map.getZoom() < 5 ? 0.35 : 0.18));
    state.orbit = requestAnimationFrame(step);
  };
  state.orbit = requestAnimationFrame(step);
  return true;
}
export function stopOrbit() {
  if (state.orbit) cancelAnimationFrame(state.orbit);
  state.orbit = null;
  document.querySelector('[data-tool="tour"]')?.classList.remove('on');
}

// ---------- Fonds ----------
export function toggleSatellite() {
  if (!map.getLayer('satellite')) return state.satellite;   // style pas encore chargé
  state.satellite = !state.satellite;
  map.setLayoutProperty('satellite', 'visibility', state.satellite ? 'visible' : 'none');
  return state.satellite;
}
export function setSatellite(on) { if (state.satellite !== on) toggleSatellite(); }

export function toggleTerrain() {
  if (!map.getSource('dem')) return state.terrain;
  state.terrain = !state.terrain;
  map.setTerrain(state.terrain ? { source: 'dem', exaggeration: 1.3 } : null);
  return state.terrain;
}

// ---------- Mode immersif : le téléphone pilote la caméra ----------
// pencher le téléphone = incliner la vue, tourner sur soi = tourner la carte
export function setImmersive(on) { state.immersive = on; if (on) stopOrbit(); }
export function isImmersive() { return state.immersive; }
export function applyOrientation({ heading, beta }) {
  if (!state.immersive || heading === null) return;
  const pitch = Math.max(0, Math.min(80, beta ?? 0));
  map.jumpTo({ bearing: heading, pitch });
}

// ---------- Marqueurs ----------
export function updateUserMarker(pos, heading = null) {
  if (!userMarker) {
    const el = document.createElement('div');
    el.className = 'user-dot';
    userCone = document.createElement('div');
    userCone.className = 'cone';
    el.appendChild(userCone);
    userMarker = new maplibregl.Marker({ element: el }).setLngLat([pos.lon, pos.lat]).addTo(map);
  }
  userMarker.setLngLat([pos.lon, pos.lat]);
  if (heading !== null) {
    userCone.style.display = 'block';
    // le cône pointe vers le cap, en tenant compte de la rotation de la carte
    userCone.style.transform = `rotate(${heading - map.getBearing() - 90}deg)`;
  }
}

export function setTarget(lat, lon) {
  if (!targetMarker) {
    const el = document.createElement('div');
    el.className = 'target-pin';
    targetMarker = new maplibregl.Marker({ element: el, anchor: 'bottom' });
  }
  targetMarker.setLngLat([lon, lat]).addTo(map);
}

export function clearPois() { poiMarkers.forEach(m => m.remove()); poiMarkers = []; }

export function showPois(pois, onClick) {
  clearPois();
  pois.forEach((p, i) => {
    const el = document.createElement('div');
    el.className = 'poi';
    el.style.animationDelay = `${i * 30}ms`;
    el.innerHTML = `${p.image ? `<img src="${escapeHtml(p.image)}" alt="">` : '<i></i>'}<span>${escapeHtml(p.title)}</span>`;
    el.addEventListener('click', e => { e.stopPropagation(); onClick(p); });
    poiMarkers.push(new maplibregl.Marker({ element: el }).setLngLat([p.lon, p.lat]).addTo(map));
  });
}

export function getCenter() { const c = map.getCenter(); return { lat: c.lat, lon: c.lng }; }
