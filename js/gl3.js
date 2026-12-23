// WebGL view of the original 3D model: every face, real depth, real textures.
// Two poses are kept on the graphics card and blended in the shader, so motion baked at 15 poses a second runs smoothly.
const VS = `#version 300 es
in vec3 pa; in vec3 pb; in vec3 na; in vec3 nb; in vec2 uv;
uniform float mixT; uniform vec4 rot; uniform vec4 view; uniform vec2 size;
out vec3 vn; out vec3 vp; out vec2 vt;
vec3 turn(vec3 p) { float x = rot.x * p.x + rot.y * p.z, z = -rot.y * p.x + rot.x * p.z; return vec3(x, rot.z * p.y - rot.w * z, rot.w * p.y + rot.z * z); }
void main() {
  vec3 p = turn(mix(pa, pb, mixT)); vn = turn(mix(na, nb, mixT)); vp = p; vt = uv;
  float w = view.w + p.z; // view = focal length, centre x, centre y, distance
  gl_Position = vec4((view.y * w + p.x * view.x) / size.x * 2. - w, w - (view.z * w - p.y * view.x) / size.y * 2., 1.545 * w - 3.818, w);
}`;
const FS = `#version 300 es
precision highp float;
in vec3 vn; in vec3 vp; in vec2 vt; uniform vec3 col; uniform sampler2D tex; uniform float hasTex; uniform vec4 tt; uniform float sm;
out vec4 o;
void main() {
  vec4 c = vec4(col, 1.);
  if (hasTex > .5) { vec4 t = texture(tex, vt * tt.xy + tt.zw); if (t.a < .35) discard; c.rgb = t.rgb * col; }
  vec3 f = normalize(cross(dFdx(vp), dFdy(vp))), n = normalize(vn);
  if (f.z > 0.) f = -f; if (n.z > 0.) n = -n;
  if (dot(f, n) < .72 || sm < .5) n = f; // sharp corners stay sharp
  float l = .46 + .5 * max(0., dot(n, normalize(vec3(-.35, .5, -.8)))) + .12 * max(0., n.y);
  o = vec4(c.rgb * min(l, 1.12), 1.);
}`;

export function createGL() {
  const cv = document.createElement('canvas');
  const gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  let pg; try { pg = gl.createProgram(); gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pg); if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) return null; } catch (e) { console.warn(e); return null; }
  const A = (n) => gl.getAttribLocation(pg, n), U = Object.fromEntries(['mixT', 'rot', 'view', 'size', 'col', 'tex', 'hasTex', 'tt', 'sm'].map(n => [n, gl.getUniformLocation(pg, n)]));
  const at = { pa: A('pa'), pb: A('pb'), na: A('na'), nb: A('nb'), uv: A('uv') };
  let m = null, lost = false;
  cv.addEventListener('webglcontextlost', () => { lost = true; });
  const buf = (target, data, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, use); return b; };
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
  function free() { if (!m) return; for (const b of [m.uv, m.ix, ...m.pose.flatMap(q => [q.p, q.n])]) gl.deleteBuffer(b); for (const t of m.tex) if (t) gl.deleteTexture(t); m = null; }
  /** g: { P0, F, uv, parts: [{ start, count, col, img, sc, off }], imgs: [{ w, h, d }] } */
  function setMesh(g) {
    free();
    const n = g.P0.length;
    m = { F: g.F, parts: g.parts, N: new Float32Array(n), uv: buf(gl.ARRAY_BUFFER, g.uv || new Float32Array(n / 3 * 2)), ix: buf(gl.ELEMENT_ARRAY_BUFFER, g.F), tex: [],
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
  function draw(w, h, W, H, v, a, b, mixT, compute, plain) {
    if (lost || !m) return null;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const qa = pose(a, b, compute), qb = b === a ? qa : pose(b, a, compute);
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
    gl.useProgram(pg);
    for (const [k, bf, s] of [['pa', qa.p, 3], ['pb', qb.p, 3], ['na', qa.n, 3], ['nb', qb.n, 3], ['uv', m.uv, 2]]) { if (at[k] < 0) continue; gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.enableVertexAttribArray(at[k]); gl.vertexAttribPointer(at[k], s, gl.FLOAT, false, 0, 0); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ix);
    gl.uniform1f(U.mixT, mixT); gl.uniform4f(U.rot, Math.cos(v.yaw), Math.sin(v.yaw), Math.cos(v.pitch), Math.sin(v.pitch)); gl.uniform4f(U.view, v.f, v.x, v.y, v.D); gl.uniform2f(U.size, W, H);
    gl.uniform1i(U.tex, 0); gl.uniform1f(U.sm, m.F.length > 300 ? 1 : 0);
    for (const p of m.parts) {
      const t = p.img >= 0 ? m.tex[p.img] : null, c = p.col || plain;
      gl.uniform1f(U.hasTex, t ? 1 : 0); if (t) gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform3f(U.col, c[0], c[1], c[2]); gl.uniform4f(U.tt, p.sc ? p.sc[0] : 1, p.sc ? p.sc[1] : 1, p.off ? p.off[0] : 0, p.off ? p.off[1] : 0);
      gl.drawElements(gl.TRIANGLES, p.count, gl.UNSIGNED_INT, p.start * 4);
    }
    return cv;
  }
  return { setMesh, draw, get lost() { return lost; } };
}
