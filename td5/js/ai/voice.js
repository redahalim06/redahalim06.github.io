// IA vocale : reconnaissance de la parole (Web Speech API) + compréhension de la commande + synthèse vocale
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const voiceSupported = !!SR;

// Écoute une phrase et la renvoie en texte. onInterim affiche le texte pendant qu'on parle.
export function listen({ onInterim } = {}) {
  return new Promise((resolve, reject) => {
    if (!SR) { reject(new Error('Reconnaissance vocale non supportée (utilise Chrome ou Safari)')); return; }
    const rec = new SR();
    rec.lang = 'fr-FR';
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    let final = '';
    rec.onresult = e => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) final += t; else interim += t;
      }
      onInterim?.(final + interim);
    };
    rec.onerror = e => reject(new Error(e.error === 'not-allowed' ? 'Micro refusé' : 'Erreur micro : ' + e.error));
    rec.onend = () => resolve(final.trim());
    rec.start();
  });
}

// Réponse parlée
let frVoice = null;
function pickVoice() {
  const voices = speechSynthesis.getVoices();
  frVoice = voices.find(v => v.lang === 'fr-FR' && /google|amélie|thomas|audrey/i.test(v.name))
         || voices.find(v => v.lang.startsWith('fr')) || null;
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

export function speak(text) {
  if (!('speechSynthesis' in window) || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'fr-FR';
  if (frVoice) u.voice = frVoice;
  u.rate = 1.05;
  speechSynthesis.speak(u);
}
export function stopSpeaking() { if ('speechSynthesis' in window) speechSynthesis.cancel(); }

// ---------- Compréhension : phrase -> intention ----------
// On enlève accents/majuscules pour comparer facilement
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ' ').trim();

// Chaque règle : un motif + le type d'intention. L'ordre compte (du plus précis au plus général).
const RULES = [
  [/\b(ou suis[- ]je|ma position|chez moi|localise[- ]moi)\b/, 'locate'],
  [/\b(autour de moi|a proximite|pres d ici|quoi voir|alentours?)\b/, 'around'],
  [/\b(c est quoi|qu est[- ]ce que c est|raconte|parle[- ]moi|decris)\b.*\b(ici|ca|endroit|lieu)\b/, 'here'],
  [/\b(satellite|vue aerienne|photo)\b/, 'satellite'],
  [/\b(plan|carte normale|vue carte)\b/, 'plan'],
  [/\b(globe|planete|terre entiere|espace|vue du ciel)\b/, 'globe'],
  [/\b(visite|tourne|fais le tour|orbite|rotation)\b/, 'tour'],
  [/\b(stop|arrete|pause)\b/, 'stop'],
  [/\b(relief|montagnes?|terrain)\b/, 'terrain'],
  [/\b(dezoome|recule|eloigne|zoom arriere)\b/, 'zoomout'],
  [/\b(zoome|rapproche|approche|zoom avant)\b/, 'zoomin'],
  [/\b(scanne|reconnais|lens|camera)\b/, 'lens'],
  [/\b(realite augmentee|\bar\b)\b/, 'ar'],
  [/\b(gestes?|mains?)\b/, 'gestures'],
  [/\b(aide|que sais[- ]tu faire|commandes)\b/, 'help'],
];

// Verbes de déplacement -> on extrait le nom du lieu qui suit
const GOTO = /^(?:.*?\b)?(?:emmene[- ]moi|amene[- ]moi|va|vas|aller|allons|vole|envole[- ]toi|montre[- ]moi|affiche|direction|cherche|trouve)\b\s*(?:a|au|aux|en|vers|sur|jusqu a|la|le|les|l)?\s+(.+)$/;

// Ces intentions passent avant les verbes de déplacement ("montre-moi autour de moi")
const PRIORITY = new Set(['locate', 'around', 'here', 'stop', 'help']);
const cleanPlace = s => s.replace(/[?.!]+$/, '').replace(/^(la|le|les|l['’]|du|de la|des)\s*/i, '').trim();

export function parseIntent(raw) {
  const text = norm(raw);
  if (!text) return { type: 'none' };

  for (const [re, type] of RULES) if (PRIORITY.has(type) && re.test(text)) return { type };

  const go = text.match(GOTO);
  if (go) {
    // on récupère le nom du lieu dans le texte original (avec accents)
    const place = raw.trim().split(/\s+/).slice(-go[1].split(/\s+/).length).join(' ');
    return { type: 'goto', query: cleanPlace(place) };
  }
  for (const [re, type] of RULES) if (re.test(text)) return { type };

  // Rien reconnu : on considère que c'est un nom de lieu
  return { type: 'goto', query: cleanPlace(raw.trim()) };
}
