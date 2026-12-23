// Listen to a drawing: one lap of the curve is one period of a sound wave (x on the left, y on the right).
// One circle is a pure tone; every circle added is one more overtone. Each chain is one voice of a chord.
const NOTES = [110, 165, 220, 277.2], HARM = 96;

export function createListen() {
  let ac = null, master = null, voices = [], on = false, last = 0, key = '';
  function init() {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -16; lim.ratio.value = 8;
    const soft = ac.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 5200;
    master = ac.createGain(); master.gain.value = 0;
    master.connect(soft).connect(lim).connect(ac.destination);
    voices = NOTES.map(f => {
      const g = ac.createGain(); g.gain.value = 0; g.connect(master);
      const osc = [-1, 1].map(side => { const o = ac.createOscillator(); o.frequency.value = f; const p = ac.createStereoPanner ? ac.createStereoPanner() : null; if (p) { p.pan.value = side * .8; o.connect(p).connect(g); } else o.connect(g); o.start(); return o; });
      return { g, osc };
    });
  }
  /** list: [{ n, term(i) -> [k, xcos, xsin, ycos, ysin] }], biggest chain first; sig changes when the sound should. */
  function update(list, sig, playing) {
    if (!on || !ac) return;
    const t = ac.currentTime, vis = playing && !document.hidden && list.length;
    master.gain.setTargetAtTime(vis ? .2 : 0, t, .08);
    if (!vis || sig === key || performance.now() - last < 60) return;
    last = performance.now(); key = sig;
    voices.forEach((v, vi) => {
      const c = list[vi]; v.g.gain.setTargetAtTime(c ? 1 / Math.sqrt(Math.min(list.length, NOTES.length)) : 0, t, .05);
      if (!c) return;
      const w = [0, 1, 2, 3].map(() => new Float32Array(HARM + 1)); let e = 0;
      for (let i = 0; i < c.n; i++) { const q = c.term(i), k = q[0]; if (k < 1 || k > HARM) continue; for (let j = 0; j < 4; j++) w[j][k] += q[j + 1]; }
      for (let k = 1; k <= HARM; k++) for (let j = 0; j < 4; j++) e += w[j][k] ** 2;
      if (!(e > 0)) return;
      const s = .75 / Math.sqrt(e); for (const a of w) for (let k = 1; k <= HARM; k++) a[k] *= s;
      v.osc[0].setPeriodicWave(ac.createPeriodicWave(w[0], w[1], { disableNormalization: true }));
      v.osc[1].setPeriodicWave(ac.createPeriodicWave(w[2], w[3], { disableNormalization: true }));
    });
  }
  function set(v) {
    if (v && !ac) { try { init(); } catch (e) { return false; } }
    on = v; key = '';
    if (!ac) return false;
    if (v) ac.resume(); else { master.gain.setTargetAtTime(0, ac.currentTime, .05); setTimeout(() => { if (!on && ac) ac.suspend(); }, 400); }
    return true;
  }
  return { update, set, get on() { return on; } };
}
