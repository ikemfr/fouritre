// "Laplace" drawing: approximate a closed curve z[n] (complex) by a sum of damped / growing
// rotations  z[n] ≈ Σ c_k · e^{s_k · n}  (Prony's method, least squares).
// Fourier is the special case where every s_k lies on the imaginary axis (pure rotation);
// here s_k = σ_k + iω_k may leave it, so each arm also grows or shrinks and draws a spiral.
import { TAU, spectrum } from './fourier.js';

const GMAX = 3;

// ---- small complex helpers on [re, im] pairs stored in Float64Arrays
function solve(A, br, bi, K) {
  // Gaussian elimination with partial pivoting on a complex K×K system (A is [re, im] interleaved rows)
  const ar = A.re, ai = A.im;
  for (let c = 0; c < K; c++) {
    let p = c, pv = 0;
    for (let r = c; r < K; r++) { const v = ar[r * K + c] ** 2 + ai[r * K + c] ** 2; if (v > pv) { pv = v; p = r; } }
    if (pv < 1e-300) continue;
    if (p !== c) {
      for (let j = 0; j < K; j++) { let t = ar[c * K + j]; ar[c * K + j] = ar[p * K + j]; ar[p * K + j] = t; t = ai[c * K + j]; ai[c * K + j] = ai[p * K + j]; ai[p * K + j] = t; }
      let t = br[c]; br[c] = br[p]; br[p] = t; t = bi[c]; bi[c] = bi[p]; bi[p] = t;
    }
    const dr = ar[c * K + c], di = ai[c * K + c], dd = dr * dr + di * di;
    for (let r = c + 1; r < K; r++) {
      const xr = ar[r * K + c], xi = ai[r * K + c];
      if (!xr && !xi) continue;
      const fr = (xr * dr + xi * di) / dd, fi = (xi * dr - xr * di) / dd;
      for (let j = c; j < K; j++) {
        const yr = ar[c * K + j], yi = ai[c * K + j];
        ar[r * K + j] -= fr * yr - fi * yi; ai[r * K + j] -= fr * yi + fi * yr;
      }
      br[r] -= fr * br[c] - fi * bi[c]; bi[r] -= fr * bi[c] + fi * br[c];
    }
  }
  const xr = new Float64Array(K), xi = new Float64Array(K);
  for (let r = K - 1; r >= 0; r--) {
    let sr = br[r], si = bi[r];
    for (let j = r + 1; j < K; j++) { const a = ar[r * K + j], b = ai[r * K + j]; sr -= a * xr[j] - b * xi[j]; si -= a * xi[j] + b * xr[j]; }
    const dr = ar[r * K + r], di = ai[r * K + r], dd = dr * dr + di * di || 1e-300;
    xr[r] = (sr * dr + si * di) / dd; xi[r] = (si * dr - sr * di) / dd;
  }
  return [xr, xi];
}
/** Hermitian normal equations (G^H G + λI) x = G^H y, where G is built by col(k, n) -> [re, im]. */
function lsq(rows, K, col, yr, yi, lam) {
  const A = { re: new Float64Array(K * K), im: new Float64Array(K * K) }, br = new Float64Array(K), bi = new Float64Array(K);
  const gr = new Float64Array(K), gi = new Float64Array(K);
  let tr = 0;
  for (let n = 0; n < rows; n++) {
    for (let k = 0; k < K; k++) { const v = col(k, n); gr[k] = v[0]; gi[k] = v[1]; }
    for (let i = 0; i < K; i++) {
      const ur = gr[i], ui = -gi[i]; // conj
      for (let j = i; j < K; j++) { A.re[i * K + j] += ur * gr[j] - ui * gi[j]; A.im[i * K + j] += ur * gi[j] + ui * gr[j]; }
      br[i] += ur * yr[n] - ui * yi[n]; bi[i] += ur * yi[n] + ui * yr[n];
    }
  }
  for (let i = 0; i < K; i++) { tr += A.re[i * K + i]; for (let j = 0; j < i; j++) { A.re[i * K + j] = A.re[j * K + i]; A.im[i * K + j] = -A.im[j * K + i]; } }
  const reg = lam * tr / K + 1e-300;
  for (let i = 0; i < K; i++) A.re[i * K + i] += reg;
  return solve(A, br, bi, K);
}
/**
 * Fit K damped / growing rotations to complex samples (xs, ys) of length N (already centred).
 * Starts from the K strongest Fourier terms (F: frequencies, R/I: coefficients, sorted by size),
 * which are the best fit with every s on the imaginary axis, then lets each s = σ + iω move off
 * the axis (coordinate-wise Gauss–Newton, amplitudes re-solved by least squares each round).
 * The error can only go down, so with the same number of terms it is never worse than Fourier.
 * Returned s is per drawing: a term is c·e^{s·u}, u in [0, 1); pure frequency k is s = i·2πk.
 */
export function laplaceFit(xs, ys, sp, K, rounds = 14) {
  const N = xs.length;
  K = Math.max(1, Math.min(K, sp.F.length));
  const sr = new Float64Array(K), si = new Float64Array(K);
  for (let k = 0; k < K; k++) si[k] = TAU * sp.F[k] / N;
  const er = new Float64Array(K * N), ei = new Float64Array(K * N); // e^{s n} per term
  const basis = (k) => { for (let n = 0; n < N; n++) { const e = Math.exp(sr[k] * n), a = si[k] * n; er[k * N + n] = e * Math.cos(a); ei[k * N + n] = e * Math.sin(a); } };
  for (let k = 0; k < K; k++) basis(k);
  let cr, ci;
  const amps = () => { [cr, ci] = lsq(N, K, (k, n) => [er[k * N + n], ei[k * N + n]], xs, ys, 1e-12); };
  const rr = new Float64Array(N), ri = new Float64Array(N);
  const resid = () => {
    rr.set(xs); ri.set(ys);
    for (let k = 0; k < K; k++) for (let n = 0; n < N; n++) { const a = er[k * N + n], b = ei[k * N + n]; rr[n] -= cr[k] * a - ci[k] * b; ri[n] -= cr[k] * b + ci[k] * a; }
    let e = 0; for (let n = 0; n < N; n++) e += rr[n] * rr[n] + ri[n] * ri[n];
    return e;
  };
  amps();
  let err = resid();
  const err0 = err, lim = GMAX / N, tr = new Float64Array(N), ti = new Float64Array(N);
  for (let it = 0; it < rounds; it++) {
    for (let k = 0; k < K; k++) {
      // g[n] = n · c_k e^{s_k n};  δ = Σ conj(g)·r / Σ|g|²  (δ = dσ + i dω)
      let nr = 0, ni = 0, d = 0;
      for (let n = 1; n < N; n++) {
        const a = er[k * N + n], b = ei[k * N + n], gr = n * (cr[k] * a - ci[k] * b), gi = n * (cr[k] * b + ci[k] * a);
        nr += gr * rr[n] + gi * ri[n]; ni += gr * ri[n] - gi * rr[n]; d += gr * gr + gi * gi;
      }
      if (d < 1e-300) continue;
      let dr = nr / d, di = ni / d;
      const s0r = sr[k], s0i = si[k];
      for (let h = 0; h < 4; h++, dr /= 2, di /= 2) {
        sr[k] = Math.max(-lim, Math.min(lim, s0r + dr)); si[k] = s0i + di;
        // residual with only this term changed
        let e = 0;
        for (let n = 0; n < N; n++) {
          const ex = Math.exp(sr[k] * n), an = si[k] * n, a = ex * Math.cos(an), b = ex * Math.sin(an);
          const oa = er[k * N + n], ob = ei[k * N + n];
          const xr = rr[n] + cr[k] * (oa - a) - ci[k] * (ob - b), xi = ri[n] + cr[k] * (ob - b) + ci[k] * (oa - a);
          tr[n] = xr; ti[n] = xi; e += xr * xr + xi * xi;
        }
        if (e < err) { err = e; rr.set(tr); ri.set(ti); basis(k); break; }
        sr[k] = s0r; si[k] = s0i;
      }
    }
    amps(); err = resid();
    if (err < 1e-9 * err0) break;
  }
  const terms = [];
  for (let k = 0; k < K; k++) {
    const amp = Math.hypot(cr[k], ci[k]), g = sr[k] * N;
    const rms = Math.abs(g) < 1e-6 ? 1 : Math.sqrt((Math.exp(2 * g) - 1) / (2 * g));
    terms.push({ sr: g, si: si[k] * N, cr: cr[k], ci: ci[k], amp, w: amp * rms, peak: amp * Math.max(1, Math.exp(g)) });
  }
  terms.sort((a, b) => b.w - a.w);
  return { terms, N, err: Math.sqrt(err / N), err0: Math.sqrt(err0 / N) };
}

/** Evaluate the fitted model at M points over one drawing (u = m/M). Interleaved x,y. */
export function evalLap(fit, M, n) {
  const out = new Float32Array(M * 2), T = fit.terms, K = Math.min(n, T.length);
  for (let m = 0; m < M; m++) {
    const u = m / M; let x = 0, y = 0;
    for (let k = 0; k < K; k++) {
      const t = T[k], e = Math.exp(t.sr * u), a = t.si * u, co = Math.cos(a) * e, si = Math.sin(a) * e;
      x += t.cr * co - t.ci * si; y += t.cr * si + t.ci * co;
    }
    out[2 * m] = x; out[2 * m + 1] = y;
  }
  return out;
}

/**
 * Convenience: fit K Laplace terms to a closed path given as M samples (interleaved Float32Array or
 * separate arrays). Uses at most `N` evenly spaced samples. Returns { fit, mx, my }.
 */
export function lapFitPath(get, M, K, N = 256, rounds = 8) {
  const n = Math.min(N, M), step = M / n, xs = new Float64Array(n), ys = new Float64Array(n);
  let mx = 0, my = 0;
  for (let i = 0; i < n; i++) { const [x, y] = get(Math.floor(i * step)); xs[i] = x; ys[i] = y; mx += x; my += y; }
  mx /= n; my /= n;
  const re = new Float64Array(n), im = new Float64Array(n);
  for (let i = 0; i < n; i++) { xs[i] -= mx; ys[i] -= my; re[i] = xs[i]; im[i] = ys[i]; }
  const sp = spectrum(re, im);
  return { fit: laplaceFit(xs, ys, sp, K, rounds), mx, my };
}

// ---------- 3D: shared s per term, real amplitude vectors (damped ellipses in space)
function solveReal(A, b, n, m) {
  // A: n×n (row-major), b: n×m right-hand sides; Gaussian elimination with partial pivoting
  for (let c = 0; c < n; c++) {
    let p = c, pv = Math.abs(A[c * n + c]);
    for (let r = c + 1; r < n; r++) { const v = Math.abs(A[r * n + c]); if (v > pv) { pv = v; p = r; } }
    if (pv < 1e-300) continue;
    if (p !== c) { for (let j = 0; j < n; j++) { const t = A[c * n + j]; A[c * n + j] = A[p * n + j]; A[p * n + j] = t; } for (let j = 0; j < m; j++) { const t = b[c * m + j]; b[c * m + j] = b[p * m + j]; b[p * m + j] = t; } }
    const d = A[c * n + c];
    for (let r = c + 1; r < n; r++) {
      const f = A[r * n + c] / d; if (!f) continue;
      for (let j = c; j < n; j++) A[r * n + j] -= f * A[c * n + j];
      for (let j = 0; j < m; j++) b[r * m + j] -= f * b[c * m + j];
    }
  }
  const x = new Float64Array(n * m);
  for (let r = n - 1; r >= 0; r--) for (let j = 0; j < m; j++) {
    let s = b[r * m + j];
    for (let k = r + 1; k < n; k++) s -= A[r * n + k] * x[k * m + j];
    x[r * m + j] = A[r * n + r] ? s / A[r * n + r] : 0;
  }
  return x;
}
/**
 * Fit a 3D closed curve (X, Y, Z of length N) with K damped ellipses e^{σu}(A cos ωu + B sin ωu),
 * ω = 2πk for the given starting frequencies ks (the strongest Fourier terms), u in [0, 1).
 * Only σ moves (ω stays on the harmonics), the vectors A, B are re-solved by least squares,
 * so the error is never worse than the Fourier series with the same terms.
 */
export function laplaceFit3(X, Y, Z, ks, rounds = 8) {
  const N = X.length, K = ks.length, P = 2 * K + 1, D = [X, Y, Z];
  const sg = new Float64Array(K);
  const bas = new Float64Array(P * N); // basis rows: 1, e cos, e sin per term
  const fill1 = (k) => { for (let n = 0; n < N; n++) { const u = n / N, e = Math.exp(sg[k] * u), a = TAU * ks[k] * u; bas[(1 + 2 * k) * N + n] = e * Math.cos(a); bas[(2 + 2 * k) * N + n] = e * Math.sin(a); } };
  for (let n = 0; n < N; n++) bas[n] = 1;
  for (let k = 0; k < K; k++) fill1(k);
  let C = null; const R = [new Float64Array(N), new Float64Array(N), new Float64Array(N)];
  const amps = () => {
    const A = new Float64Array(P * P), b = new Float64Array(P * 3);
    for (let i = 0; i < P; i++) {
      for (let j = i; j < P; j++) { let s = 0; for (let n = 0; n < N; n++) s += bas[i * N + n] * bas[j * N + n]; A[i * P + j] = A[j * P + i] = s; }
      for (let a = 0; a < 3; a++) { let s = 0; for (let n = 0; n < N; n++) s += bas[i * N + n] * D[a][n]; b[i * 3 + a] = s; }
    }
    let tr = 0; for (let i = 0; i < P; i++) tr += A[i * P + i];
    for (let i = 0; i < P; i++) A[i * P + i] += 1e-12 * tr / P;
    C = solveReal(A, b, P, 3);
  };
  const resid = () => {
    let e = 0;
    for (let a = 0; a < 3; a++) {
      const r = R[a]; r.set(D[a]);
      for (let i = 0; i < P; i++) { const c = C[i * 3 + a]; if (!c) continue; for (let n = 0; n < N; n++) r[n] -= c * bas[i * N + n]; }
      for (let n = 0; n < N; n++) e += r[n] * r[n];
    }
    return e;
  };
  amps(); let err = resid();
  const err0 = err, lim = 6, tmp = [new Float64Array(N), new Float64Array(N), new Float64Array(N)];
  for (let it = 0; it < rounds; it++) {
    for (let k = 0; k < K; k++) {
      // g = d(term)/dσ = u · term
      let num = 0, den = 0;
      const ic = 1 + 2 * k, is = 2 + 2 * k;
      for (let a = 0; a < 3; a++) {
        const ca = C[ic * 3 + a], sa = C[is * 3 + a];
        for (let n = 1; n < N; n++) { const g = n / N * (ca * bas[ic * N + n] + sa * bas[is * N + n]); num += g * R[a][n]; den += g * g; }
      }
      if (den < 1e-300) continue;
      let d = num / den; const s0 = sg[k];
      for (let h = 0; h < 4; h++, d /= 2) {
        sg[k] = Math.max(-lim, Math.min(lim, s0 + d));
        let e = 0;
        for (let a = 0; a < 3; a++) {
          const ca = C[ic * 3 + a], sa = C[is * 3 + a], r = R[a], t = tmp[a];
          for (let n = 0; n < N; n++) {
            const u = n / N, ex = Math.exp(sg[k] * u), an = TAU * ks[k] * u;
            const v = r[n] + ca * (bas[ic * N + n] - ex * Math.cos(an)) + sa * (bas[is * N + n] - ex * Math.sin(an));
            t[n] = v; e += v * v;
          }
        }
        if (e < err) { err = e; for (let a = 0; a < 3; a++) R[a].set(tmp[a]); fill1(k); break; }
        sg[k] = s0;
      }
    }
    amps(); err = resid();
    if (err < 1e-9 * err0) break;
  }
  const terms = [];
  for (let k = 0; k < K; k++) {
    const A = [0, 1, 2].map(a => C[(1 + 2 * k) * 3 + a]), B = [0, 1, 2].map(a => C[(2 + 2 * k) * 3 + a]);
    const g = sg[k], rms = Math.abs(g) < 1e-6 ? 1 : Math.sqrt((Math.exp(2 * g) - 1) / (2 * g));
    terms.push({ k: ks[k], sg: g, A, B, mag: Math.hypot(...A, ...B), w: Math.hypot(...A, ...B) * rms });
  }
  terms.sort((a, b) => b.w - a.w);
  return { c0: [C[0], C[1], C[2]], terms, err: Math.sqrt(err / N), err0: Math.sqrt(err0 / N) };
}
