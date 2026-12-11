// IA de vision : reconnaissance des mains et des gestes avec MediaPipe (Google), 100 % dans le navigateur.
// Le modèle détecte 21 points par main + reconnaît 7 gestes (poing, main ouverte, pouce levé...).
import { CDN } from '../config.js';

let recognizer = null;

export async function loadGestures(onProgress) {
  if (recognizer) return;
  onProgress?.(10, 'Téléchargement de MediaPipe…');
  const { FilesetResolver, GestureRecognizer } = await import(CDN.mediapipe);
  onProgress?.(40, 'Chargement du moteur WebAssembly…');
  const vision = await FilesetResolver.forVisionTasks(CDN.mediapipeWasm);
  onProgress?.(70, 'Chargement du modèle de gestes…');
  const options = (delegate) => ({
    baseOptions: { modelAssetPath: CDN.gestureModel, delegate },
    runningMode: 'VIDEO',
    numHands: 2,
  });
  try { recognizer = await GestureRecognizer.createFromOptions(vision, options('GPU')); }
  catch { recognizer = await GestureRecognizer.createFromOptions(vision, options('CPU')); }
  onProgress?.(100, 'Prêt');
}

// Noms affichés pour chaque geste
const LABELS = {
  Closed_Fist: '✊ Attraper / déplacer', Open_Palm: '🖐️ Repos', Pointing_Up: '☝️ Tourner / incliner',
  Thumb_Up: '👍 Zoom +', Thumb_Down: '👎 Zoom −', Victory: '✌️ C\'est quoi ici ?', ILoveYou: '🤟 Visite', None: '…',
};

// Connexions entre les 21 points de la main (pour dessiner le squelette)
const BONES = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];

/**
 * Boucle de détection. actions = callbacks appelés selon les gestes :
 *  pan(dx, dy) · rotate(dBearing, dPitch) · zoom(delta) · here() · tour()
 */
export class GestureController {
  constructor(video, canvas, label, actions) {
    Object.assign(this, { video, canvas, label, actions });
    this.ctx = canvas.getContext('2d');
    this.running = false;
    this.prev = null;           // position précédente de la main
    this.prevSpread = null;     // écart précédent entre 2 mains
    this.hold = { name: null, since: 0 };
    this.cooldown = 0;
    this.lastVideoTime = -1;
  }

  start() { this.running = true; this.loop(); }
  stop() { this.running = false; this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height); }

  loop = () => {
    if (!this.running) return;
    requestAnimationFrame(this.loop);
    const v = this.video;
    if (!v.videoWidth || v.currentTime === this.lastVideoTime) return; // pas de nouvelle image
    this.lastVideoTime = v.currentTime;
    const now = performance.now();
    const result = recognizer.recognizeForVideo(v, now);
    this.draw(result);
    this.interpret(result, now);
  };

  // Centre de la paume (moyenne poignet + bases des doigts), en coordonnées "écran miroir" 0..1
  palm(lm) {
    const ids = [0, 5, 9, 13, 17];
    const x = ids.reduce((s, i) => s + lm[i].x, 0) / ids.length;
    const y = ids.reduce((s, i) => s + lm[i].y, 0) / ids.length;
    return { x: 1 - x, y };   // 1 - x car l'aperçu est affiché en miroir
  }

  interpret(result, now) {
    const hands = result.landmarks || [];
    const gesture = result.gestures?.[0]?.[0];
    const name = gesture && gesture.score > 0.55 ? gesture.categoryName : 'None';

    // --- Deux mains : écarter / rapprocher = zoom ---
    if (hands.length === 2) {
      const a = this.palm(hands[0]), b = this.palm(hands[1]);
      const spread = Math.hypot(a.x - b.x, a.y - b.y);
      if (this.prevSpread !== null) this.actions.zoom((spread - this.prevSpread) * 8);
      this.prevSpread = spread;
      this.prev = null;
      this.label.textContent = '🙌 Zoom à deux mains';
      return;
    }
    this.prevSpread = null;

    if (!hands.length) { this.prev = null; this.label.textContent = 'Montre ta main ✋'; return; }
    this.label.textContent = LABELS[name] || name;

    const p = this.palm(hands[0]);
    const W = window.innerWidth, H = window.innerHeight;

    if (this.prev) {
      const dx = (p.x - this.prev.x), dy = (p.y - this.prev.y);
      if (name === 'Closed_Fist') this.actions.pan(-dx * W * 1.6, -dy * H * 1.6);     // on "tire" la carte
      if (name === 'Pointing_Up') this.actions.rotate(dx * 260, -dy * 160);
    }
    this.prev = p;

    if (name === 'Thumb_Up') this.actions.zoom(0.035);
    if (name === 'Thumb_Down') this.actions.zoom(-0.035);

    // Gestes "déclencheurs" : il faut les tenir 0,7 s (évite les faux positifs)
    if (name !== this.hold.name) this.hold = { name, since: now };
    const held = now - this.hold.since > 700;
    if (held && now > this.cooldown) {
      if (name === 'Victory') { this.actions.here(); this.cooldown = now + 3000; }
      if (name === 'ILoveYou') { this.actions.tour(); this.cooldown = now + 3000; }
    }
  }

  draw(result) {
    const c = this.canvas, ctx = this.ctx;
    c.width = this.video.videoWidth; c.height = this.video.videoHeight;
    ctx.clearRect(0, 0, c.width, c.height);
    for (const lm of result.landmarks || []) {
      ctx.strokeStyle = '#5be1ff'; ctx.lineWidth = 4;
      for (const [i, j] of BONES) {
        ctx.beginPath();
        ctx.moveTo(lm[i].x * c.width, lm[i].y * c.height);
        ctx.lineTo(lm[j].x * c.width, lm[j].y * c.height);
        ctx.stroke();
      }
      ctx.fillStyle = '#a77bff';
      for (const pt of lm) { ctx.beginPath(); ctx.arc(pt.x * c.width, pt.y * c.height, 5, 0, Math.PI * 2); ctx.fill(); }
    }
  }
}
