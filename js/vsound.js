// Sound of video mode: the music of the samples, scheduled a little ahead on the audio clock (which then drives the picture),
// and the way of all sound into a recording.
import { play } from './synth.js';

export function createSound() {
  let ac = null, out = null, bus = null, clk = null, tap = null;
  const nodes = new WeakMap(); // media element -> its audio node (can only be made once)
  function ctx() {
    if (ac) return ac;
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; lim.attack.value = .004; lim.release.value = .18;
    out = ac.createGain(); out.gain.value = 1; lim.connect(out); out.connect(ac.destination); out.lim = lim; return ac;
  }
  function wake() { const a = ctx(); if (a && a.state === 'suspended') a.resume().catch(() => {}); return a; }
  function hush() {
    if (bus) { const b = bus; bus = null; b.gain.setTargetAtTime(0, ac.currentTime, .015); setTimeout(() => b.disconnect(), 250); }
    clk = null;
  }
  /** Keeps the music going from time t. Returns the time by the audio clock (not wrapped), or null when nothing can be heard. */
  function music(notes, t, total, speed) {
    if (!ac || ac.state !== 'running' || !notes || !notes.length) return null;
    if (!clk || clk.speed !== speed || clk.notes !== notes) { hush(); bus = ac.createGain(); bus.gain.value = .62; bus.connect(out.lim); clk = { at: ac.currentTime + .04, t, speed, notes, next: t }; }
    const s = clk.t + (ac.currentTime - clk.at) * speed, to = s + .32 * speed, a = Math.max(clk.next, s - .04 * speed);
    if (to > a) {
      for (let k = Math.floor(a / total); k * total < to; k++) for (const n of notes) { const q = n.t + k * total; if (q >= a && q < to) play(ac, bus, { ...n, d: n.d / speed }, Math.max(ac.currentTime, clk.at + (q - clk.t) / speed)); }
      clk.next = to;
    }
    return Math.max(clk.t, s);
  }
  /** Audio tracks for a recording. el: the media element that is playing, if any. */
  function tracks(el) {
    if (!wake()) return [];
    if (!tap) { try { tap = ac.createMediaStreamDestination(); out.connect(tap); } catch (e) { return []; } }
    if (el && !nodes.has(el)) { try { const n = ac.createMediaElementSource(el); n.connect(out); nodes.set(el, n); } catch (e) { return []; } }
    return tap.stream.getAudioTracks();
  }
  return { wake, hush, music, tracks, get on() { return !!ac && ac.state === 'running'; } };
}
