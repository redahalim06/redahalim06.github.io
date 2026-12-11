# ATLAS·IA — TD5 (IA + géoloc + 3D)

Une carte du monde en 3D (globe → ville avec bâtiments et relief) qu'on pilote avec **la voix**, **les mains** et **le téléphone**.
Elle **reconnaît les monuments** avec la caméra et affiche **les vrais lieux autour de soi en réalité augmentée**.
Tout tourne **dans le navigateur** : aucun serveur, aucune clé API.

👉 Démo : `https://redahalim06.github.io/td5/` (HTTPS obligatoire pour caméra, micro, GPS et boussole)

## Les 4 modes

| Mode | Ce que ça fait | Techno |
|---|---|---|
| 🗺️ Explorer | Globe 3D réaliste, zoom jusqu'aux bâtiments 3D, relief, vue satellite, visite orbitale, lieux Wikipédia autour | MapLibre GL 6 (globe + terrain), OpenFreeMap, Esri, AWS Terrain |
| 🎙️ Voix (micro) | « Emmène-moi au Colisée », « où suis-je », « autour de moi », « c'est quoi ici », « satellite », « visite »… L'appli répond à voix haute | Web Speech API (speech-to-text + synthèse) + analyseur d'intentions |
| ✋ Gestes | ✊ poing = attraper et déplacer · ☝️ = tourner/incliner · 👍/👎 = zoom · 🙌 deux mains = zoom · ✌️ = « c'est quoi ici ? » · 🤟 = visite | MediaPipe Gesture Recognizer (21 points par main) |
| 🔍 Lens | Vise un monument (ou une photo à l'écran) → l'IA le reconnaît → la carte vole jusqu'à lui en 3D + fiche Wikipédia lue à voix haute | CLIP (transformers.js), classification *zero-shot* sur 45 monuments |
| 📡 AR | Caméra arrière + GPS + boussole : les lieux Wikipédia réels à 10 km flottent dans leur vraie direction, avec distance et radar | DeviceOrientation (formule du TD4), Geolocation, API Wikipédia |
| 🧭 Immersif | Sur la carte : tourner sur soi = tourner la carte, pencher le téléphone = incliner la vue 3D | DeviceOrientation |

## Architecture

```
td5/
├── index.html            structure de la page
├── css/style.css         interface (mobile d'abord)
└── js/
    ├── main.js           chef d'orchestre : modes, commandes, fiches
    ├── config.js         URLs des librairies et des fonds de carte
    ├── map.js            carte 3D : globe, satellite, relief, marqueurs, caméra
    ├── ar.js             réalité augmentée
    ├── ui.js             toasts, fiche, chargement
    ├── ai/
    │   ├── voice.js      parole -> texte -> intention + réponse vocale
    │   ├── gestures.js   MediaPipe : mains -> actions sur la carte
    │   └── lens.js       CLIP : image -> monument
    ├── sensors/          geoloc.js · orientation.js · camera.js
    ├── services/         wiki.js (Wikipédia) · geocoder.js (Nominatim)
    ├── data/monuments.js 45 monuments (coordonnées, description pour l'IA, cadrage 3D)
    └── utils/geo.js      distance (haversine), cap, angles
```

## Comment marche la reconnaissance (CLIP)

CLIP transforme une image **et** un texte en vecteurs de 512 nombres placés dans le même « espace ».
Une photo de la tour Eiffel et la phrase « a photo of the Eiffel Tower in Paris » donnent des vecteurs proches.

1. Au 1er lancement, on encode les 45 descriptions de monuments + 10 descriptions « pièges » (une personne, une pièce, un écran…) → gardées en `localStorage`.
2. À chaque image de la caméra : vecteur de l'image → similarité cosinus avec chaque texte → softmax → probabilités.
3. Si le meilleur résultat est un monument à plus de 45 % **deux fois de suite**, c'est validé.

Pas d'entraînement : pour ajouter un monument, il suffit d'ajouter une ligne dans `data/monuments.js`.

## Tester

- **Téléphone** : ouvrir l'URL GitHub Pages (HTTPS) dans Chrome (Android) ou Safari (iPhone), appuyer sur *Démarrer* et accepter les autorisations.
- **Mac** : `python3 -m http.server 8000` à la racine du dépôt puis `http://localhost:8000/td5/` (localhost est considéré comme sécurisé).
- Console : `atlas.execute("emmène-moi à Tokyo")`.

Le modèle de vision (~90 Mo) et celui des gestes (~8 Mo) sont téléchargés une seule fois puis gardés en cache.
