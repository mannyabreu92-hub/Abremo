// Museum sound (switch museum_sound, migration 0058): an optional, very quiet "room tone" for
// the Gallery Hall, the Viewing Room and Exhibitions. Made in the browser with Web Audio (soft
// filtered noise and a low hum that slowly breathes), so there are no audio files and nothing
// to license. Off until the member taps "Sound on"; the choice is remembered on this device.

const KEY = 'abremi.room-sound';
/** The views that are "rooms". */
export const ROOM_VIEWS = new Set(['hall', 'viewing', 'show']);

export const soundWanted = () => { try { return localStorage.getItem(KEY) === 'on'; } catch { return false; } };
export const setSoundWanted = (/** @type {boolean} */ on) => { try { if (on) localStorage.setItem(KEY, 'on'); else localStorage.removeItem(KEY); } catch { /* private mode */ } };

/** @type {{ ctx: AudioContext, out: GainNode } | null} */
let room = null;
const LEVEL = 0.05; // quiet: under any music or voice

/** Builds the sound (once) and fades it in. Resolves true if it is playing. */
export async function startRoomSound() {
  const AC = /** @type {any} */ (globalThis).AudioContext || /** @type {any} */ (globalThis).webkitAudioContext;
  if (!AC) return false;
  if (!room) {
    const ctx = new AC();
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(ctx.destination);
    // Soft "air" in a big room: brown noise, low-passed.
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; data[i] = last * 3.5; }
    const noise = ctx.createBufferSource();
    noise.buffer = buf; noise.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 420;
    noise.connect(lp).connect(out);
    noise.start();
    // A low, calm hum (two soft tones) that slowly rises and falls.
    for (const [freq, level, rate] of [[110, 0.18, 0.05], [164.81, 0.1, 0.037]]) {
      const osc = ctx.createOscillator();
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = level;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = rate;
      const depth = ctx.createGain();
      depth.gain.value = level * 0.6;
      lfo.connect(depth).connect(g.gain);
      osc.connect(g).connect(out);
      osc.start(); lfo.start();
    }
    room = { ctx, out };
  }
  try { await room.ctx.resume(); } catch { /* needs a tap first */ }
  if (room.ctx.state !== 'running') return false;
  const now = room.ctx.currentTime;
  room.out.gain.cancelScheduledValues(now);
  room.out.gain.setValueAtTime(room.out.gain.value, now);
  room.out.gain.linearRampToValueAtTime(LEVEL, now + 1.5);
  return true;
}

/** Fades the sound out and pauses it (nothing runs in the background). */
export function stopRoomSound() {
  if (!room || room.ctx.state !== 'running') return;
  const { ctx, out } = room;
  const now = ctx.currentTime;
  out.gain.cancelScheduledValues(now);
  out.gain.setValueAtTime(out.gain.value, now);
  out.gain.linearRampToValueAtTime(0, now + 0.6);
  setTimeout(() => { if (out.gain.value < 0.001) ctx.suspend().catch(() => {}); }, 700);
}

export const roomSoundPlaying = () => Boolean(room && room.ctx.state === 'running' && room.out.gain.value > 0);
