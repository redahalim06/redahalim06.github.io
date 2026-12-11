// Ouvre / ferme une caméra. facing = 'environment' (dos) ou 'user' (selfie / webcam)
const streams = new Map();

export async function startCamera(video, facing = 'environment') {
  stopCamera(video);
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 } },
    audio: false,
  });
  video.srcObject = stream;
  streams.set(video, stream);
  await video.play().catch(() => {});
  // On attend d'avoir les dimensions de l'image
  if (!video.videoWidth) await new Promise(r => video.addEventListener('loadedmetadata', r, { once: true }));
  return stream;
}

export function stopCamera(video) {
  const s = streams.get(video);
  if (s) s.getTracks().forEach(t => t.stop());
  streams.delete(video);
  video.srcObject = null;
}
