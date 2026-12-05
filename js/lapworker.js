// Background Laplace fitting (keeps drawing smooth while the spirals are computed).
import { lapFitPath } from './laplace.js';

self.onmessage = (e) => {
  const { gen, jobs } = e.data, out = [];
  for (const j of jobs) {
    const { fit, mx, my } = lapFitPath((i) => [j.xs[i], j.ys[i]], j.xs.length, j.K, j.n || 128, j.rounds || 5);
    out.push({ id: j.id, f: j.f, g: j.g, K: j.K, fit: { terms: fit.terms, err: fit.err, err0: fit.err0 }, mx, my });
  }
  self.postMessage({ gen, out });
};
