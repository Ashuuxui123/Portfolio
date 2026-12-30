// The sound button in the corner, with a volume slider that drops down below it.
import { setSound, setVolume, saved, save, level, fetchTrack, allowed } from './audio.js';
const box = document.querySelector('#sound'), button = box.querySelector('button'), slider = box.querySelector('input'); let before = saved(), hideAt = 0;
const paint = () => { const { on, volume } = level(); box.classList.toggle('on', on && volume > 0); box.classList.toggle('open-able', on); button.setAttribute('aria-pressed', on); button.setAttribute('aria-label', on ? 'Mute sound' : 'Play sound'); button.title = on ? 'Mute' : 'Play sound'; slider.style.setProperty('--v', `${volume * 100}%`); slider.tabIndex = on ? 0 : -1; };
if (typeof before.volume === 'number') { setVolume(Math.min(1, Math.max(0, before.volume))); slider.value = Math.round(before.volume * 100); } else setVolume(slider.value / 100);
const flash = () => { box.classList.add('show'); clearTimeout(hideAt); hideAt = setTimeout(() => box.classList.remove('show'), 3500); }; // touch screens have no hover
let touch = false; button.addEventListener('pointerdown', (e) => { touch = e.pointerType !== 'mouse'; });
button.addEventListener('click', () => { asleep(); const on = !level().on; if (on && !+slider.value) { slider.value = 50; setVolume(0.5); } setSound(on); save(); paint(); if (on && touch) flash(); else box.classList.remove('show'); });
slider.addEventListener('input', () => { setVolume(slider.value / 100); save(); paint(); if (touch || box.classList.contains('show')) flash(); }); slider.addEventListener('keydown', (e) => e.stopPropagation()); box.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
// Music is on by default, unless the visitor muted it on an earlier visit. It tries to start as soon as the page is seen; where the browser blocks that, it starts at the first click, tap or key anywhere.
const starts = ['pointerup', 'keydown']; let waiting = false;
export const needsClick = () => __HAS_TRACK__ && waiting; // music is wanted, but the browser needs a click first
export function startSound() { if (!waiting) return; asleep(); setSound(true); paint(); }
function wake(e) { if (box.contains(e.target)) return; asleep(); setSound(true); paint(); }
async function tryNow() { if (document.hidden) return document.addEventListener('visibilitychange', tryNow, { once: true }); if (waiting && await allowed() && waiting) { asleep(); setSound(true); paint(); } }
function asleep() { waiting = false; starts.forEach((n) => removeEventListener(n, wake)); }
if (before.on !== false) { waiting = true; starts.forEach((n) => addEventListener(n, wake)); if (__HAS_TRACK__ && !navigator.connection?.saveData) setTimeout(() => level().on || fetchTrack().catch(() => {}), 4000); tryNow(); } before = null; paint();
