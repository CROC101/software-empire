// Draws the sewn garments: one WebGL2 canvas for the whole shop, every picture is copied out of it.
const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec2 ao; layout(location=2) in vec2 uv; layout(location=3) in vec3 n; layout(location=4) in vec3 b;
uniform mat4 V; uniform mat3 R; uniform vec3 lo,sz,mid,off; uniform vec2 uvs; uniform float mx;
out vec3 P,N,B; out vec2 U,A,M;
void main(){ P=R*(lo+p*sz-mid)+off; N=R*n; B=R*b; A=ao; M=uv*mx; U=vec2(uv.x*uvs.x,1.-uv.y*uvs.y); gl_Position=V*vec4(P,1); }`;
const FS = `#version 300 es
precision highp float;
in vec3 P,N,B; in vec2 U,A,M; out vec4 o;
uniform sampler2D T,W; uniform vec3 eye,rimc; uniform float sheen,bump,wscale,flatten;
void main(){
  vec4 t=texture(T,U);
  vec3 a=t.rgb*t.rgb, n=normalize(N), b=normalize(B), e=normalize(eye-P);
  float s=gl_FrontFacing?1.:-1.; n*=s;
  float h=texture(W,M*wscale).r;
  vec3 dx=dFdx(P), dy=dFdy(P), r1=cross(dy,n), r2=cross(n,dx); float d=dot(dx,r1);
  vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);
  n=normalize(abs(d)*n-g*bump);
  float ao=mix(A.x,1.,flatten), c=sqrt(max(0.,1.-ao));
  vec3 L=normalize(vec3(-.62,-.62,.62)), F=normalize(vec3(.85,-.42,.18)), K=normalize(vec3(.25,.9,.5));
  float k=max(dot(n,L)*.86+.14,0.)*mix(smoothstep(c-.55,c+.30,dot(b,L)),1.,flatten);
  float f=max(dot(n,F)*.7+.3,0.), r=pow(1.-max(dot(n,e),0.),3.)*max(dot(n,K)*.6+.4,0.);
  vec3 sky=mix(vec3(.30,.27,.22),vec3(.52,.58,.62),dot(mix(b,n,.5),vec3(0,0,1))*.5+.5);
  vec3 li=vec3(1.62,1.52,1.36)*k+vec3(.20,.26,.32)*f*ao+sky*(ao*ao*.7+.22);
  vec3 col=a*li*(.93+.14*h)+rimc*r*sheen*ao;
  if(s<0.){ col=a*a*.35+a*.42; col*=.20+.85*A.y*A.y; }
  col=col/(1.+col*.16); o=vec4(sqrt(clamp(col,0.,1.)),1);
}`;

export const cv = document.createElement("canvas");
// no graphics card in use: the processor draws, so moving pictures are smaller, have fewer triangles and no smoothed edges
export const soft = (() => {
  const g = document.createElement("canvas").getContext("webgl2");
  if (!g) return false;
  const name = String(
    g.getParameter(
      g.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ?? g.RENDERER,
    ),
  );
  g.getExtension("WEBGL_lose_context")?.loseContext();
  return /swiftshader|llvmpipe|basic render/i.test(name);
})();
export const mode = { rough: false }; // true while the loop draws a moving picture without a graphics card
const gl = cv.getContext("webgl2", {
  antialias: !soft,
  alpha: true,
  premultipliedAlpha: true,
  preserveDrawingBuffer: true,
  powerPreference: "high-performance",
});
export const ok = Boolean(gl);
let pr,
  un = {};
if (ok) {
  const sh = (t, s) => {
    const x = gl.createShader(t);
    gl.shaderSource(x, s);
    gl.compileShader(x);
    if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x));
    return x;
  };
  pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr);
  gl.useProgram(pr);
  for (let i = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i--;) {
    const n = gl.getActiveUniform(pr, i).name;
    un[n] = gl.getUniformLocation(pr, n);
  }
  gl.uniform1i(un.T, 0);
  gl.uniform1i(un.W, 1);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);
}

// ---- meshes
const TYPES = {
  idx: Uint16Array,
  pos: Uint16Array,
  uv: Uint16Array,
  ao: Uint8Array,
  open: Uint8Array,
  bent: Int8Array,
  root: Uint16Array,
};
function normals(m, pos) {
  // seam points share one normal
  const { idx, root, nv, sz } = m,
    n = m.acc.fill(0),
    kx = sz[0],
    ky = sz[1],
    kz = sz[2];
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3,
      b = idx[i + 1] * 3,
      c = idx[i + 2] * 3;
    const ux = (pos[b] - pos[a]) * kx,
      uy = (pos[b + 1] - pos[a + 1]) * ky,
      uz = (pos[b + 2] - pos[a + 2]) * kz;
    const vx = (pos[c] - pos[a]) * kx,
      vy = (pos[c + 1] - pos[a + 1]) * ky,
      vz = (pos[c + 2] - pos[a + 2]) * kz;
    const x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx;
    for (const j of [root[idx[i]] * 3, root[idx[i + 1]] * 3, root[idx[i + 2]] * 3]) {
      n[j] += x;
      n[j + 1] += y;
      n[j + 2] += z;
    }
  }
  const o = m.nor;
  for (let i = 0; i < nv; i++) {
    const j = root[i] * 3,
      l = 127 / (Math.hypot(n[j], n[j + 1], n[j + 2]) || 1);
    o[i * 4] = n[j] * l;
    o[i * 4 + 1] = n[j + 1] * l;
    o[i * 4 + 2] = n[j + 2] * l;
  }
  return o;
}
// Far fewer triangles for moving pictures: points inside a piece join one neighbour, points on an edge stay, so no seam opens.
export function thin({ idx, uv, nv }) {
  const edges = new Map(),
    edge = new Uint8Array(nv),
    up = Uint16Array.from({ length: nv }, (_, i) => i),
    best = new Map(),
    out = [];
  const piece = (i) => {
    while (up[i] !== i) i = up[i] = up[up[i]];
    return i;
  };
  const area = (a, b, c) =>
    (uv[b * 2] - uv[a * 2]) * (uv[c * 2 + 1] - uv[a * 2 + 1]) -
    (uv[c * 2] - uv[a * 2]) * (uv[b * 2 + 1] - uv[a * 2 + 1]);
  for (let i = 0; i < idx.length; i++) {
    const a = idx[i],
      b = idx[i % 3 === 2 ? i - 2 : i + 1],
      e = Math.min(a, b) * 65536 + Math.max(a, b);
    edges.set(e, (edges.get(e) ?? 0) + 1);
    up[piece(a)] = piece(b);
  }
  let sum = 0;
  for (const [e, n] of edges) {
    const a = Math.floor(e / 65536),
      b = e % 65536;
    sum += Math.hypot(uv[a * 2] - uv[b * 2], uv[a * 2 + 1] - uv[b * 2 + 1]);
    if (n === 1) edge[a] = edge[b] = 1;
  }
  const size = (sum / edges.size) * 2.8,
    cell = (i) =>
      (piece(i) * 65536 + Math.floor(uv[i * 2] / size)) * 65536 + Math.floor(uv[i * 2 + 1] / size);
  const off = (i) => Math.hypot(((uv[i * 2] / size) % 1) - 0.5, ((uv[i * 2 + 1] / size) % 1) - 0.5);
  for (let i = 0; i < nv; i++)
    if (!edge[i]) {
      const k = cell(i),
        j = best.get(k);
      if (j === undefined || off(i) < off(j)) best.set(k, i);
    }
  const to = (i) => (edge[i] ? i : best.get(cell(i)));
  for (let i = 0; i < idx.length; i += 3) {
    const a = to(idx[i]),
      b = to(idx[i + 1]),
      c = to(idx[i + 2]);
    if (area(a, b, c) * area(idx[i], idx[i + 1], idx[i + 2]) > 0) out.push(a, b, c); // a triangle that turned over is always covered by another one
  }
  return new Uint16Array(out);
}
const cache = {};
export const mesh = (name) => (cache[name] ??= load(name));
async function load(name) {
  const r = await fetch(new URL(`m/${name}.bin`, import.meta.url));
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  const buf = await r.arrayBuffer(),
    n = new DataView(buf).getUint32(0, true),
    m = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  for (const k in m.at) m[k] = new TYPES[k](buf, 4 + n + m.at[k][0], m.at[k][1]);
  m.sz = m.hi.map((h, i) => h - m.lo[i]);
  m.mid = m.box[0].map((a, i) => (a + m.box[1][i]) / 2);
  m.size = m.box[0].map((a, i) => m.box[1][i] - a);
  m.acc = new Float32Array(m.nv * 3);
  m.nor = new Int8Array(m.nv * 4);
  normals(m, m.pos);
  const { nv } = m,
    st = new Uint8Array(nv * 12),
    sv = new DataView(st.buffer);
  for (let i = 0; i < nv; i++) {
    sv.setUint16(i * 12, m.uv[i * 2], true);
    sv.setUint16(i * 12 + 2, m.uv[i * 2 + 1], true);
    sv.setUint8(i * 12 + 4, m.ao[i]);
    sv.setUint8(i * 12 + 5, m.open[i]);
    for (let k = 0; k < 3; k++) sv.setInt8(i * 12 + 8 + k, m.bent[i * 3 + k]);
  }
  m.vao = gl.createVertexArray();
  gl.bindVertexArray(m.vao);
  const put = (data, use) => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, use);
    return b;
  };
  const at = (l, s, t, stride, o) => {
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, s, t, true, stride, o);
  };
  put(st, gl.STATIC_DRAW);
  at(2, 2, gl.UNSIGNED_SHORT, 12, 0);
  at(1, 2, gl.UNSIGNED_BYTE, 12, 4);
  at(4, 3, gl.BYTE, 12, 8);
  m.pb = put(m.pos, gl.DYNAMIC_DRAW);
  at(0, 3, gl.UNSIGNED_SHORT, 6, 0);
  m.nb = put(m.nor, gl.DYNAMIC_DRAW);
  at(3, 3, gl.BYTE, 4, 0);
  const ib = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  const few = soft ? thin(m) : [],
    all = new Uint16Array(m.idx.length + few.length);
  all.set(m.idx);
  all.set(few, m.idx.length);
  m.few = few.length;
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, all, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return m;
}

// ---- from flat pieces to a worn garment, t 0..1
const TURN = { F: 0, B: Math.PI, HR: Math.PI / 2, HL: -Math.PI / 2 },
  ease = (x) => {
    x = Math.min(1, Math.max(0, x));
    return x * x * (3 - 2 * x);
  };
export async function sewing(m) {
  if (m.sew) return m;
  const r = await fetch(new URL(`m/${m.name}.sew.bin`, import.meta.url));
  if (!r.ok) throw new Error(`${m.name}.sew: ${r.status}`);
  const S = new Uint16Array(await r.arrayBuffer()),
    { nv, lo, sz } = m,
    [W, H] = m.sheet,
    mx = Math.max(W, H) / 65535,
    x3 = nv * 3;
  const box = m.panels.map((p) => {
    const x = p.segs.flatMap((s) => s[1].map((q) => q[0]));
    return [Math.min(...x) - 0.004, Math.max(...x) + 0.004];
  });
  m.pan = new Uint8Array(nv);
  const c = m.panels.map(() => [0, 0, 0, 0, 0, 0]);
  for (let i = 0; i < nv; i++) {
    const u = m.uv[i * 2] * mx,
      k = Math.max(
        0,
        box.findIndex((b) => u >= b[0] && u <= b[1]),
      ),
      q = c[k];
    m.pan[i] = k;
    q[0]++;
    q[1] += u;
    q[2] += m.uv[i * 2 + 1] * mx;
    for (let a = 0; a < 3; a++) q[3 + a] += lo[a] + (S[i * 3 + a] / 65535) * sz[a];
  }
  m.ctr = c.map(([n, ...q]) => q.map((v) => v / n));
  m.turn = m.panels.map((p) => TURN[p.id] ?? 0);
  m.res = new Float32Array(x3);
  m.fpos = new Float32Array(x3);
  m.k = S.length / x3;
  for (let i = 0; i < nv; i++) {
    const k = m.pan[i],
      q = m.ctr[k],
      x = m.uv[i * 2] * mx - q[0],
      z = m.uv[i * 2 + 1] * mx - q[1],
      a = m.turn[k];
    m.res[i * 3] = lo[0] + (S[i * 3] / 65535) * sz[0] - q[2] - x * Math.cos(a);
    m.res[i * 3 + 1] = lo[1] + (S[i * 3 + 1] / 65535) * sz[1] - q[3] - x * Math.sin(a);
    m.res[i * 3 + 2] = lo[2] + (S[i * 3 + 2] / 65535) * sz[2] - q[4] - z;
  }
  // how far the cloth ever gets from the middle while it is sewn, sideways and upwards
  m.reach = [0, 2].map((a) => {
    let far = 0;
    for (let i = a; i < S.length; i += 3)
      far = Math.max(far, Math.abs(lo[a] + (S[i] / 65535) * sz[a] - m.mid[a]));
    return far;
  });
  m.fb = gl.createBuffer();
  m.sew = S;
  return m;
}
function pose(m, t, room) {
  const { nv, pan, ctr, turn, res, uv, sew, lo, sz, fpos: f } = m,
    [W, H] = m.sheet,
    mx = Math.max(W, H) / 65535,
    x3 = nv * 3,
    CUT = 0.36;
  if (t < CUT) {
    const s = Math.min(1, room / W),
      P = ctr.map((q, k) => {
        const e = ease((t / CUT) * 1.35 - 0.35 * (k / Math.max(1, ctr.length - 1))),
          a = turn[k] * e;
        return [
          e,
          Math.cos(a),
          Math.sin(a),
          s + (1 - s) * e,
          (q[0] - W / 2) * s * (1 - e) + q[2] * e,
          q[3] * e - 0.3 * Math.sin(Math.PI * e),
          (m.mid[2] + (q[1] - H / 2) * s) * (1 - e) + q[4] * e,
        ];
      });
    for (let i = 0; i < nv; i++) {
      const p = P[pan[i]],
        q = ctr[pan[i]],
        x = (uv[i * 2] * mx - q[0]) * p[3],
        z = (uv[i * 2 + 1] * mx - q[1]) * p[3],
        e = p[0];
      f[i * 3] = p[4] + x * p[1] + res[i * 3] * e;
      f[i * 3 + 1] = p[5] + x * p[2] + res[i * 3 + 1] * e;
      f[i * 3 + 2] = p[6] + z + res[i * 3 + 2] * e;
    }
  } else {
    const g = Math.min(0.99999, (t - CUT) / (1 - CUT)) * (m.k - 1),
      a = Math.floor(g) * x3,
      b = a + x3,
      w = g - Math.floor(g);
    for (let i = 0; i < x3; i++) {
      const c = i % 3,
        u = sew[a + i];
      f[i] = lo[c] + ((u + (sew[b + i] - u) * w) / 65535) * sz[c];
    }
  }
}

// ---- cloth grain and printed sheets
const GRAIN = {
    jersey: (x, y) =>
      0.5 +
      0.34 * Math.cos(((Math.abs((x % 16) - 8) * 0.9 + y) * Math.PI) / 4) +
      0.16 * Math.cos((((x % 16) - 8) * Math.PI) / 8),
    twill: (x, y) =>
      0.5 +
      0.42 * Math.sin(((x + y * 0.5) * Math.PI) / 4) * (0.75 + 0.25 * Math.sin((y * Math.PI) / 2)),
    plain: (x, y) => 0.5 + 0.4 * Math.sin((x * Math.PI) / 4) * Math.sin((y * Math.PI) / 4),
    fleece: () => 0.5,
  },
  grains = {};
function grain(kind) {
  if (grains[kind]) return grains[kind];
  const n = 128,
    d = new Uint8Array(n * n);
  let r = 7;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      r = (r * 16807) % 2147483647;
      d[y * n + x] =
        255 *
        Math.min(
          1,
          Math.max(
            0,
            GRAIN[kind](x, y) + ((r % 1000) / 1000 - 0.5) * (kind === "fleece" ? 0.8 : 0.16),
          ),
        );
    }
  const t = (grains[kind] = gl.createTexture());
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, n, n, 0, gl.RED, gl.UNSIGNED_BYTE, d);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  return t;
}
const aniso = ok && gl.getExtension("EXT_texture_filter_anisotropic");
export function sheetTexture(canvas, old) {
  const t = old ?? gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, canvas);
  gl.generateMipmap(gl.TEXTURE_2D);
  for (const [k, v] of [
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR],
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  if (aniso) gl.texParameteri(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  return t;
}

// Smoothed edges for a picture at rest when the processor draws. The board itself has none: that makes moving pictures twice as fast.
let fb, col, dep;
function smoothed() {
  if (!fb) {
    fb = gl.createFramebuffer();
    col = gl.createRenderbuffer();
    dep = gl.createRenderbuffer();
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  if (fb.w === cv.width && fb.h === cv.height) return;
  fb.w = cv.width;
  fb.h = cv.height;
  for (const [b, as, at] of [
    [col, gl.RGBA8, gl.COLOR_ATTACHMENT0],
    [dep, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT],
  ]) {
    gl.bindRenderbuffer(gl.RENDERBUFFER, b);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, as, fb.w, fb.h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, b);
  }
}

// ---- one picture: list = [{ m, tex, look, yaw, pitch, off, t, room }], half = metres from the middle to the top edge
export function paint(ctx, w, h, list, { half = 0.5, dist = 3.2, x = 0, y = 0 } = {}) {
  w = Math.round(w);
  h = Math.round(h);
  if (!ok || !w || !h) return;
  if (cv.width < w || cv.height < h) {
    cv.width = Math.max(cv.width, w);
    cv.height = Math.max(cv.height, h);
  }
  const fine = soft && !mode.rough,
    low = cv.height - h;
  if (fine) smoothed();
  gl.viewport(0, cv.height - h, w, h);
  gl.enable(gl.SCISSOR_TEST);
  gl.scissor(0, cv.height - h, w, h);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const f = dist / half,
    near = 0.3,
    far = dist + 6,
    q = (far + near) / (far - near);
  gl.uniformMatrix4fv(un.V, false, [
    (f * h) / w,
    0,
    0,
    0,
    x,
    y,
    q,
    1,
    0,
    f,
    0,
    0,
    x * dist,
    y * dist,
    q * dist - (2 * far * near) / (far - near),
    dist,
  ]);
  gl.uniform3f(un.eye, 0, -dist, 0);
  for (const {
    m,
    tex,
    look = {},
    yaw = 0,
    pitch = 0,
    off = [0, 0, 0],
    t = 1,
    room = 1.2,
  } of list) {
    const live = t < 1 && m.sew,
      c = Math.cos(yaw),
      s = Math.sin(yaw),
      a = Math.cos(pitch),
      b = Math.sin(pitch),
      mx = Math.max(...m.sheet);
    gl.bindVertexArray(m.vao);
    if (live) {
      if (m.t !== t) {
        pose(m, t, room);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.nb);
        gl.bufferData(gl.ARRAY_BUFFER, normals({ ...m, sz: [1, 1, 1] }, m.fpos), gl.DYNAMIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.fb);
        gl.bufferData(gl.ARRAY_BUFFER, m.fpos, gl.DYNAMIC_DRAW);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
      }
    } else if (m.t !== undefined && m.t !== 1) {
      gl.bindBuffer(gl.ARRAY_BUFFER, m.nb);
      gl.bufferData(gl.ARRAY_BUFFER, normals(m, m.pos), gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.pb);
      gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, 6, 0);
    }
    m.t = live ? t : 1;
    gl.uniform3fv(un.lo, live ? [0, 0, 0] : m.lo);
    gl.uniform3fv(un.sz, live ? [1, 1, 1] : m.sz);
    gl.uniform3fv(un.mid, m.mid);
    gl.uniform3fv(un.off, off);
    gl.uniformMatrix3fv(un.R, false, [c, a * s, b * s, -s, a * c, b * c, 0, -b, a]);
    gl.uniform2f(un.uvs, mx / m.sheet[0], mx / m.sheet[1]);
    gl.uniform1f(un.mx, mx);
    gl.uniform1f(un.flatten, live ? 1 - ease((t - 0.45) / 0.5) : 0);
    gl.uniform1f(un.sheen, look.sheen ?? 0.12);
    gl.uniform3fv(un.rimc, look.rim ?? [1, 0.95, 0.85]);
    gl.uniform1f(un.bump, look.bump ?? 0.0005);
    gl.uniform1f(un.wscale, look.scale ?? 34);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, grain(look.grain ?? "jersey"));
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (mode.rough) gl.drawElements(gl.TRIANGLES, m.few, gl.UNSIGNED_SHORT, m.idx.length * 2);
    else gl.drawElements(gl.TRIANGLES, m.idx.length, gl.UNSIGNED_SHORT, 0);
  }
  if (fine) {
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
    gl.blitFramebuffer(0, low, w, cv.height, 0, low, w, cv.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  gl.bindVertexArray(null);
  if (ctx) {
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(cv, 0, 0, w, h, 0, 0, w, h);
  }
}
