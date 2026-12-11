// IA de vision "zero-shot" : CLIP (OpenAI) compare une image à des descriptions texte.
// Aucun entraînement : on lui donne la liste des monuments en texte, il dit lequel ressemble le plus à l'image.
//  1) chaque description texte -> vecteur de 512 nombres (calculé 1 seule fois, gardé en cache)
//  2) l'image de la caméra    -> vecteur de 512 nombres
//  3) similarité cosinus + softmax -> probabilité pour chaque monument
import { CDN, CLIP_MODEL } from '../config.js';
import { MONUMENTS, NEGATIVES } from '../data/monuments.js';

let T = null;                 // module transformers.js
let processor, visionModel;
let textEmbeds = null;        // [nbLabels][512]
const labels = [
  ...MONUMENTS.map(m => ({ monument: m, prompt: `a photo of ${m.prompt}` })),
  ...NEGATIVES.map(n => ({ monument: null, prompt: `a photo of ${n}` })),
];
const CACHE_KEY = 'atlas-clip-text-v1-' + labels.length;

// Affiche la progression du téléchargement (les fichiers sont ensuite en cache navigateur)
function progressHandler(onProgress, base, span) {
  return info => {
    if (info.status === 'progress_total') onProgress?.(base + info.progress * span / 100, 'Téléchargement du modèle…');
    else if (info.status === 'progress' && info.file) onProgress?.(null, `${info.file.split('/').pop()} ${Math.round(info.progress)}%`);
  };
}

export async function loadLens(onProgress) {
  if (visionModel) return;
  onProgress?.(2, 'Chargement de transformers.js…');
  T = await import(CDN.transformers);
  T.env.allowLocalModels = false;
  const opts = { device: 'wasm', dtype: 'q8' };   // modèle quantifié 8 bits : 4x plus léger

  // Vecteurs texte : depuis le cache si on les a déjà calculés une fois
  try { textEmbeds = JSON.parse(localStorage.getItem(CACHE_KEY)); } catch { textEmbeds = null; }
  if (!textEmbeds) {
    onProgress?.(5, 'Encodage des monuments (une seule fois)…');
    const tokenizer = await T.AutoTokenizer.from_pretrained(CLIP_MODEL);
    const textModel = await T.CLIPTextModelWithProjection.from_pretrained(CLIP_MODEL,
      { ...opts, progress_callback: progressHandler(onProgress, 5, 40) });
    const inputs = tokenizer(labels.map(l => l.prompt), { padding: true, truncation: true });
    const { text_embeds } = await textModel(inputs);
    const [n, d] = text_embeds.dims;
    textEmbeds = [];
    for (let i = 0; i < n; i++) textEmbeds.push(normalize(Array.from(text_embeds.data.slice(i * d, (i + 1) * d))));
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(textEmbeds.map(v => v.map(x => +x.toFixed(5))))); } catch { /* stockage plein */ }
    textModel.dispose?.();
  }

  onProgress?.(50, 'Chargement du modèle de vision…');
  processor = await T.AutoProcessor.from_pretrained(CLIP_MODEL);
  visionModel = await T.CLIPVisionModelWithProjection.from_pretrained(CLIP_MODEL,
    { ...opts, progress_callback: progressHandler(onProgress, 50, 48) });
  onProgress?.(100, 'Prêt');
}

function normalize(v) {
  const n = Math.hypot(...v) || 1;
  return v.map(x => x / n);
}

// Analyse une image (canvas). Renvoie le top 3 + un verdict.
export async function classify(canvas) {
  const image = T.RawImage.fromCanvas(canvas);
  const inputs = await processor(image);
  const { image_embeds } = await visionModel(inputs);
  const img = normalize(Array.from(image_embeds.data));

  // similarité cosinus x 100 (température de CLIP) puis softmax
  const logits = textEmbeds.map(t => 100 * t.reduce((s, x, i) => s + x * img[i], 0));
  const max = Math.max(...logits);
  const exps = logits.map(l => Math.exp(l - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  const ranked = labels
    .map((l, i) => ({ ...l, score: exps[i] / sum }))
    .sort((a, b) => b.score - a.score);

  const best = ranked[0];
  const isMonument = best.monument && best.score > 0.45;
  return { top: ranked.slice(0, 3), best: isMonument ? best : null };
}

// Copie l'image vidéo (partie centrale carrée = le viseur) dans un canvas
const grab = document.createElement('canvas');
export function frameFromVideo(video) {
  const s = Math.min(video.videoWidth, video.videoHeight);
  grab.width = grab.height = 336;
  grab.getContext('2d').drawImage(video, (video.videoWidth - s) / 2, (video.videoHeight - s) / 2, s, s, 0, 0, 336, 336);
  return grab;
}

export function frameFromImage(img) {
  grab.width = img.naturalWidth; grab.height = img.naturalHeight;
  grab.getContext('2d').drawImage(img, 0, 0);
  return grab;
}
