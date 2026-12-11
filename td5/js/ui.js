// Tout ce qui touche à l'interface : toasts, fiche, puces d'état, chargement
const $ = id => document.getElementById(id);

export function toast(message, isError = false, duration = 2600) {
  const el = document.createElement('div');
  el.className = 'toast' + (isError ? ' err' : '');
  el.textContent = message;
  $('toasts').appendChild(el);
  setTimeout(() => el.remove(), duration);
}

// state : 'ok' | 'warn' | 'err' | 'busy' | ''
export function setChip(id, state, label) {
  const chip = $('chip-' + id);
  chip.className = 'chip ' + state;
  if (label) chip.textContent = label;
}

// Fiche d'information. actions = [{ label, onClick, primary, href }]
export function showCard({ kicker = '', title, text = '', image = '', actions = [] }) {
  $('card-kicker').textContent = kicker;
  $('card-title').textContent = title;
  $('card-text').textContent = text;
  const img = $('card-img');
  if (image) img.src = image; else img.removeAttribute('src');

  const box = $('card-actions');
  box.innerHTML = '';
  for (const a of actions) {
    const el = document.createElement(a.href ? 'a' : 'button');
    el.textContent = a.label;
    if (a.primary) el.className = 'primary';
    if (a.href) { el.href = a.href; el.target = '_blank'; el.rel = 'noopener'; }
    if (a.onClick) el.addEventListener('click', a.onClick);
    box.appendChild(el);
  }
  $('card').hidden = false;
}

export function hideCard() { $('card').hidden = true; }
$('card-close').addEventListener('click', hideCard);

export function showLoader(title) {
  $('loader-title').textContent = title;
  $('loader-bar').style.width = '0%';
  $('loader-detail').textContent = '';
  $('loader').hidden = false;
}
export function updateLoader(percent, detail = '') {
  $('loader-bar').style.width = Math.max(0, Math.min(100, percent)) + '%';
  $('loader-detail').textContent = detail;
}
export function hideLoader() { $('loader').hidden = true; }

export function setVoiceBubble(html) {
  const b = $('voice-bubble');
  if (!html) { b.hidden = true; return; }
  b.innerHTML = html;
  b.hidden = false;
}

// Échappe le texte pour l'insérer en HTML sans risque
export const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
