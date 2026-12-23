// WebGL view of 3D mode: the original model (every face, real depth, real textures) and the lines drawn by the circles.
// Two poses are kept on the graphics card and blended in the shader, so motion baked at 15 poses a second runs smoothly.
// The model also fills the depth buffer, so lines on its far side can be hidden.
const TURN = `uniform vec4 rot; uniform vec4 view; uniform vec2 size;
vec3 turn(vec3 p) { float x = rot.x * p.x + rot.y * p.z, z = -rot.y * p.x + rot.x * p.z; return vec3(x, rot.z * p.y - rot.w * z, rot.w * p.y + rot.z * z); }
vec4 clip(vec3 p, float near) { // view = focal length, centre x, centre y, distance
  float w = view.w + p.z;
  return vec4((view.y * w + p.x * view.x) / size.x * 2. - w, w - (view.z * w - p.y * view.x) / size.y * 2., (1.545 - 3.818 / (w - near)) * w, w);
}`;
const VS = `#version 300 es
in vec3 pa; in vec3 pb; in vec3 na; in vec3 nb; in vec2 uv; in vec3 vc;
uniform float mixT; ${TURN}
out vec3 vn; out vec3 vp; out vec2 vt; out vec3 vk;
void main() { vec3 p = turn(mix(pa, pb, mixT)); vn = turn(mix(na, nb, mixT)); vp = p; vt = uv; vk = vc; gl_Position = clip(p, 0.); }`;
const FS = `#version 300 es
precision highp float;
in vec3 vn; in vec3 vp; in vec2 vt; in vec3 vk; uniform vec3 col; uniform sampler2D tex; uniform float hasTex; uniform vec4 tt; uniform float sm; uniform float al;
out vec4 o;
void main() {
  vec4 c = vec4(col * vk, 1.);
  if (hasTex > .5) { vec4 t = texture(tex, vt * tt.xy + tt.zw); if (t.a < .35) discard; c.rgb *= t.rgb; }
  vec3 f = normalize(cross(dFdx(vp), dFdy(vp))), n = normalize(vn);
  if (f.z > 0.) f = -f; if (n.z > 0.) n = -n;
  if (dot(f, n) < .72 || sm < .5) n = f; // sharp corners stay sharp
  vec3 L = normalize(vec3(-.4, .62, -.68));
  float l = clamp(.2 + .16 * n.y + .95 * dot(n, L), 0., 1.), rim = pow(1. - min(1., abs(n.z)), 3.) * .16, sp = pow(max(0., dot(n, normalize(L + vec3(0., 0., -1.)))), 36.) * .16;
  vec3 dark = c.rgb * mix(vec3(.72, .59, .64), c.rgb, .25); // shadows keep the colour instead of turning grey
  o = vec4(min(mix(dark, c.rgb * 1.04, l) + rim * c.rgb + sp, 1.) * al, al);
}`;
// a line = one small quad per segment, its width measured on the screen
const LV = `#version 300 es
in vec2 q; in vec3 p0; in vec4 c0; in vec3 p1; ${TURN} uniform float lw; uniform float near;
out vec4 vc; out float vs; out float vz;
void main() {
  vec3 a = turn(p0), b = turn(p1); vec4 ca = clip(a, near), cb = clip(b, near);
  vec2 sa = ca.xy / ca.w * size * .5, sb = cb.xy / cb.w * size * .5, d = sb - sa; float l = length(d); d = l > 1e-4 ? d / l : vec2(1., 0.);
  float h = lw * .5 + .7; vec4 c = q.x < .5 ? ca : cb;
  c.xy += (vec2(-d.y, d.x) * q.y * h + d * (q.x * 2. - 1.) * min(.3, lw * .15)) / size * 2. * c.w;
  vc = c0; vs = q.y * h; vz = q.x < .5 ? a.z : b.z; gl_Position = c0.a < .01 ? vec4(2., 2., 2., 1.) : c;
}`;
const LF = `#version 300 es
precision highp float;
in vec4 vc; in float vs; in float vz; uniform float lw; uniform float al; uniform float soft; uniform float dim;
out vec4 o;
void main() {
  float a = soft > .5 ? pow(max(0., 1. - abs(vs) / (lw * .5)), 2.) : clamp(lw * .5 + .5 - abs(vs), 0., 1.);
  a *= al * vc.a * (1. - dim * clamp((vz + 1.) / 2., 0., 1.)); o = vec4(vc.rgb * a, a);
}`;

export function createGL() {
  const cv = document.createElement('canvas');
  const gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const link = (v, f) => { const g = gl.createProgram(); gl.attachShader(g, sh(gl.VERTEX_SHADER, v)); gl.attachShader(g, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(g); if (!gl.getProgramParameter(g, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(g)); return g; };
  let pg, lg; try { pg = link(VS, FS); lg = link(LV, LF); } catch (e) { console.warn(e); return null; }
  const uni = (g, ns) => Object.fromEntries(ns.map(n => [n, gl.getUniformLocation(g, n)])), att = (g, ns) => Object.fromEntries(ns.map(n => [n, gl.getAttribLocation(g, n)]));
  const U = uni(pg, ['mixT', 'rot', 'view', 'size', 'col', 'tex', 'hasTex', 'tt', 'sm', 'al']), at = att(pg, ['pa', 'pb', 'na', 'nb', 'uv', 'vc']);
  const LU = uni(lg, ['rot', 'view', 'size', 'lw', 'near', 'al', 'soft', 'dim']), la = att(lg, ['q', 'p0', 'c0', 'p1']);
  const mv = gl.createVertexArray(), lv = gl.createVertexArray();
  let m = null, lost = false;
  cv.addEventListener('webglcontextlost', () => { lost = true; });
  const buf = (target, data, use = gl.STATIC_DRAW) => { gl.bindVertexArray(null); const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, use); return b; };
  function normals(P, F, N) {
    N.fill(0);
    for (let i = 0; i < F.length; i += 3) {
      const a = 3 * F[i], b = 3 * F[i + 1], c = 3 * F[i + 2];
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      for (const k of [a, b, c]) { N[k] += x; N[k + 1] += y; N[k + 2] += z; }
    }
    return N;
  }
  function free() { if (!m) return; for (const b of [m.uv, m.vc, m.ix, ...m.pose.flatMap(q => [q.p, q.n])]) if (b) gl.deleteBuffer(b); for (const t of m.tex) if (t) gl.deleteTexture(t); m = null; }
  /** g: { P0, F, uv, vc: colour per vertex, parts: [{ start, count, col, img, sc, off }], imgs: [{ w, h, d }] } */
  function setMesh(g) {
    free();
    const n = g.P0.length;
    m = { F: g.F, parts: g.parts, N: new Float32Array(n), uv: buf(gl.ARRAY_BUFFER, g.uv || new Float32Array(n / 3 * 2)), vc: g.vc ? buf(gl.ARRAY_BUFFER, g.vc) : null, ix: buf(gl.ELEMENT_ARRAY_BUFFER, g.F), tex: [],
      pose: [0, 1].map(() => ({ key: null, p: buf(gl.ARRAY_BUFFER, g.P0, gl.DYNAMIC_DRAW), n: buf(gl.ARRAY_BUFFER, normals(g.P0, g.F, new Float32Array(n)), gl.DYNAMIC_DRAW) })) };
    (g.imgs || []).forEach((im, i) => {
      if (!im) return;
      const t = m.tex[i] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, im.w, im.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(im.d.buffer, im.d.byteOffset, im.d.byteLength));
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    });
  }
  /** Make sure pose `key` is on the card; compute(key) returns its positions. keep: the other pose in use. */
  function pose(key, keep, compute) {
    let q = m.pose.find(x => x.key === key);
    if (q) return q;
    q = m.pose.find(x => x.key !== keep) || m.pose[0];
    const P = compute(key);
    gl.bindBuffer(gl.ARRAY_BUFFER, q.p); gl.bufferSubData(gl.ARRAY_BUFFER, 0, P);
    gl.bindBuffer(gl.ARRAY_BUFFER, q.n); gl.bufferSubData(gl.ARRAY_BUFFER, 0, normals(P, m.F, m.N));
    q.key = key; return q;
  }
  let lb = null, lbSize = 0; const quad = buf(gl.ARRAY_BUFFER, new Float32Array([0, -1, 0, 1, 1, -1, 1, 1]));
  /**
   * One picture. v: view. M (model or null): { a, b: pose keys, t: how far between them, compute, plain: colour, alpha: 0 = depth only }.
   * L (lines or null): { data: ArrayBuffer of n + 1 points (3 floats + rgba bytes; a = 0 hides the segment to the next point), n, lw, back: opacity of lines behind the model, glow }.
   */
  function draw(w, h, W, H, v, M, L) {
    if (lost || (M && !m)) return null;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
    const cam = (u) => { gl.uniform4f(u.rot, Math.cos(v.yaw), Math.sin(v.yaw), Math.cos(v.pitch), Math.sin(v.pitch)); gl.uniform4f(u.view, v.f, v.x, v.y, v.D); gl.uniform2f(u.size, W, H); };
    if (M) {
      const qa = pose(M.a, M.b, M.compute), qb = M.b === M.a ? qa : pose(M.b, M.a, M.compute);
      gl.useProgram(pg); gl.bindVertexArray(mv);
      for (const [k, bf, s] of [['pa', qa.p, 3], ['pb', qb.p, 3], ['na', qa.n, 3], ['nb', qb.n, 3], ['uv', m.uv, 2], ['vc', m.vc, 3]]) {
        if (at[k] < 0) continue;
        if (!bf) { gl.disableVertexAttribArray(at[k]); gl.vertexAttrib3f(at[k], 1, 1, 1); continue; }
        gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.enableVertexAttribArray(at[k]); gl.vertexAttribPointer(at[k], s, gl.FLOAT, false, 0, 0);
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ix);
      gl.uniform1f(U.mixT, M.t); cam(U); gl.uniform1i(U.tex, 0); gl.uniform1f(U.sm, m.F.length > 300 ? 1 : 0); gl.uniform1f(U.al, M.alpha);
      if (!M.alpha) gl.colorMask(false, false, false, false);
      for (const p of m.parts) {
        const t = p.img >= 0 ? m.tex[p.img] : null, c = p.col || (m.vc ? [1, 1, 1] : M.plain);
        gl.uniform1f(U.hasTex, t ? 1 : 0); if (t) gl.bindTexture(gl.TEXTURE_2D, t);
        gl.uniform3f(U.col, c[0], c[1], c[2]); gl.uniform4f(U.tt, p.sc ? p.sc[0] : 1, p.sc ? p.sc[1] : 1, p.off ? p.off[0] : 0, p.off ? p.off[1] : 0);
        gl.drawElements(gl.TRIANGLES, p.count, gl.UNSIGNED_INT, p.start * 4);
      }
      gl.colorMask(true, true, true, true);
    }
    if (L && L.n > 0) {
      gl.useProgram(lg); gl.bindVertexArray(lv);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(la.q); gl.vertexAttribPointer(la.q, 2, gl.FLOAT, false, 0, 0);
      if (!lb) lb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, lb); const bytes = (L.n + 1) * 16;
      if (bytes > lbSize) { lbSize = bytes; gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.DYNAMIC_DRAW); }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Uint8Array(L.data, 0, bytes));
      for (const [k, n, ty, nm, off] of [['p0', 3, gl.FLOAT, false, 0], ['c0', 4, gl.UNSIGNED_BYTE, true, 12], ['p1', 3, gl.FLOAT, false, 16]]) { gl.enableVertexAttribArray(la[k]); gl.vertexAttribPointer(la[k], n, ty, nm, 16, off); gl.vertexAttribDivisor(la[k], 1); }
      cam(LU); gl.uniform1f(LU.near, .02); gl.uniform1f(LU.dim, .5);
      gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const run = (lw, al, soft) => { gl.uniform1f(LU.lw, lw); gl.uniform1f(LU.al, al); gl.uniform1f(LU.soft, soft); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, L.n); };
      if (L.back > .004) { gl.depthFunc(gl.GREATER); run(L.lw, L.back, 0); gl.depthFunc(gl.LEQUAL); }
      if (L.glow) run(L.lw * 3 + 9, .22, 1);
      run(L.lw, 1, 0);
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
    gl.bindVertexArray(null);
    return cv;
  }
  return { setMesh, draw, get lost() { return lost; } };
}
