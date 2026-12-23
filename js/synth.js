// Small synthesizer for the sample videos: every sound is computed here, there are no audio files.
const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = (n) => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); return 440 * 2 ** ((NAMES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] - 4) * 12 - 9) / 12); };
/**
 * Song: { bpm, beats, tracks: [[instrument, volume, 'C5 E5:.5 -:1 C4+E4+G4:2 ...'], ...] }. A note without ':' lasts one beat, '-' is a rest;
 * a track shorter than the song repeats. Returns its notes in seconds, in order.
 */
export function compile({ bpm, beats, tracks }) {
  const out = [], s = 60 / bpm;
  for (const [inst, vol, text] of tracks) {
    const seq = text.trim().split(/\s+/).map(w => { const [n, d] = w.split(':'); return [n, d ? +d : 1]; }), len = seq.reduce((a, q) => a + q[1], 0);
    for (let b0 = 0; b0 < beats - 1e-6; b0 += len) { let b = b0; for (const [n, d] of seq) { if (n !== '-' && b < beats - 1e-6) for (const k of n.split('+')) out.push({ t: b * s, d: d * s, inst, v: vol, f: /^[A-G]/.test(k) ? hz(k) : 0 }); b += d; } }
  }
  return out.sort((a, b) => a.t - b.t);
}
const noiseOf = new WeakMap();
function noise(ac) { let b = noiseOf.get(ac); if (!b) { b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noiseOf.set(ac, b); } return b; }

/** Play one note: f = pitch (Hz), t = when (audio clock), d = length, v = loudness. */
export function play(ac, out, { inst, f, d = .3, v = 1 }, t) {
  const g = ac.createGain(); g.connect(out);
  const env = (a, peak, dec, end = .0001) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak * v, t + a); g.gain.exponentialRampToValueAtTime(end, t + a + dec); };
  const osc = (type, fr, stop, to = g, det = 0) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(fr, t); o.detune.value = det; o.connect(to); o.start(t); o.stop(t + stop); return o; };
  const part = (k) => { const q = ac.createGain(); q.gain.value = k; q.connect(g); return q; };
  const filt = (type, fr, q = .7) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(fr, t); b.Q.value = q; b.connect(g); return b; };
  const hiss = (stop, to) => { const s = ac.createBufferSource(); s.buffer = noise(ac); s.loop = true; s.connect(to); s.start(t, Math.random() * .8); s.stop(t + stop); };
  switch (inst) {
    case 'lead': { const lp = filt('lowpass', 2600); osc('sawtooth', f, d + .1, lp, -6); osc('sawtooth', f, d + .1, lp, 7); const o = osc('square', f, d + .1, lp); const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.5; lg.gain.value = f * .006; l.connect(lg).connect(o.frequency); l.start(t + .12); l.stop(t + d + .1); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.09 * v, t + .015); g.gain.setValueAtTime(.075 * v, t + d * .7); g.gain.exponentialRampToValueAtTime(.0001, t + d + .08); break; }
    case 'flute': { const o = osc('sine', f, d + .12), o2 = osc('sine', 2 * f, d + .12, part(.18)); for (const q of [o, o2]) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5; lg.gain.value = f * .008; l.connect(lg).connect(q.frequency); l.start(t + .1); l.stop(t + d + .12); } const bp = filt('bandpass', f * 2, 2); const n = ac.createGain(); n.gain.value = .12; n.connect(bp); hiss(d, n); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.2 * v, t + .05); g.gain.setValueAtTime(.18 * v, t + d * .75); g.gain.exponentialRampToValueAtTime(.0001, t + d + .1); break; }
    case 'pluck': env(.004, .24, Math.min(1.4, .35 + d)); osc('triangle', f, 1.8); osc('sine', 2 * f, 1.8, part(.35)); osc('sine', 3 * f, 1.8, part(.12)); break;
    case 'koto': { env(.003, .26, 1.3); const o = osc('triangle', f * 1.012, 1.4); o.frequency.exponentialRampToValueAtTime(f, t + .05); osc('sawtooth', f, 1.4, part(.12)); osc('sine', 2 * f, 1.4, part(.4)); break; }
    case 'bell': env(.003, .2, 1.5); osc('sine', f, 1.6); osc('sine', f * 3.01, 1.6, part(.28)); osc('sine', f * 5.4, 1.6, part(.1)); break;
    case 'bass': { const lp = filt('lowpass', 700); osc('triangle', f, d + .1, lp); osc('sawtooth', f, d + .1, lp, 5); env(.008, .24, d * .95); break; }
    case 'pad': { const lp = filt('lowpass', 900); for (const k of [-8, 0, 9]) osc('sawtooth', f, d + .5, lp, k); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.045 * v, t + Math.min(.3, d * .3)); g.gain.setValueAtTime(.045 * v, t + d * .8); g.gain.linearRampToValueAtTime(.0001, t + d + .4); break; }
    case 'horn': { const lp = filt('lowpass', 1500); osc('sawtooth', f, d + .1, lp); osc('square', f, d + .1, lp, 4); env(.02, .1, d * .9); break; }
    case 'kick': { const o = osc('sine', 150, .25); o.frequency.exponentialRampToValueAtTime(42, t + .11); env(.002, .6, .2); break; }
    case 'snare': { const hp = filt('highpass', 1400); hiss(.2, hp); osc('triangle', 190, .12); env(.002, .22, .15); break; }
    case 'clap': { const bp = filt('bandpass', 1700, 1.2); hiss(.2, bp); env(.002, .4, .14); break; }
    case 'hat': { const hp = filt('highpass', 7500); hiss(.07, hp); env(.001, .11, .045); break; }
    case 'taiko': { const o = osc('sine', 130, .6); o.frequency.exponentialRampToValueAtTime(58, t + .16); const lp = filt('lowpass', 500); hiss(.08, lp); env(.003, .65, .5); break; }
    case 'wood': osc('sine', 950, .08); osc('triangle', 1500, .08, part(.4)); env(.001, .2, .06); break;
    case 'tick': osc('square', 2300, .03, filt('bandpass', 2300, 3)); env(.001, .2, .025); break;
    case 'tock': osc('square', 1500, .04, filt('bandpass', 1500, 3)); env(.001, .22, .035); break;
    case 'step': { const lp = filt('lowpass', 700); hiss(.09, lp); env(.002, .3, .06); break; }
    case 'boing': { const o = osc('sine', 420, .3); o.frequency.exponentialRampToValueAtTime(110, t + .18); env(.006, .3, .22); break; }
    case 'whistle': { const o = osc('sine', 700, 1); o.frequency.exponentialRampToValueAtTime(2100, t + .8); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.05 * v, t + .25); g.gain.linearRampToValueAtTime(.0001, t + .85); break; }
    case 'boom': { const o = osc('sine', 90, .9); o.frequency.exponentialRampToValueAtTime(34, t + .35); const lp = filt('lowpass', 900); lp.frequency.exponentialRampToValueAtTime(120, t + .7); hiss(1, lp); env(.004, .75, .85); break; }
    case 'crackle': { const hp = filt('highpass', 3200); hiss(.05, hp); env(.001, .1, .03); break; }
    case 'sea': { const lp = filt('lowpass', 420); lp.frequency.linearRampToValueAtTime(1300, t + d * .45); lp.frequency.linearRampToValueAtTime(350, t + d); hiss(d, lp); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.16 * v, t + d * .45); g.gain.linearRampToValueAtTime(.0001, t + d); break; }
    case 'bubble': { const o = osc('sine', f || 420, .14); o.frequency.exponentialRampToValueAtTime((f || 420) * 2.1, t + .1); env(.005, .1, .11); break; }
    case 'cuckoo': { osc('sine', f, d); osc('triangle', f, d, part(.2)); env(.02, .24, d * .9); break; }
    default: g.disconnect();
  }
}
