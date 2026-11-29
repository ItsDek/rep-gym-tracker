import { append, h } from './dom';
import { icon } from './icons';

// Rest timer shown as a floating pill above the tab bar. Uses an end timestamp,
// so it stays correct if the phone locks or the app goes to the background.

let end = 0, tick = 0, total = 0;
let audio: AudioContext | null = null;
const pill = h('div', { class: 'rest-pill', role: 'timer', 'aria-live': 'off' });

/** Call from a tap handler: iOS only allows audio that was unlocked by a gesture. */
export function unlockAudio(): void {
  try {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audio = audio || new C();
    if (audio.state === 'suspended') void audio.resume();
  } catch { /* no audio */ }
}

function beep(): void {
  try {
    if (!audio) return;
    for (const [at, f] of [[0, 880], [0.18, 1175]] as const) {
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = f; o.connect(g); g.connect(audio.destination);
      const t0 = audio.currentTime + at;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
      o.start(t0); o.stop(t0 + 0.18);
    }
  } catch { /* ignore */ }
  try { navigator.vibrate?.([120, 60, 120]); } catch { /* ignore */ }
}

function draw(): void {
  if (!end) { pill.classList.remove('show', 'done'); return; }
  const left = Math.ceil((end - Date.now()) / 1000);
  const done = left <= 0;
  const frac = done ? 1 : 1 - left / total;
  pill.classList.add('show');
  pill.classList.toggle('done', done);
  pill.replaceChildren();
  append(pill, [
    h('div', { class: 'rest-bar', style: `transform:scaleX(${frac.toFixed(3)})` }),
    icon('timer', 18),
    h('span', { class: 'rest-time' }, done ? 'Rest done, next set' : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`),
    !done && h('button', { class: 'rest-btn', onclick: () => { end += 15000; total += 15; draw(); } }, '+15s'),
    h('button', { class: 'rest-btn', 'aria-label': 'Stop timer', onclick: stopRest }, icon('close', 16))]);
}

export function startRest(secs: number): void {
  unlockAudio();
  end = Date.now() + secs * 1000;
  total = secs;
  clearInterval(tick);
  let fired = false;
  tick = window.setInterval(() => {
    if (!fired && Date.now() >= end) { fired = true; beep(); }
    if (Date.now() - end > 30000) { stopRest(); return; }
    draw();
  }, 250);
  draw();
}

export function stopRest(): void {
  end = 0; clearInterval(tick); draw();
}

export const restPill = pill;
