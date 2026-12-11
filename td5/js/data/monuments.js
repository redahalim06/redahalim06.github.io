// Monuments que l'IA (CLIP) sait reconnaître.
// prompt = description en anglais (CLIP a été entraîné en anglais)
// wiki   = titre de la page Wikipédia FR
// view   = cadrage 3D de la caméra quand on vole jusqu'au lieu
export const MONUMENTS = [
  // --- Côte d'Azur (à côté de l'IUT) ---
  { name: 'Promenade des Anglais', wiki: 'Promenade des Anglais', lat: 43.6950, lon: 7.2650, prompt: 'the Promenade des Anglais seaside boulevard with palm trees in Nice', view: { zoom: 16, pitch: 65, bearing: 60 } },
  { name: 'Place Masséna', wiki: 'Place Masséna', lat: 43.6975, lon: 7.2700, prompt: 'Place Massena square in Nice with red buildings and checkerboard pavement', view: { zoom: 17, pitch: 60, bearing: 20 } },
  { name: 'Colline du Château', wiki: 'Colline du Château', lat: 43.6950, lon: 7.2810, prompt: 'the castle hill waterfall in Nice', view: { zoom: 16, pitch: 70, bearing: -40 } },
  { name: 'Fort Carré d\'Antibes', wiki: 'Fort Carré', lat: 43.5893, lon: 7.1287, prompt: 'the star shaped Fort Carre fortress in Antibes', view: { zoom: 16, pitch: 60, bearing: 0 } },
  { name: 'Casino de Monte-Carlo', wiki: 'Casino de Monte-Carlo', lat: 43.7397, lon: 7.4286, prompt: 'the Monte Carlo casino in Monaco', view: { zoom: 17, pitch: 65, bearing: 30 } },

  // --- France ---
  { name: 'Tour Eiffel', wiki: 'Tour Eiffel', lat: 48.8584, lon: 2.2945, prompt: 'the Eiffel Tower in Paris', view: { zoom: 16.5, pitch: 70, bearing: -45 } },
  { name: 'Arc de Triomphe', wiki: 'Arc de triomphe de l\'Étoile', lat: 48.8738, lon: 2.2950, prompt: 'the Arc de Triomphe in Paris', view: { zoom: 17, pitch: 65, bearing: 120 } },
  { name: 'Notre-Dame de Paris', wiki: 'Cathédrale Notre-Dame de Paris', lat: 48.8530, lon: 2.3499, prompt: 'Notre-Dame cathedral in Paris', view: { zoom: 17, pitch: 65, bearing: -70 } },
  { name: 'Pyramide du Louvre', wiki: 'Pyramide du Louvre', lat: 48.8611, lon: 2.3358, prompt: 'the glass pyramid of the Louvre museum', view: { zoom: 17, pitch: 60, bearing: -60 } },
  { name: 'Sacré-Cœur', wiki: 'Basilique du Sacré-Cœur de Montmartre', lat: 48.8867, lon: 2.3431, prompt: 'the Sacre-Coeur basilica on Montmartre hill', view: { zoom: 16.5, pitch: 65, bearing: 0 } },
  { name: 'Mont-Saint-Michel', wiki: 'Mont-Saint-Michel', lat: 48.6361, lon: -1.5115, prompt: 'Mont Saint-Michel island abbey', view: { zoom: 15, pitch: 65, bearing: 10 } },
  { name: 'Château de Versailles', wiki: 'Château de Versailles', lat: 48.8049, lon: 2.1204, prompt: 'the Palace of Versailles', view: { zoom: 16, pitch: 60, bearing: -90 } },

  // --- Europe ---
  { name: 'Colisée', wiki: 'Colisée', lat: 41.8902, lon: 12.4922, prompt: 'the Colosseum in Rome', view: { zoom: 17, pitch: 60, bearing: 40 } },
  { name: 'Tour de Pise', wiki: 'Tour de Pise', lat: 43.7230, lon: 10.3966, prompt: 'the Leaning Tower of Pisa', view: { zoom: 17, pitch: 65, bearing: 0 } },
  { name: 'Grand Canal de Venise', wiki: 'Grand Canal (Venise)', lat: 45.4380, lon: 12.3359, prompt: 'gondolas on the Grand Canal in Venice', view: { zoom: 16, pitch: 60, bearing: 30 } },
  { name: 'Sagrada Família', wiki: 'Sagrada Família', lat: 41.4036, lon: 2.1744, prompt: 'the Sagrada Familia basilica in Barcelona', view: { zoom: 17, pitch: 65, bearing: 45 } },
  { name: 'Big Ben', wiki: 'Big Ben', lat: 51.5007, lon: -0.1246, prompt: 'Big Ben clock tower in London', view: { zoom: 17, pitch: 65, bearing: -100 } },
  { name: 'Tower Bridge', wiki: 'Tower Bridge', lat: 51.5055, lon: -0.0754, prompt: 'Tower Bridge over the Thames in London', view: { zoom: 16.5, pitch: 60, bearing: 0 } },
  { name: 'Stonehenge', wiki: 'Stonehenge', lat: 51.1789, lon: -1.8262, prompt: 'Stonehenge stone circle', view: { zoom: 17, pitch: 55, bearing: 0 } },
  { name: 'Porte de Brandebourg', wiki: 'Porte de Brandebourg', lat: 52.5163, lon: 13.3777, prompt: 'the Brandenburg Gate in Berlin', view: { zoom: 17, pitch: 65, bearing: -90 } },
  { name: 'Château de Neuschwanstein', wiki: 'Château de Neuschwanstein', lat: 47.5576, lon: 10.7498, prompt: 'Neuschwanstein castle in the mountains', view: { zoom: 15.5, pitch: 70, bearing: 160 } },
  { name: 'Atomium', wiki: 'Atomium', lat: 50.8949, lon: 4.3415, prompt: 'the Atomium in Brussels', view: { zoom: 17, pitch: 60, bearing: 0 } },
  { name: 'Parthénon', wiki: 'Parthénon', lat: 37.9715, lon: 23.7267, prompt: 'the Parthenon on the Acropolis of Athens', view: { zoom: 16.5, pitch: 60, bearing: 0 } },
  { name: 'Cathédrale Saint-Basile', wiki: 'Cathédrale Saint-Basile-le-Bienheureux', lat: 55.7525, lon: 37.6231, prompt: 'Saint Basil\'s Cathedral with colorful onion domes in Moscow', view: { zoom: 17, pitch: 65, bearing: 0 } },
  { name: 'Sainte-Sophie', wiki: 'Sainte-Sophie', lat: 41.0086, lon: 28.9802, prompt: 'Hagia Sophia in Istanbul', view: { zoom: 17, pitch: 60, bearing: 0 } },

  // --- Monde ---
  { name: 'Statue de la Liberté', wiki: 'Statue de la Liberté', lat: 40.6892, lon: -74.0445, prompt: 'the Statue of Liberty in New York', view: { zoom: 16.5, pitch: 65, bearing: 0 } },
  { name: 'Empire State Building', wiki: 'Empire State Building', lat: 40.7484, lon: -73.9857, prompt: 'the Empire State Building in New York', view: { zoom: 15.5, pitch: 70, bearing: 30 } },
  { name: 'Golden Gate Bridge', wiki: 'Golden Gate Bridge', lat: 37.8199, lon: -122.4783, prompt: 'the Golden Gate Bridge in San Francisco', view: { zoom: 14, pitch: 65, bearing: 20 } },
  { name: 'Tour CN', wiki: 'Tour CN', lat: 43.6426, lon: -79.3871, prompt: 'the CN Tower in Toronto', view: { zoom: 15.5, pitch: 70, bearing: 0 } },
  { name: 'Christ Rédempteur', wiki: 'Christ Rédempteur', lat: -22.9519, lon: -43.2105, prompt: 'the Christ the Redeemer statue in Rio de Janeiro', view: { zoom: 15.5, pitch: 70, bearing: 0 } },
  { name: 'Machu Picchu', wiki: 'Machu Picchu', lat: -13.1631, lon: -72.5450, prompt: 'Machu Picchu Inca ruins in the mountains', view: { zoom: 15, pitch: 70, bearing: 0 } },
  { name: 'Chichén Itzá', wiki: 'Chichén Itzá', lat: 20.6843, lon: -88.5678, prompt: 'the Mayan pyramid of Chichen Itza', view: { zoom: 17, pitch: 60, bearing: 0 } },
  { name: 'Pyramides de Gizeh', wiki: 'Pyramides de Gizeh', lat: 29.9792, lon: 31.1342, prompt: 'the pyramids of Giza in Egypt', view: { zoom: 15, pitch: 65, bearing: 30 } },
  { name: 'Pétra', wiki: 'Pétra', lat: 30.3285, lon: 35.4444, prompt: 'the Treasury carved in rock at Petra in Jordan', view: { zoom: 16, pitch: 65, bearing: 0 } },
  { name: 'Mosquée Hassan-II', wiki: 'Mosquée Hassan-II', lat: 33.6086, lon: -7.6327, prompt: 'the Hassan II Mosque by the ocean in Casablanca', view: { zoom: 16.5, pitch: 60, bearing: 0 } },
  { name: 'Burj Khalifa', wiki: 'Burj Khalifa', lat: 25.1972, lon: 55.2744, prompt: 'the Burj Khalifa skyscraper in Dubai', view: { zoom: 15, pitch: 70, bearing: 0 } },
  { name: 'Taj Mahal', wiki: 'Taj Mahal', lat: 27.1751, lon: 78.0421, prompt: 'the Taj Mahal in India', view: { zoom: 16.5, pitch: 60, bearing: 0 } },
  { name: 'Angkor Vat', wiki: 'Angkor Vat', lat: 13.4125, lon: 103.8670, prompt: 'the Angkor Wat temple in Cambodia', view: { zoom: 15.5, pitch: 60, bearing: 0 } },
  { name: 'Baie d\'Hạ Long', wiki: 'Baie d\'Along', lat: 20.9101, lon: 107.1839, prompt: 'limestone islands in Ha Long Bay in Vietnam', view: { zoom: 11.5, pitch: 65, bearing: 0 } },
  { name: 'Grande Muraille', wiki: 'Grande Muraille', lat: 40.3588, lon: 116.0167, prompt: 'the Great Wall of China', view: { zoom: 15, pitch: 70, bearing: 0 } },
  { name: 'Tour de Tokyo', wiki: 'Tour de Tokyo', lat: 35.6586, lon: 139.7454, prompt: 'the red and white Tokyo Tower', view: { zoom: 16, pitch: 70, bearing: 0 } },
  { name: 'Mont Fuji', wiki: 'Mont Fuji', lat: 35.3606, lon: 138.7274, prompt: 'Mount Fuji snow capped volcano', view: { zoom: 11.5, pitch: 70, bearing: 0 } },
  { name: 'Marina Bay Sands', wiki: 'Marina Bay Sands', lat: 1.2834, lon: 103.8607, prompt: 'the Marina Bay Sands hotel in Singapore', view: { zoom: 16, pitch: 65, bearing: 0 } },
  { name: 'Tours Petronas', wiki: 'Tours Petronas', lat: 3.1579, lon: 101.7116, prompt: 'the Petronas twin towers in Kuala Lumpur', view: { zoom: 16, pitch: 70, bearing: 0 } },
  { name: 'Opéra de Sydney', wiki: 'Opéra de Sydney', lat: -33.8568, lon: 151.2153, prompt: 'the Sydney Opera House', view: { zoom: 16.5, pitch: 60, bearing: 0 } },
];

// Classes "pièges" : si l'IA choisit l'une d'elles, ce n'est pas un monument
export const NEGATIVES = [
  'a person or a face', 'a room interior', 'a computer screen with text', 'an ordinary street with cars',
  'a desk with objects', 'a plant or a tree', 'an animal', 'a blurry dark image', 'a classroom', 'food on a table',
];
