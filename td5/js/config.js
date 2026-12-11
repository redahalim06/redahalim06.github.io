// Tous les liens externes au même endroit (versions vérifiées sur npm le 11/12/2026)
export const CDN = {
  mediapipe: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/vision_bundle.mjs',
  mediapipeWasm: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm',
  gestureModel: 'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task',
  transformers: 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js',
};

// Fonds de carte gratuits, sans clé API
export const TILES = {
  style: 'https://tiles.openfreemap.org/styles/liberty',                 // OpenStreetMap vectoriel + bâtiments 3D
  satellite: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  terrain: 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png', // altitude (AWS Open Data)
};

// Modèle de vision IA (CLIP : relie images et textes)
export const CLIP_MODEL = 'Xenova/clip-vit-base-patch32';

// Position par défaut si le GPS est refusé : Nice
export const DEFAULT_POS = { lat: 43.6961, lon: 7.2659 };

export const WIKI_LANG = 'fr';
