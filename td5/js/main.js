// ===== ATLAS·IA — chef d'orchestre =====
// Relie la carte, les capteurs (GPS, boussole, caméra) et les 3 IA (voix, gestes, vision).
import * as M from './map.js';
import { toast, setChip, showCard, hideCard, showLoader, updateLoader, hideLoader, setVoiceBubble, escapeHtml } from './ui.js';
import { position, startGeoloc, onPosition } from './sensors/geoloc.js';
import { orientation, startOrientation, onOrientation, requestOrientationPermission } from './sensors/orientation.js';
import { startCamera, stopCamera } from './sensors/camera.js';
import { getSummary, nearby, firstSentences } from './services/wiki.js';
import { geocode } from './services/geocoder.js';
import { listen, speak, stopSpeaking, parseIntent, voiceSupported } from './ai/voice.js';
import { loadGestures, GestureController } from './ai/gestures.js';
import { loadLens, classify, frameFromVideo, frameFromImage } from './ai/lens.js';
import { startAR, stopAR } from './ar.js';
import { MONUMENTS } from './data/monuments.js';
import { distance, formatDistance } from './utils/geo.js';

const $ = id => document.getElementById(id);
let mode = 'explore';
let gestureCtl = null;
let lensTimer = null;

// ---------------------------------------------------------------
// 1. Démarrage
// ---------------------------------------------------------------
M.initMap();

$('btn-start').addEventListener('click', async () => {
  // iPhone : la boussole doit être autorisée pendant un clic
  const okOrientation = await requestOrientationPermission();
  startOrientation();
  startGeoloc(msg => { setChip('gps', 'warn', 'GPS ✕'); toast('GPS indisponible : ' + msg + ' (position par défaut : Nice)', true, 4000); });
  setChip('gps', 'busy');
  setChip('compass', okOrientation ? 'busy' : 'err');
  setChip('ai', '', 'IA');
  $('splash').remove();

  // Petite intro cinématique : du globe vers notre position
  M.toggleOrbit();
  setTimeout(() => { if (!position.real) M.flyTo({ ...position, zoom: 14, pitch: 60, bearing: -20, duration: 6000 }); }, 1800);
});

let firstFix = true;
onPosition(pos => {
  setChip('gps', 'ok', `GPS ±${Math.round(pos.accuracy)} m`);
  M.updateUserMarker(pos, orientation.heading);
  if (firstFix) {
    firstFix = false;
    M.flyTo({ lat: pos.lat, lon: pos.lon, zoom: 15.5, pitch: 62, bearing: -20, duration: 6000 });
  }
  if (M.isImmersive()) M.map.jumpTo({ center: [pos.lon, pos.lat] });
});

let compassSeen = false;
onOrientation(o => {
  if (!compassSeen) { compassSeen = true; setChip('compass', 'ok', 'Boussole'); }
  M.updateUserMarker(position, o.heading);
  M.applyOrientation(o);
});
// Sur PC il n'y a pas de boussole : on le signale après 3 s
setTimeout(() => { if (!compassSeen) setChip('compass', 'warn', 'Pas de boussole'); }, 3000);

// ---------------------------------------------------------------
// 2. Fiches de lieux (Wikipédia) + lecture vocale
// ---------------------------------------------------------------
async function openPlace({ title, wiki, lat, lon, kicker = 'Lieu', speakIt = true }) {
  const s = await getSummary(wiki || title).catch(() => null);
  const pLat = lat ?? s?.lat, pLon = lon ?? s?.lon;
  const dist = position.real && pLat != null ? ` · à ${formatDistance(distance(position, { lat: pLat, lon: pLon }))}` : '';
  showCard({
    kicker: kicker + dist,
    title: s?.title || title,
    text: s?.extract ? firstSentences(s.extract, 4) : 'Pas de résumé disponible.',
    image: s?.image || '',
    actions: [
      ...(pLat != null ? [{ label: '🛫 Voler en 3D', primary: true, onClick: () => { setMode('explore'); M.flyTo({ lat: pLat, lon: pLon, zoom: 16.5, pitch: 68 }); M.setTarget(pLat, pLon); } }] : []),
      { label: '🔊 Écouter', onClick: () => speak(s?.extract ? firstSentences(s.extract, 3) : title) },
      ...(s?.url ? [{ label: 'Wikipédia ↗', href: s.url }] : []),
    ],
  });
  if (speakIt && s?.extract) speak(firstSentences(s.extract, 2));
}

// "C'est quoi ici ?" : la page Wikipédia la plus proche du centre de la carte
async function describeHere() {
  const c = M.getCenter();
  const list = await nearby(c.lat, c.lon, 2000, 10).catch(() => []);
  if (!list.length) { speak("Je ne trouve rien de connu ici."); toast('Rien de connu ici'); return; }
  list.sort((a, b) => distance(c, a) - distance(c, b));
  openPlace({ title: list[0].title, lat: list[0].lat, lon: list[0].lon, kicker: 'Ici' });
}

async function showAround(center = M.getCenter()) {
  toast('Recherche des lieux autour…');
  const list = await nearby(center.lat, center.lon, 10000, 40).catch(() => []);
  if (!list.length) { toast('Aucun lieu trouvé', true); return; }
  M.showPois(list, p => openPlace({ title: p.title, lat: p.lat, lon: p.lon, kicker: p.description || 'Lieu', speakIt: false }));
  if (M.map.getZoom() < 11.5) M.flyTo({ lat: center.lat, lon: center.lon, zoom: 12.5, pitch: 50, duration: 2500 });
  speak(`J'ai trouvé ${list.length} lieux intéressants.`);
}

// ---------------------------------------------------------------
// 3. Commandes (voix ou texte)
// ---------------------------------------------------------------
// Monument connu ? -> on a déjà un beau cadrage 3D
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
function findMonument(q) {
  const nq = norm(q);
  return MONUMENTS.find(m => norm(m.name) === nq) || MONUMENTS.find(m => nq.length > 3 && (norm(m.name).includes(nq) || nq.includes(norm(m.name))));
}

async function goTo(query) {
  const m = findMonument(query);
  if (m) {
    M.flyTo({ lat: m.lat, lon: m.lon, ...m.view });
    M.setTarget(m.lat, m.lon);
    setTimeout(() => openPlace({ title: m.name, wiki: m.wiki, lat: m.lat, lon: m.lon, kicker: 'Destination' }), 1500);
    return;
  }
  const r = await geocode(query).catch(() => null);
  if (!r) { speak(`Je ne trouve pas ${query}.`); toast(`Lieu introuvable : ${query}`, true); return; }
  M.flyTo({ lat: r.lat, lon: r.lon, zoom: r.zoom, pitch: r.zoom > 12 ? 62 : 35 });
  M.setTarget(r.lat, r.lon);
  speak(`En route vers ${r.name}.`);
  setTimeout(() => openPlace({ title: r.name, lat: r.lat, lon: r.lon, kicker: 'Destination', speakIt: false }), 2000);
}

const HELP = "Dis par exemple : emmène-moi au Colisée, où suis-je, autour de moi, c'est quoi ici, satellite, relief, globe, visite, zoome, ou scanne.";

async function execute(text) {
  const intent = parseIntent(text);
  setVoiceBubble(`« ${escapeHtml(text)} » → <em>${intent.type}${intent.query ? ' : ' + escapeHtml(intent.query) : ''}</em>`);
  setTimeout(() => setVoiceBubble(''), 3500);

  switch (intent.type) {
    case 'goto': return goTo(intent.query);
    case 'locate': M.flyTo({ ...position, zoom: 16, pitch: 60 }); return speak(position.real ? 'Te voilà.' : 'Je n\'ai pas ton GPS, voici Nice.');
    case 'around': return showAround(position.real ? position : M.getCenter());
    case 'here': return describeHere();
    case 'satellite': M.setSatellite(true); syncTools(); return speak('Vue satellite.');
    case 'plan': M.setSatellite(false); syncTools(); return speak('Vue plan.');
    case 'globe': M.showGlobe(); return speak('Vue de la planète.');
    case 'tour': toolAction('tour'); return;
    case 'stop': M.stopOrbit(); stopSpeaking(); return;
    case 'terrain': toolAction('terrain'); return;
    case 'zoomin': return M.zoomBy(1.5);
    case 'zoomout': return M.zoomBy(-1.5);
    case 'lens': return setMode('lens');
    case 'ar': return setMode('ar');
    case 'gestures': return setMode('gestures');
    case 'help': toast(HELP, false, 7000); return speak(HELP);
  }
}

$('search').addEventListener('submit', e => {
  e.preventDefault();
  const v = $('search-input').value.trim();
  if (!v) return;
  $('search-input').blur();
  execute(v);
});

$('btn-mic').addEventListener('click', async () => {
  if (!voiceSupported) { toast('Reconnaissance vocale non supportée ici : tape ta commande 👆', true, 3500); $('search-input').focus(); return; }
  const btn = $('btn-mic');
  if (btn.classList.contains('listening')) return;
  stopSpeaking();
  btn.classList.add('listening');
  setVoiceBubble('🎙️ Je t\'écoute…');
  try {
    const text = await listen({ onInterim: t => setVoiceBubble('🎙️ ' + escapeHtml(t)) });
    if (text) { $('search-input').value = text; await execute(text); }
    else setVoiceBubble('');
  } catch (err) {
    setVoiceBubble('');
    toast(err.message, true);
  } finally {
    btn.classList.remove('listening');
  }
});

// ---------------------------------------------------------------
// 4. Boutons de la carte
// ---------------------------------------------------------------
function syncTools() {
  if (!M.map.getLayer('satellite')) return;
  document.querySelector('[data-tool="satellite"]').classList.toggle('on', M.map.getLayoutProperty('satellite', 'visibility') === 'visible');
}

function toolAction(tool) {
  const btn = document.querySelector(`[data-tool="${tool}"]`);
  switch (tool) {
    case 'globe': M.showGlobe(); break;
    case 'satellite': btn.classList.toggle('on', M.toggleSatellite()); break;
    case 'terrain': btn.classList.toggle('on', M.toggleTerrain()); break;
    case 'locate': M.flyTo({ ...position, zoom: 16, pitch: 60 }); break;
    case 'around': showAround(); break;
    case 'tour': btn.classList.toggle('on', M.toggleOrbit()); break;
    case 'immersive': {
      if (!orientation.available) { toast('Mode immersif : ouvre la page sur ton téléphone 📱', true, 3500); return; }
      const on = !M.isImmersive();
      M.setImmersive(on);
      btn.classList.toggle('on', on);
      if (on) { M.map.jumpTo({ center: [position.lon, position.lat], zoom: Math.max(M.map.getZoom(), 16) }); toast('Tourne et penche ton téléphone 🧭'); }
      break;
    }
  }
}
document.querySelector('[data-tool="terrain"]').classList.add('on');
document.querySelectorAll('[data-tool]').forEach(b => b.addEventListener('click', () => toolAction(b.dataset.tool)));

// ---------------------------------------------------------------
// 5. Modes : Explorer / Gestes / Lens / AR
// ---------------------------------------------------------------
async function setMode(next) {
  if (next === mode) return;
  await leaveMode(mode);
  mode = next;
  document.body.className = 'mode-' + mode;
  document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
  try {
    if (mode === 'gestures') await enterGestures();
    if (mode === 'lens') await enterLens();
    if (mode === 'ar') await enterAR();
  } catch (err) {
    console.error(err);
    hideLoader();
    toast(err.name === 'NotAllowedError' ? 'Caméra refusée (il faut HTTPS + autorisation)' : 'Erreur : ' + err.message, true, 4000);
    setChip('ai', 'err', 'IA ✕');
    setMode('explore');
  }
}
document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));

async function leaveMode(m) {
  if (m === 'gestures') {
    gestureCtl?.stop();
    stopCamera($('gesture-video'));
    $('gesture-preview').hidden = true;
  }
  if (m === 'lens') {
    clearTimeout(lensTimer); lensTimer = null;
    stopCamera($('cam-video'));
    $('camera-view').hidden = true;
    $('lens-frame').hidden = true;
    $('lens-result').hidden = true;
  }
  if (m === 'ar') {
    stopAR();
    stopCamera($('cam-video'));
    $('camera-view').hidden = true;
    $('ar-radar').hidden = true;
  }
}

// ---------- Gestes ----------
async function enterGestures() {
  setChip('ai', 'busy', 'IA gestes');
  showLoader('IA de reconnaissance des mains');
  await loadGestures((p, d) => updateLoader(p, d));
  await startCamera($('gesture-video'), 'user');
  hideLoader();
  $('gesture-preview').hidden = false;
  setChip('ai', 'ok', 'IA gestes');

  gestureCtl = new GestureController($('gesture-video'), $('gesture-canvas'), $('gesture-label'), {
    pan: (dx, dy) => { M.stopOrbit(); M.map.panBy([dx, dy], { duration: 0 }); },
    rotate: (db, dp) => { M.stopOrbit(); M.map.jumpTo({ bearing: M.map.getBearing() + db, pitch: Math.max(0, Math.min(85, M.map.getPitch() + dp)) }); },
    zoom: dz => M.map.jumpTo({ zoom: Math.max(1, Math.min(19, M.map.getZoom() + dz)) }),
    here: () => describeHere(),
    tour: () => toolAction('tour'),
  });
  gestureCtl.start();
  toast('✊ déplacer · ☝️ tourner · 👍👎 zoom · 🙌 zoom 2 mains · ✌️ infos · 🤟 visite', false, 6000);
}

// ---------- Lens ----------
let lensLast = null, lensBusy = false;

async function enterLens() {
  hideCard();
  setChip('ai', 'busy', 'IA vision');
  showLoader('IA de vision CLIP (≈ 90 Mo la 1re fois)');
  await loadLens((p, d) => { if (p !== null) updateLoader(p, d); else $('loader-detail').textContent = d; });
  hideLoader();
  setChip('ai', 'ok', 'IA vision');
  $('camera-view').hidden = false;
  $('ar-radar').hidden = true;
  $('lens-frame').hidden = false;
  $('lens-frame').classList.remove('found');
  renderLensPanel(null);
  await startCamera($('cam-video'), 'environment');
  lensLast = null;
  scanLoop();
}

async function scanLoop() {
  if (mode !== 'lens') return;
  if (!lensBusy) {
    lensBusy = true;
    try {
      const res = await classify(frameFromVideo($('cam-video')));
      if (mode === 'lens') handleLensResult(res);
    } catch (e) { console.error(e); }
    lensBusy = false;
  }
  if (mode === 'lens' && !$('lens-frame').classList.contains('found')) lensTimer = setTimeout(scanLoop, 600);
}

// On valide si le même monument sort 2 fois de suite (plus fiable)
function handleLensResult(res, fromPhoto = false) {
  renderLensPanel(res);
  const id = res.best?.monument.name || null;
  if (id && (id === lensLast || fromPhoto)) onMonumentFound(res.best.monument, res.best.score);
  lensLast = id;
}

function renderLensPanel(res) {
  const box = $('lens-result');
  box.hidden = false;
  const rows = res ? res.top.map(t => `
    <div class="lens-row"><span>${escapeHtml(t.monument ? t.monument.name : '✗ ' + t.prompt.replace('a photo of ', ''))}</span>
    <div class="meter"><i style="width:${(t.score * 100).toFixed(0)}%"></i></div><em>${(t.score * 100).toFixed(0)}%</em></div>`).join('')
    : '<div class="lens-row">Vise un monument (ou une photo de monument sur un écran)</div>';
  box.innerHTML = `<b>🔍 L'IA voit…</b>${rows}<div class="lens-btns"><button id="lens-photo">📁 Analyser une photo</button></div>`;
  $('lens-photo').onclick = () => $('lens-file').click();
}

$('lens-file').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  if (mode !== 'lens') await setMode('lens');
  const img = new Image();
  img.src = URL.createObjectURL(file);
  await img.decode();
  toast('Analyse de la photo…');
  const res = await classify(frameFromImage(img));
  handleLensResult(res, true);
  if (!res.best) toast('Pas de monument reconnu sur cette photo', true);
});

function onMonumentFound(m, score) {
  $('lens-frame').classList.add('found');
  clearTimeout(lensTimer);
  if (navigator.vibrate) navigator.vibrate([60, 40, 60]);
  speak(`C'est ${m.name} ! Je t'y emmène.`);
  toast(`✅ ${m.name} (${Math.round(score * 100)} %)`);
  setTimeout(async () => {
    await setMode('explore');
    M.setSatellite(true); syncTools();
    M.flyTo({ lat: m.lat, lon: m.lon, ...m.view, duration: 6000 });
    M.setTarget(m.lat, m.lon);
    setTimeout(() => { openPlace({ title: m.name, wiki: m.wiki, lat: m.lat, lon: m.lon, kicker: `Reconnu par l'IA · ${Math.round(score * 100)} %` }); M.toggleOrbit(); }, 6200);
  }, 1300);
}

// ---------- AR ----------
async function enterAR() {
  hideCard();
  if (!position.real) toast('Sans GPS, l\'AR utilise Nice comme position', true, 3500);
  if (!orientation.available) toast('Pas de boussole : l\'AR marche sur téléphone 📱', true, 3500);
  $('camera-view').hidden = false;
  $('ar-radar').hidden = false;
  $('lens-frame').hidden = true;
  $('lens-result').hidden = true;
  await startCamera($('cam-video'), 'environment');
  await startAR(p => openPlace({ title: p.title, lat: p.lat, lon: p.lon, kicker: p.description || 'Autour de toi', speakIt: true }));
  toast('Tourne-toi : les vrais lieux apparaissent 📡');
}

// Accès rapide pour les tests dans la console
window.atlas = { M, execute, setMode };
