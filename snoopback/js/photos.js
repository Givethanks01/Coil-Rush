// Pictures that ship with the app. Sample slots without a file are simply treated as empty.
// To add one later: put photos/<slot>.jpg in place and add its name here.
const FILES = new Set(['marcus-selfie', 'marcus-lifestyle', 'marcus-caught', 'pier', 'coffee', 'skyline', 'lake', 'cat', 'road', 'sunflowers', 'boats', 'snow', 'highway', 'wallpaper']);
const ROLL = ['coffee', 'marcus-lifestyle', 'pier', 'cat', 'skyline', 'sunflowers', 'marcus-selfie', 'lake', 'road', 'boats', 'snow', 'highway'];

const EMPTY = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="9" height="12"%3E%3Crect width="9" height="12" fill="%238a8f99"/%3E%3C/svg%3E'.replaceAll('"', "'");
const slot = p => p.data.startsWith('sample:') ? p.data.slice(7) : null;
export const sampleURL = s => FILES.has(s) ? `photos/${s}.jpg` : EMPTY;
export const url = p => slot(p) ? sampleURL(slot(p)) : p.data;
export const isPlaceholder = p => !!slot(p) && !FILES.has(slot(p));
export const sampleRoll = () => ROLL.map((k, i) => ({ id: 'r' + i, data: 'sample:' + k }));
