// Local-first storage. Everything lives in this browser's IndexedDB; nothing is sent anywhere.
// Shapes follow section 10 of the dev document. Additions are marked "+".

let dbp;
const open = () => dbp ||= new Promise((res, rej) => {
  const r = indexedDB.open('snoopback', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});
const tx = async (mode, fn) => {
  const db = await open();
  return new Promise((res, rej) => {
    const t = db.transaction('kv', mode), q = fn(t.objectStore('kv'));
    t.oncomplete = () => res(q?.result);
    t.onerror = t.onabort = () => rej(t.error);
  });
};

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const sample = (who, slot) => ({ id: `${who}-${slot}`, data: `sample:${who}-${slot}`, source: 'generated-sample', createdAt: 0 });
const SLOTS = ['portrait', 'selfie', 'lifestyle', 'dressed-up', 'casual'];
const FACTS = {
  Marcus: ['Loves jollof', 'Says five minutes, means forty', 'Takes the last plantain and denies it', 'Knows every word of songs he claims to hate', 'Status: busted'],
};
export const sampleProfiles = () => ['Marcus'].map(name => {
  const k = name.toLowerCase();
  return { id: k, name, photos: SLOTS.map(s => sample(k, s)), facts: [...FACTS[name]], caughtDemoPhoto: sample(k, 'caught'), createdAt: 0, updatedAt: 0 };
});

const defaults = () => ({
  settings: {
    timerSeconds: 15, fastDemoMode: false,
    timerStart: 'armed',                    // + 'armed' | 'first-tap' (section 4.6 "per settings")
    alarmEnabled: false, alarmCountdownSeconds: 30,
    trapPhotosEnabled: true, quietCaptureEnabled: true, tapHeatmapEnabled: true,
    ownerPinHash: null, ownerPinSalt: null, pinIsDemo: true, // +
    biometricEnabled: false, longPressExitEnabled: true,
    voice: 'us', toneShuffle: true, tonesEnabled: ['romantic', 'teasing', 'dramatic'],
    goals: { stop: false, catch: false, laugh: false, keepBusy: false },
    ownerAlertEnabled: true, frame: 'iphone',
  },
  profiles: sampleProfiles(),
  reports: [],
  clips: [],                                // OwnerVoiceClip[], + caption
  decoy: { type: 'messages', sampleContentRef: 'default', gallery: [], wallpaper: null, avatars: [] }, // + owner photos
  session: null,                            // ArmedSession
  ui: { onboarded: false, step: 0, profileId: 'marcus', lastTone: null },
});

export const S = defaults();
export let storageOK = true;

// Earlier versions also shipped Maya and Sofia. Remove them only if the owner never changed or recorded anything for them.
async function dropOldSamples() {
  const old = { maya: 'Maya', sofia: 'Sofia' };
  const keep = S.profiles.filter(p => !(old[p.id] === p.name && !p.updatedAt && p.photos.every(x => x.source === 'generated-sample') && !S.clips.some(c => c.profileId === p.id) && S.session?.profileId !== p.id));
  if (keep.length === S.profiles.length) return;
  S.profiles = keep; await save('profiles');
  if (!keep.some(p => p.id === S.ui.profileId)) { S.ui.profileId = keep[0]?.id ?? null; await save('ui'); }
}
export async function load() {
  try {
    for (const k of Object.keys(S)) {
      const v = await tx('readonly', s => s.get(k));
      if (v === undefined) continue;
      S[k] = v && !Array.isArray(v) && S[k] ? { ...S[k], ...v } : v;
    }
    await dropOldSamples();
  } catch { storageOK = false; }
  if (!S.settings.ownerPinHash) await setPin('1234', true);
}
export async function save(...keys) {
  try { for (const k of keys) await tx('readwrite', s => s.put(S[k], k)); return true; }
  catch { storageOK = false; return false; }
}
export async function wipe() {
  try { await tx('readwrite', s => s.clear()); } catch { storageOK = false; }
  Object.assign(S, defaults());
  await setPin('1234', true);
}

// Owner PIN: only a salted PBKDF2 hash is ever stored.
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function hash(pin, salt) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 60000 }, k, 256));
}
export async function setPin(pin, demo = false) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  Object.assign(S.settings, { ownerPinSalt: salt, ownerPinHash: await hash(pin, salt), pinIsDemo: demo });
  return save('settings');
}
export const checkPin = async pin => (await hash(pin, S.settings.ownerPinSalt)) === S.settings.ownerPinHash;

export async function fileToPhoto(file, source = 'user-upload') {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image(); im.src = url; await im.decode();
    const k = Math.min(1, 1000 / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return { id: uid(), data: c.toDataURL('image/jpeg', .82), source, createdAt: Date.now() };
  } finally { URL.revokeObjectURL(url); }
}
export const profileById = id => S.profiles.find(p => p.id === id);
