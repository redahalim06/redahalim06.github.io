// Données réelles depuis l'API Wikipédia (gratuite, CORS autorisé avec origin=*)
import { WIKI_LANG } from '../config.js';

const API = `https://${WIKI_LANG}.wikipedia.org/w/api.php`;
const REST = `https://${WIKI_LANG}.wikipedia.org/api/rest_v1`;

// Résumé d'une page : { title, extract, image, url, lat, lon }
export async function getSummary(title) {
  let res = await fetch(`${REST}/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`);
  if (!res.ok) {
    // Titre inexact : on cherche la page la plus proche
    const found = await searchTitle(title);
    if (!found) return null;
    res = await fetch(`${REST}/page/summary/${encodeURIComponent(found.replace(/ /g, '_'))}`);
    if (!res.ok) return null;
  }
  const d = await res.json();
  return {
    title: d.title,
    extract: d.extract || '',
    image: d.thumbnail?.source || '',
    url: d.content_urls?.desktop?.page || '',
    lat: d.coordinates?.lat,
    lon: d.coordinates?.lon,
  };
}

async function searchTitle(query) {
  const url = `${API}?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=1&format=json&origin=*`;
  const d = await (await fetch(url)).json();
  return d.query?.search?.[0]?.title || null;
}

// Pages Wikipédia géolocalisées autour d'un point (rayon max 10 km imposé par l'API)
export async function nearby(lat, lon, radius = 10000, limit = 40) {
  const params = new URLSearchParams({
    action: 'query', format: 'json', origin: '*',
    generator: 'geosearch', ggscoord: `${lat}|${lon}`, ggsradius: String(Math.min(radius, 10000)), ggslimit: String(limit),
    prop: 'coordinates|pageimages|description', piprop: 'thumbnail', pithumbsize: '160',
  });
  const d = await (await fetch(`${API}?${params}`)).json();
  const pages = Object.values(d.query?.pages || {});
  return pages
    .filter(p => p.coordinates?.length)
    .map(p => ({
      title: p.title,
      description: p.description || '',
      image: p.thumbnail?.source || '',
      lat: p.coordinates[0].lat,
      lon: p.coordinates[0].lon,
    }));
}

// Les 2 premières phrases d'un texte (pour la lecture vocale)
export function firstSentences(text, n = 2) {
  const parts = text.match(/[^.!?]+[.!?]+/g) || [text];
  return parts.slice(0, n).join(' ').trim();
}
