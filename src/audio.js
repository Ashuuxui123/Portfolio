// The background track plays on a loop, and small clicks are made live. Many browsers keep a page silent until the visitor's first click, tap or key.
const TRACK = './music/track.mp3';
let ac, master, track, on = false, volume = 0.5, file;
export const save = () => { try { localStorage.setItem('music', JSON.stringify({ on, volume })); } catch { /* storage can be off */ } };
export const saved = () => { try { return JSON.parse(localStorage.getItem('music')) || {}; } catch { return {}; } };
const loud = () => volume * volume * 0.9; // squared, so the slider feels even
function build() { ac = new AudioContext(); master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination); }
export const fetchTrack = () => (file ||= fetch(TRACK).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch((e) => { file = null; throw e; }));
async function load() {
  if (!__HAS_TRACK__ || track) return; track = 'loading';
  try { const b = await ac.decodeAudioData((await fetchTrack())); file = null; track = ac.createBufferSource(); track.buffer = b; track.loop = true; track.connect(master); track.start(); } catch (e) { track = null; console.warn('The music did not load.', e); } // the next press tries again
}
function note(freq, t, len, vol) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = freq; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.014); g.gain.exponentialRampToValueAtTime(0.0004, t + len); o.connect(g).connect(master); o.start(t); o.stop(t + len + 0.03); }
const fade = (v, s) => { const g = master.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(v, t, s); };
function go() { clearTimeout(go.stop); ac.resume(); load(); fade(loud(), 0.25); }
function rest() { fade(0, 0.08); clearTimeout(go.stop); go.stop = setTimeout(() => ac.suspend(), 500); } // pausing keeps its place in the track
export function setSound(v) { on = v; if (v && !ac) build(); if (ac) v ? go() : rest(); }
export function setVolume(v) { volume = v; if (ac && on) fade(loud(), 0.03); }
export function chirp(f = 620) { if (!on || !ac) return; note(f, ac.currentTime + 0.01, 0.16, 0.09); }
// Short recordings, such as the cat. Like every sound here, silent for a visitor who chose no music.
const clips = {};
export async function clip(name, rate = 1, vol = 1.8) {
  if (!on || !ac) return; try { const buffer = await (clips[name] ||= fetch(`./sounds/${name}.mp3`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((a) => ac.decodeAudioData(a))); if (!on) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buffer; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(master); s.start(); clip.last = name; } catch { delete clips[name]; }
}
export const level = () => (ac ? { on, running: ac.state, volume, gain: master.gain.value, track: track?.buffer?.duration || 0, clip: clip.last } : { on, volume }); // used by the checks
document.addEventListener('visibilitychange', () => { if (!ac || !on) return; document.hidden ? rest() : go(); }); // quiet in a background tab
