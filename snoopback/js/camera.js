// Front camera. Opened when the owner arms, used once at the trigger, then switched off.
// The browser's and phone's own camera indicators are left alone.
let stream, video;
export let camState = 'not asked'; // 'allowed' | 'not allowed' | 'not available' | 'not asked'

export async function openCamera() {
  closeCamera();
  if (!navigator.mediaDevices?.getUserMedia) { camState = 'not available'; return false; }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 } }, audio: false });
    video = document.createElement('video');
    Object.assign(video, { muted: true, playsInline: true, autoplay: true, srcObject: stream });
    video.setAttribute('playsinline', ''); video.className = 'cam';
    document.body.append(video);
    await video.play().catch(() => {});
    camState = 'allowed';
    return true;
  } catch (e) {
    closeCamera();
    camState = e.name === 'NotAllowedError' ? 'not allowed' : 'not available';
    return false;
  }
}
export function closeCamera() {
  stream?.getTracks().forEach(t => t.stop());
  video?.remove(); stream = video = null;
}
export const cameraLive = () => !!stream?.getVideoTracks().some(t => t.readyState === 'live');

// One still frame as a JPEG, or null. Never runs while the page is in the background.
export function snap() {
  if (document.hidden || !cameraLive() || !video.videoWidth) return null;
  const k = Math.min(1, 900 / Math.max(video.videoWidth, video.videoHeight)), c = document.createElement('canvas');
  c.width = video.videoWidth * k; c.height = video.videoHeight * k;
  const x = c.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); // mirrored, as a selfie view looks
  x.drawImage(video, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .85);
}
