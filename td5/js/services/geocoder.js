// Transforme un nom de lieu en coordonnées (Nominatim / OpenStreetMap, sans clé)
// Règle d'usage : 1 requête par seconde max -> on n'appelle que sur une commande de l'utilisateur.
export async function geocode(query) {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=fr&q=${encodeURIComponent(query)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Géocodage indisponible');
  const [r] = await res.json();
  if (!r) return null;

  // La "boîte" du lieu donne une idée de sa taille -> zoom adapté
  const [south, north, west, east] = r.boundingbox.map(Number);
  const span = Math.max(north - south, east - west);
  const zoom = Math.max(3, Math.min(17, Math.log2(360 / span) - 0.5));

  return { name: r.name || r.display_name.split(',')[0], label: r.display_name, lat: +r.lat, lon: +r.lon, zoom };
}
