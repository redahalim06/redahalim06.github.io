import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Scène
const scene = new THREE.Scene();

// Caméra
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.z = 4;

// Lumière
const light = new THREE.AmbientLight(0xffffff, 1);
scene.add(light);

// Renderer
const renderer = new THREE.WebGLRenderer();
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// Contrôle à la souris
const controls = new OrbitControls(camera, renderer.domElement);
controls.enablePan = false;     // pas de déplacement latéral
controls.enableDamping = true;  // mouvement fluide
controls.minDistance = 1.5;     // zoom max
controls.maxDistance = 8;       // zoom min

// Terre : sphère
const geometry = new THREE.SphereGeometry(1, 64, 64);
const texture = new THREE.TextureLoader().load('earth.jpg');
const material = new THREE.MeshStandardMaterial({ map: texture });
const earth = new THREE.Mesh(geometry, material);
scene.add(earth);

// Convertit lat/lon (en degrés) en position 3D
function latLonToXYZ(lat, lon, rayon) {
  const latRad = lat * Math.PI / 180;
  const lonRad = lon * Math.PI / 180;

  const x = rayon * Math.cos(latRad) * Math.cos(lonRad);
  const y = rayon * Math.sin(latRad);
  const z = -rayon * Math.cos(latRad) * Math.sin(lonRad);

  return new THREE.Vector3(x, y, z);
}

// Marqueur à une position donnée
function ajouterMarqueur(lat, lon, couleur) {
  const position = latLonToXYZ(lat, lon, 1);
  const marqueur = new THREE.Mesh(
    new THREE.SphereGeometry(0.03, 16, 16),
    new THREE.MeshBasicMaterial({ color: couleur })
  );
  marqueur.position.copy(position);
  earth.add(marqueur);
}

// Test : marqueur sur Paris
ajouterMarqueur(48.85, 2.35, 0xff0000); // rouge

// Ma position
navigator.geolocation.getCurrentPosition(
  function (position) {
    const lat = position.coords.latitude;
    const lon = position.coords.longitude;
    console.log('Ma position :', lat, lon);
    ajouterMarqueur(lat, lon, 0x0000ff); // bleu
  },
  function (erreur) {
    console.log('Erreur géoloc :', erreur.message);
  }
);

// Clé API (celle du prof marche en local, crée la tienne pour GitHub Pages)
const API_KEY = 'rc_live_3c016bda6b3d41239f68bcac382a955a';

// Pays à afficher
const pays = [
  'france', 'japan', 'brazil', 'egypt', 'canada', 'australia',
  'germany', 'italy', 'spain', 'india', 'china', 'mexico',
  'argentina', 'south africa', 'morocco', 'norway', 'turkey', 'vietnam','algeria','tunisia'
  ,'vietnam'
];

// Ajoute un drapeau à une position lat/lon
function ajouterDrapeau(lat, lon, urlDrapeau) {
  const position = latLonToXYZ(lat, lon, 1.05);
  const textureDrapeau = new THREE.TextureLoader().load(urlDrapeau);
  const materialDrapeau = new THREE.SpriteMaterial({ map: textureDrapeau });
  const drapeau = new THREE.Sprite(materialDrapeau);
  drapeau.position.copy(position);
  drapeau.scale.set(0.15, 0.1, 1);
  earth.add(drapeau);
}

// Récupère chaque pays et affiche son drapeau
async function chargerPays() {
  for (const nom of pays) {
    try {
      const url = 'https://api.restcountries.com/countries/v5?q=' + nom + '&limit=1&api_key=' + API_KEY;
      const reponse = await fetch(url);
      console.log(nom, 'statut :', reponse.status);

      const json = await reponse.json();
      const country = json.data.objects[0];

      const lat = country.coordinates.lat;
      const lng = country.coordinates.lng;
      const code = country.codes.alpha_2.toLowerCase();
      const urlDrapeau = 'https://flagcdn.com/w160/' + code + '.png';

      console.log(country.names.common, lat, lng, urlDrapeau);
      ajouterDrapeau(lat, lng, urlDrapeau);
    } catch (erreur) {
      console.log('Erreur pour', nom, ':', erreur);
    }
  }
}

chargerPays();

// Animation
function animate() {
  controls.update(); // obligatoire avec enableDamping
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(animate);