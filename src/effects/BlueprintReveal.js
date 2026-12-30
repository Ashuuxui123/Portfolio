import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useRef } from "react";
import { addPropertyControls, ControlType, RenderTarget } from "./framer.js";
/**
 * Blueprint Reveal: any photo is traced into a clean architectural blueprint (straight, thin
 * drafting lines on blueprint paper). The cursor wipes the drawing away with a soft cloudy edge
 * to reveal the real photo underneath, and the drawing slowly redraws itself. WebGL, no dependencies.
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 */ const DEFAULT_PHOTO = "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=2000&q=80&auto=format&fit=crop";
const segCache = new Map(); // ---------------------------------------------------------------------------------------------
// Straight-line detection (a compact take on the LSD line segment detector): pixels with similar
// gradient direction are grown into thin regions, and each long, dense region becomes one segment.
// ---------------------------------------------------------------------------------------------
function detectSegments(img, sensitivity, minLen, straighten) {
  const iw = img.naturalWidth,
    ih = img.naturalHeight;
  const aw = Math.min(1100, iw),
    ah = Math.max(1, Math.round((ih * aw) / iw));
  const cv = document.createElement("canvas");
  cv.width = aw;
  cv.height = ah;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  cx.drawImage(img, 0, 0, aw, ah);
  const d = cx.getImageData(0, 0, aw, ah).data;
  const N = aw * ah;
  let g = new Float32Array(N),
    t = new Float32Array(N);
  for (let i = 0; i < N; i++) g[i] = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114; // light blur (separable 1-4-6-4-1) so texture and JPEG noise don't fragment the lines
  const k = [1, 4, 6, 4, 1];
  for (let y = 0; y < ah; y++)
    for (let x = 0; x < aw; x++) {
      let s = 0;
      for (let j = -2; j <= 2; j++) s += g[y * aw + Math.min(aw - 1, Math.max(0, x + j))] * k[j + 2];
      t[y * aw + x] = s / 16;
    }
  for (let y = 0; y < ah; y++)
    for (let x = 0; x < aw; x++) {
      let s = 0;
      for (let j = -2; j <= 2; j++) s += t[Math.min(ah - 1, Math.max(0, y + j)) * aw + x] * k[j + 2];
      g[y * aw + x] = s / 16;
    }
  const mag = new Float32Array(N),
    ang = new Float32Array(N);
  let maxM = 0;
  for (let y = 1; y < ah - 1; y++)
    for (let x = 1; x < aw - 1; x++) {
      const i = y * aw + x;
      const gx = (g[i - aw + 1] + 2 * g[i + 1] + g[i + aw + 1] - g[i - aw - 1] - 2 * g[i - 1] - g[i + aw - 1]) / 8;
      const gy = (g[i + aw - 1] + 2 * g[i + aw] + g[i + aw + 1] - g[i - aw - 1] - 2 * g[i - aw] - g[i - aw + 1]) / 8;
      const m = Math.hypot(gx, gy);
      mag[i] = m;
      ang[i] = Math.atan2(gy, gx);
      if (m > maxM) maxM = m;
    }
  const thr = 5.5 / Math.max(0.1, sensitivity); // order seeds strongest first (bucket sort)
  const B = 1024,
    counts = new Int32Array(B + 1),
    bucket = new Int32Array(N);
  let nSeeds = 0;
  for (let i = 0; i < N; i++)
    if (mag[i] > thr) {
      const b = Math.min(B - 1, (((mag[i] - thr) / (maxM - thr + 1e-6)) * B) | 0);
      bucket[i] = b;
      counts[b + 1]++;
      nSeeds++;
    }
  for (let b = 0; b < B; b++) counts[b + 1] += counts[b];
  const order = new Int32Array(nSeeds),
    pos = counts.slice();
  for (let i = 0; i < N; i++) if (mag[i] > thr) order[pos[bucket[i]]++] = i;
  const used = new Uint8Array(N),
    list = new Int32Array(N);
  const tau = Math.PI / 8,
    segs = [];
  const minPts = Math.max(6, minLen * 0.6);
  for (let o = nSeeds - 1; o >= 0; o--) {
    const seed = order[o];
    if (used[seed]) continue;
    let n = 0;
    list[n++] = seed;
    used[seed] = 1;
    let sx = Math.cos(ang[seed]),
      sy = Math.sin(ang[seed]),
      ra = ang[seed];
    for (let p = 0; p < n; p++) {
      const q = list[p],
        qx = q % aw,
        qy = (q / aw) | 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = qx + dx,
            ny = qy + dy;
          if (nx < 1 || ny < 1 || nx >= aw - 1 || ny >= ah - 1) continue;
          const r = ny * aw + nx;
          if (used[r] || mag[r] <= thr) continue;
          let da = Math.abs(ang[r] - ra);
          if (da > Math.PI) da = 2 * Math.PI - da;
          if (da > tau) continue;
          used[r] = 1;
          list[n++] = r;
          sx += Math.cos(ang[r]);
          sy += Math.sin(ang[r]);
          ra = Math.atan2(sy, sx);
        }
    }
    if (n < minPts) continue; // weighted centroid + principal axis
    let W = 0,
      mx = 0,
      my = 0;
    for (let p = 0; p < n; p++) {
      const q = list[p],
        w = mag[q];
      W += w;
      mx += (q % aw) * w;
      my += ((q / aw) | 0) * w;
    }
    mx /= W;
    my /= W;
    let cxx = 0,
      cyy = 0,
      cxy = 0;
    for (let p = 0; p < n; p++) {
      const q = list[p],
        w = mag[q],
        ex = (q % aw) - mx,
        ey = ((q / aw) | 0) - my;
      cxx += w * ex * ex;
      cyy += w * ey * ey;
      cxy += w * ex * ey;
    }
    const th = 0.5 * Math.atan2(2 * cxy, cxx - cyy),
      ux = Math.cos(th),
      uy = Math.sin(th);
    let l0 = Infinity,
      l1 = -Infinity,
      w0 = Infinity,
      w1 = -Infinity;
    for (let p = 0; p < n; p++) {
      const q = list[p],
        ex = (q % aw) - mx,
        ey = ((q / aw) | 0) - my;
      const l = ex * ux + ey * uy,
        w = -ex * uy + ey * ux;
      if (l < l0) l0 = l;
      if (l > l1) l1 = l;
      if (w < w0) w0 = w;
      if (w > w1) w1 = w;
    }
    const len = l1 - l0 + 1,
      wid = w1 - w0 + 1;
    if (len < minLen || wid > Math.max(7, len * 0.14) || n / (len * wid) < 0.32) continue;
    segs.push({ x1: mx + ux * l0, y1: my + uy * l0, x2: mx + ux * l1, y2: my + uy * l1, len });
  } // merge collinear pieces and the twin edges either side of thin bars
  segs.sort((a, b) => b.len - a.len);
  const dead = new Uint8Array(segs.length);
  for (let pass = 0; pass < 2; pass++)
    for (let a = 0; a < segs.length; a++) {
      if (dead[a]) continue;
      const A = segs[a];
      for (let b = a + 1; b < segs.length; b++) {
        if (dead[b]) continue;
        const S = segs[b];
        let ux = (A.x2 - A.x1) / A.len,
          uy = (A.y2 - A.y1) / A.len;
        const vx = (S.x2 - S.x1) / S.len,
          vy = (S.y2 - S.y1) / S.len;
        if (Math.abs(ux * vx + uy * vy) < 0.9986) continue; // > ~3 degrees apart
        const d1 = Math.abs(-(S.x1 - A.x1) * uy + (S.y1 - A.y1) * ux),
          d2 = Math.abs(-(S.x2 - A.x1) * uy + (S.y2 - A.y1) * ux);
        if (Math.max(d1, d2) > 2.2) continue;
        const p1 = (S.x1 - A.x1) * ux + (S.y1 - A.y1) * uy,
          p2 = (S.x2 - A.x1) * ux + (S.y2 - A.y1) * uy;
        const lo = Math.min(p1, p2),
          hi = Math.max(p1, p2),
          L = A.len;
        if (lo > L + Math.max(8, L * 0.08) || hi < -Math.max(8, L * 0.08)) continue;
        const n0 = Math.min(0, lo),
          n1 = Math.max(L, hi);
        const ox = A.x1,
          oy = A.y1;
        A.x1 = ox + ux * n0;
        A.y1 = oy + uy * n0;
        A.x2 = ox + ux * n1;
        A.y2 = oy + uy * n1;
        A.len = n1 - n0;
        dead[b] = 1;
      }
    } // close corners: where two lines nearly meet at an angle, extend both to their intersection
  const live = segs.filter((_, i) => !dead[i]);
  const reach = 12;
  for (let a = 0; a < live.length; a++)
    for (let b = a + 1; b < live.length; b++) {
      const A = live[a],
        S = live[b];
      const ax = A.x2 - A.x1,
        ay = A.y2 - A.y1,
        bx = S.x2 - S.x1,
        by = S.y2 - S.y1;
      const den = ax * by - ay * bx;
      if (Math.abs(den) < 0.34 * A.len * S.len) continue; // under ~20 degrees apart
      const tA = ((S.x1 - A.x1) * by - (S.y1 - A.y1) * bx) / den,
        tB = ((S.x1 - A.x1) * ay - (S.y1 - A.y1) * ax) / den;
      const gA = tA < 0 ? -tA * A.len : tA > 1 ? (tA - 1) * A.len : 0,
        gB = tB < 0 ? -tB * S.len : tB > 1 ? (tB - 1) * S.len : 0; // both must end near the intersection (an L or T corner), not cross in their middles
      const nearA = Math.min(Math.abs(tA), Math.abs(1 - tA)) * A.len,
        nearB = Math.min(Math.abs(tB), Math.abs(1 - tB)) * S.len;
      if (gA > reach || gB > reach || nearA > reach || nearB > reach) continue;
      const ix = A.x1 + ax * tA,
        iy = A.y1 + ay * tA;
      if (Math.abs(tA) < Math.abs(1 - tA)) {
        A.x1 = ix;
        A.y1 = iy;
      } else {
        A.x2 = ix;
        A.y2 = iy;
      }
      if (Math.abs(tB) < Math.abs(1 - tB)) {
        S.x1 = ix;
        S.y1 = iy;
      } else {
        S.x2 = ix;
        S.y2 = iy;
      }
      A.len = Math.hypot(A.x2 - A.x1, A.y2 - A.y1);
      S.len = Math.hypot(S.x2 - S.x1, S.y2 - S.y1);
    }
  const s = iw / aw,
    snap = (straighten * Math.PI) / 180,
    out = [];
  for (let i = 0; i < live.length; i++) {
    let { x1, y1, x2, y2 } = live[i];
    const a = Math.abs(Math.atan2(y2 - y1, x2 - x1)) % Math.PI;
    if (Math.abs(a - Math.PI / 2) < snap) {
      const m = (x1 + x2) / 2;
      x1 = x2 = m;
    } else if (a < snap || Math.PI - a < snap) {
      const m = (y1 + y2) / 2;
      y1 = y2 = m;
    }
    out.push({ x1: x1 * s, y1: y1 * s, x2: x2 * s, y2: y2 * s, len: Math.hypot(x2 - x1, y2 - y1) * s });
  }
  out.sort((a, b) => b.len - a.len);
  return { segs: out.slice(0, 3e3), iw, ih };
}
export default function BlueprintReveal(props) {
  const {
    image,
    drawing,
    customDrawing,
    paper,
    ink,
    lineWidth,
    detail,
    sensitivity,
    straighten,
    overshoot,
    grid,
    sheet,
    title,
    subtitle,
    shade,
    mode,
    trigger,
    brush,
    softness,
    cloud,
    heal,
    rim,
    sweep,
    drawIn,
    editorPreview,
    style,
  } = props;
  const rootRef = useRef(null);
  const cvsRef = useRef(null);
  const photoSrc = (typeof image === "string" ? image : image?.src) || DEFAULT_PHOTO;
  const drawSrc = (typeof customDrawing === "string" ? customDrawing : customDrawing?.src) || "";
  useEffect(() => {
    const root = rootRef.current,
      cvs = cvsRef.current;
    if (!root || !cvs) return;
    const gl = cvs.getContext("webgl", { antialias: false, premultipliedAlpha: false });
    if (!gl) return;
    const onCanvas = RenderTarget.current() === RenderTarget.canvas;
    const reduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hex = (c, fb) => {
      const h = /^#?([0-9a-f]{6})/i.exec((c || "").trim());
      if (h) {
        const n = parseInt(h[1], 16);
        return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
      }
      const r = /rgba?\(([^)]+)\)/i.exec(c || "");
      if (r) {
        const p = r[1].split(",").map(parseFloat);
        return [p[0] / 255, p[1] / 255, p[2] / 255];
      }
      return fb;
    };
    const P = hex(paper, [0.11, 0.24, 0.62]),
      I = hex(ink, [0.93, 0.95, 1]);
    const css = (c, a = 1) => "rgba(" + ((c[0] * 255) | 0) + "," + ((c[1] * 255) | 0) + "," + ((c[2] * 255) | 0) + "," + a + ")"; // ---------- WebGL ----------
    const vs = "attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * .5 + .5; vUv.y = 1. - vUv.y; gl_Position = vec4(p, 0., 1.); }";
    const fs = [
      "precision highp float; varying vec2 vUv;",
      "uniform sampler2D uPhoto, uMask, uDraw; uniform vec2 uRes, uImg; uniform vec3 uInk;",
      "uniform float uTime, uSoft, uCloud, uRim, uShade, uMode, uReady, uDpr;",
      "float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }",
      "float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);",
      "return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }",
      "float fbm(vec2 p){ float v = 0., a = .5; for(int i = 0; i < 5; i++){ v += a * noise(p); p *= 2.03; a *= .5; } return v; }",
      "void main(){",
      "float rs = uRes.x / uRes.y, ri = uImg.x / uImg.y;",
      "vec2 s = rs > ri ? vec2(1., ri / rs) : vec2(rs / ri, 1.);",
      "vec2 uv = (vUv - .5) * s + .5;",
      "vec3 photo = texture2D(uPhoto, uv).rgb;",
      "vec3 bp = texture2D(uDraw, vUv).rgb;",
      "if (uShade > 0.) {",
      "vec2 f = vUv * uRes;",
      "float dark = smoothstep(.6, .9, 1. - dot(photo, vec3(.299, .587, .114)));",
      "float h = 1. - smoothstep(0., uDpr, abs(mod(f.x + f.y, 7. * uDpr) - 3.5 * uDpr) - .35 * uDpr);",
      "bp = mix(bp, uInk, h * dark * uShade * .35 * uReady);",
      "}",
      "float m = texture2D(uMask, vUv).r;",
      "float n = fbm(vUv * vec2(rs, 1.) * 5. + uTime * .08);",
      "float field = m + (n - .5) * .6 * uCloud;",
      "float w = .02 + uSoft * .12;",
      "float rev = smoothstep(.47 - w, .47 + w, field) * uReady;",
      "float rimL = uRim * (smoothstep(.40 - w * .4, .44 - w * .2, field) - smoothstep(.44 - w * .2, .47, field)) * uReady;",
      "vec3 a = uMode > .5 ? photo : bp, b = uMode > .5 ? bp : photo;",
      "vec3 col = mix(a, b, rev);",
      "col = mix(col, uInk, clamp(rimL, 0., 1.) * .7);",
      "gl_FragColor = vec4(col, 1.);",
      "}",
    ].join("\n");
    const sh = (ty, src) => {
      const x = gl.createShader(ty);
      gl.shaderSource(x, src);
      gl.compileShader(x);
      return x;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const mkTex = (unit) => {
      const tx = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
      return tx;
    };
    const tPhoto = mkTex(0),
      tMask = mkTex(1),
      tDraw = mkTex(2);
    const U = (k) => gl.getUniformLocation(prog, k);
    gl.uniform1i(U("uPhoto"), 0);
    gl.uniform1i(U("uMask"), 1);
    gl.uniform1i(U("uDraw"), 2);
    const upload = (unit, tx, src) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    }; // ---------- state ----------
    let W = 0,
      H = 0,
      dpr = 1,
      raf = 0,
      alive = true,
      visible = true,
      ready = false;
    let photo = null,
      custom = null;
    let segs = [],
      iw = 1,
      ih = 1,
      t0 = performance.now(),
      last = t0,
      drawT = 0,
      busyUntil = 0;
    const draw = document.createElement("canvas"),
      dctx = draw.getContext("2d");
    const mask = document.createElement("canvas"),
      mctx = mask.getContext("2d");
    const ptr = { x: 0, y: 0, px: NaN, py: NaN, in: false, down: false, lastMove: -1e9 }; // ---------- the drawing ----------
    const renderDrawing = (prog01) => {
      const c = dctx,
        w = W,
        h = H,
        u = dpr;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = css(P);
      c.fillRect(0, 0, w, h);
      const vg = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.2, w / 2, h / 2, Math.hypot(w, h) * 0.6);
      vg.addColorStop(0, "rgba(255,255,255,0.05)");
      vg.addColorStop(1, "rgba(0,0,0,0.22)");
      c.fillStyle = vg;
      c.fillRect(0, 0, w, h);
      const fadeIn = Math.min(1, prog01 * 4);
      if (grid > 0) {
        const gs = grid * u;
        c.lineWidth = 1;
        for (const [step, a] of [
          [gs, 0.07],
          [gs * 5, 0.14],
        ]) {
          c.strokeStyle = css(I, a * fadeIn);
          c.beginPath();
          for (let x = (w / 2) % step; x < w; x += step) {
            const X = Math.round(x) + 0.5;
            c.moveTo(X, 0);
            c.lineTo(X, h);
          }
          for (let y = (h / 2) % step; y < h; y += step) {
            const Y = Math.round(y) + 0.5;
            c.moveTo(0, Y);
            c.lineTo(w, Y);
          }
          c.stroke();
        }
      }
      if (drawing === "custom" && custom) {
        const k = Math.max(w / custom.naturalWidth, h / custom.naturalHeight);
        c.globalAlpha = Math.min(1, prog01 * 1.5);
        c.drawImage(
          custom,
          (w - custom.naturalWidth * k) / 2,
          (h - custom.naturalHeight * k) / 2,
          custom.naturalWidth * k,
          custom.naturalHeight * k,
        );
        c.globalAlpha = 1;
      } else if (segs.length) {
        const k = Math.max(w / iw, h / ih),
          ox = (w - iw * k) / 2,
          oy = (h - ih * k) / 2;
        const big = Math.min(w, h) * 0.2,
          small = Math.min(w, h) * 0.05,
          n = segs.length;
        const ext = overshoot * u;
        c.lineCap = "butt";
        for (let i = 0; i < n; i++) {
          const s = segs[i]; // plotter-style draw-in: long lines first, each one drawn from end to end
          const start = (i / n) * 0.55,
            local = Math.max(0, Math.min(1, (prog01 - start) / 0.45));
          if (local <= 0) continue;
          const x1 = s.x1 * k + ox,
            y1 = s.y1 * k + oy,
            x2 = s.x2 * k + ox,
            y2 = s.y2 * k + oy;
          const L = s.len * k,
            dx = (x2 - x1) / L,
            dy = (y2 - y1) / L;
          const wt = L > big ? 1.45 : L < small ? 0.75 : 1;
          const a = L < small ? 0.7 : 0.95;
          const ex = x1 + (x2 - x1) * local,
            ey = y1 + (y2 - y1) * local;
          if (ext > 0 && local >= 1) {
            // construction overshoot: lines run a little past their corners, like hand drafting
            c.strokeStyle = css(I, 0.38);
            c.lineWidth = Math.max(0.5, lineWidth * 0.6 * u);
            c.beginPath();
            c.moveTo(x1 - dx * ext, y1 - dy * ext);
            c.lineTo(x1, y1);
            c.moveTo(x2, y2);
            c.lineTo(x2 + dx * ext, y2 + dy * ext);
            c.stroke();
          }
          c.strokeStyle = css(I, a);
          c.lineWidth = Math.max(0.5, lineWidth * wt * u);
          c.beginPath();
          c.moveTo(x1, y1);
          c.lineTo(ex, ey);
          c.stroke();
        }
      }
      if (sheet) {
        c.globalAlpha = fadeIn;
        const m = 18 * u;
        c.strokeStyle = css(I, 0.85);
        c.lineWidth = 1.5 * u;
        c.strokeRect(m, m, w - 2 * m, h - 2 * m);
        c.strokeStyle = css(I, 0.45);
        c.lineWidth = 0.75 * u;
        c.strokeRect(m + 5 * u, m + 5 * u, w - 2 * m - 10 * u, h - 2 * m - 10 * u); // centre marks on each edge
        c.strokeStyle = css(I, 0.85);
        c.lineWidth = 1 * u;
        c.beginPath();
        c.moveTo(w / 2, m);
        c.lineTo(w / 2, m + 12 * u);
        c.moveTo(w / 2, h - m);
        c.lineTo(w / 2, h - m - 12 * u);
        c.moveTo(m, h / 2);
        c.lineTo(m + 12 * u, h / 2);
        c.moveTo(w - m, h / 2);
        c.lineTo(w - m - 12 * u, h / 2);
        c.stroke();
        if (title || subtitle) {
          const bw = Math.min(300 * u, w * 0.42),
            bh = 64 * u,
            bx = w - m - 5 * u - bw,
            by = h - m - 5 * u - bh;
          c.fillStyle = css(P, 0.92);
          c.fillRect(bx, by, bw, bh);
          c.strokeStyle = css(I, 0.85);
          c.lineWidth = 1 * u;
          c.strokeRect(bx + 0.5, by + 0.5, bw, bh);
          c.beginPath();
          c.moveTo(bx, by + bh * 0.58);
          c.lineTo(bx + bw, by + bh * 0.58);
          c.moveTo(bx + bw * 0.72, by + bh * 0.58);
          c.lineTo(bx + bw * 0.72, by + bh);
          c.stroke();
          c.fillStyle = css(I, 0.95);
          c.textBaseline = "middle";
          c.font = "600 " + 11 * u + 'px "Geist Mono", ui-monospace, Menlo, monospace';
          c.fillText(String(title || "").toUpperCase(), bx + 12 * u, by + bh * 0.3, bw - 24 * u);
          c.font = 9.5 * u + 'px "Geist Mono", ui-monospace, Menlo, monospace';
          c.fillStyle = css(I, 0.75);
          c.fillText(String(subtitle || "").toUpperCase(), bx + 12 * u, by + bh * 0.79, bw * 0.72 - 20 * u);
          c.fillText("REV A", bx + bw * 0.72 + 10 * u, by + bh * 0.79, bw * 0.28 - 16 * u);
        }
        c.globalAlpha = 1;
      }
      upload(2, tDraw, draw);
    }; // ---------- the reveal mask ----------
    const stamp = (x, y, strength) => {
      const r = brush * (mask.width / Math.max(1, W / dpr));
      const g = mctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(255,255,255," + 0.55 * strength + ")");
      g.addColorStop(0.5, "rgba(255,255,255," + 0.3 * strength + ")");
      g.addColorStop(1, "rgba(255,255,255,0)");
      mctx.fillStyle = g;
      mctx.beginPath();
      mctx.arc(x, y, r, 0, Math.PI * 2);
      mctx.fill();
    };
    const paintTo = (x, y) => {
      // x, y in mask pixels; fill the gap since the last frame so fast moves stay continuous
      const sc = mask.width / Math.max(1, W / dpr),
        r = brush * sc;
      if (isNaN(ptr.px)) {
        stamp(x, y, 0.6);
        ptr.px = x;
        ptr.py = y;
        return;
      }
      const steps = Math.max(1, Math.ceil(Math.hypot(x - ptr.px, y - ptr.py) / (r * 0.25)));
      for (let i = 1; i <= steps; i++) stamp(ptr.px + ((x - ptr.px) * i) / steps, ptr.py + ((y - ptr.py) * i) / steps, 0.6);
      ptr.px = x;
      ptr.py = y;
    };
    const setUniforms = (t) => {
      gl.uniform2f(U("uRes"), W, H);
      gl.uniform2f(U("uImg"), photo?.naturalWidth || 1, photo?.naturalHeight || 1);
      gl.uniform3f(U("uInk"), I[0], I[1], I[2]);
      gl.uniform1f(U("uTime"), t);
      gl.uniform1f(U("uSoft"), softness);
      gl.uniform1f(U("uCloud"), cloud);
      gl.uniform1f(U("uRim"), rim ? 1 : 0);
      gl.uniform1f(U("uShade"), shade);
      gl.uniform1f(U("uMode"), mode === "drawing" ? 1 : 0);
      gl.uniform1f(U("uReady"), ready ? 1 : 0);
      gl.uniform1f(U("uDpr"), dpr);
    };
    const present = (t) => {
      upload(1, tMask, mask);
      setUniforms(t);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, Math.round(root.clientWidth * dpr));
      H = Math.max(1, Math.round(root.clientHeight * dpr));
      cvs.width = W;
      cvs.height = H;
      gl.viewport(0, 0, W, H);
      draw.width = W;
      draw.height = H;
      mask.width = Math.max(64, Math.round(root.clientWidth / 4));
      mask.height = Math.max(64, Math.round(root.clientHeight / 4));
      mctx.fillStyle = "#000";
      mctx.fillRect(0, 0, mask.width, mask.height);
      ptr.px = ptr.py = NaN;
    };
    const loop = (now) => {
      raf = 0;
      if (!alive) return;
      const dt = Math.min(0.05, (now - last) / 1e3);
      last = now;
      const t = (now - t0) / 1e3;
      if (drawT < 1) {
        drawT = Math.min(1, drawT + dt / Math.max(0.1, drawIn));
        renderDrawing(easeOut(drawT));
        busyUntil = now + 500;
      }
      if (heal > 0) {
        mctx.fillStyle = "rgba(0,0,0," + Math.min(0.5, heal * 0.72 * dt) + ")";
        mctx.fillRect(0, 0, mask.width, mask.height);
      }
      const sc = mask.width / Math.max(1, W / dpr);
      const userActive = ptr.in && (trigger === "hover" || (trigger === "press" && ptr.down));
      if (userActive) {
        paintTo(ptr.x * sc, ptr.y * sc);
        busyUntil = now + 6e3;
      } else if (sweep && !reduced && ready && now - ptr.lastMove > 2500) {
        const cw = W / dpr,
          ch = H / dpr;
        paintTo(cw * (0.5 + Math.sin(t * 0.55) * 0.3) * sc, ch * (0.52 + Math.sin(t * 1.1) * 0.16) * sc);
        busyUntil = now + 6e3;
      } else if (!userActive) {
        ptr.px = ptr.py = NaN;
      }
      present(t);
      if (visible && (now < busyUntil || sweep)) raf = requestAnimationFrame(loop);
    };
    const kick = () => {
      if (!raf && alive && visible && !onCanvas) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };
    const easeOut = (x) => 1 - Math.pow(1 - x, 3);
    const load = (src) =>
      new Promise((res) => {
        if (!src) return res(null);
        const im = new Image();
        im.crossOrigin = "anonymous";
        im.decoding = "async";
        im.onload = () => res(im);
        im.onerror = () => res(null);
        im.src = src;
      });
    const start = async () => {
      const [ph, cu] = await Promise.all([load(photoSrc), drawing === "custom" ? load(drawSrc) : Promise.resolve(null)]);
      if (!alive) return;
      resize();
      photo = ph;
      custom = cu;
      if (photo) {
        upload(0, tPhoto, photo);
        if (drawing !== "custom") {
          const key = [photoSrc, sensitivity, detail, straighten].join("|");
          let hit = segCache.get(key);
          if (!hit) {
            try {
              hit = detectSegments(photo, sensitivity, detail, straighten);
              segCache.set(key, hit);
            } catch (e) {
              hit = { segs: [], iw: photo.naturalWidth, ih: photo.naturalHeight };
            }
          }
          segs = hit.segs;
          iw = hit.iw;
          ih = hit.ih;
        }
        ready = true;
      }
      if (!alive) return;
      const animate = drawIn > 0 && !reduced && !onCanvas;
      drawT = animate ? 0 : 1;
      renderDrawing(drawT >= 1 ? 1 : 0);
      if (onCanvas) {
        // static editor preview: one sample reveal so both states are visible while designing
        if (editorPreview && ready) {
          const sc = mask.width / Math.max(1, W / dpr),
            cw = W / dpr,
            ch = H / dpr;
          for (let i = 0; i < 26; i++) {
            const a = i / 25;
            paintTo(cw * (0.42 + a * 0.26) * sc, ch * (0.38 + Math.sin(a * 3.2) * 0.12) * sc);
          }
        }
        present(0);
        return;
      }
      present(0);
      busyUntil = performance.now() + 1e3;
      kick();
    };
    start();
    let lw = 0,
      lh = 0;
    const ro = new ResizeObserver(() => {
      const w = root.clientWidth,
        h = root.clientHeight;
      if (w === lw && h === lh) return;
      lw = w;
      lh = h;
      if (!photo && !custom) return;
      resize();
      renderDrawing(drawT >= 1 ? 1 : easeOut(drawT));
      present((performance.now() - t0) / 1e3);
      kick();
    });
    ro.observe(root);
    if (onCanvas)
      return () => {
        alive = false;
        ro.disconnect();
      };
    const io = new IntersectionObserver(
      (en) => {
        visible = en[0].isIntersecting;
        if (visible) kick();
      },
      { rootMargin: "100px" },
    );
    io.observe(root);
    const onMove = (e) => {
      const r = cvs.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) {
        ptr.in = false;
        return;
      }
      const k = r.width ? W / dpr / r.width : 1;
      ptr.x = (e.clientX - r.left) * k;
      ptr.y = (e.clientY - r.top) * k;
      ptr.in = true;
      ptr.lastMove = performance.now();
      kick();
    };
    const onDown = (e) => {
      ptr.down = true;
      onMove(e);
    };
    const onUp = (e) => {
      ptr.down = false;
      if (e.pointerType !== "mouse") ptr.in = false;
    };
    const onLeave = () => {
      ptr.in = false;
      ptr.down = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [
    photoSrc,
    drawSrc,
    drawing,
    paper,
    ink,
    lineWidth,
    detail,
    sensitivity,
    straighten,
    overshoot,
    grid,
    sheet,
    title,
    subtitle,
    shade,
    mode,
    trigger,
    brush,
    softness,
    cloud,
    heal,
    rim,
    sweep,
    drawIn,
    editorPreview,
  ]);
  return /*#__PURE__*/ _jsx("div", {
    ref: rootRef,
    role: "img",
    "aria-label": (typeof image === "object" && image?.alt) || "Architectural blueprint that reveals a photo of the finished building",
    style: { ...style, position: "relative", overflow: "hidden", background: paper, minWidth: 40, minHeight: 40 },
    children: /*#__PURE__*/ _jsx("canvas", {
      ref: cvsRef,
      style: { position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", touchAction: "pan-y" },
    }),
  });
}
BlueprintReveal.defaultProps = {
  drawing: "auto",
  paper: "#1C3FA0",
  ink: "#EEF3FF",
  lineWidth: 1,
  detail: 26,
  sensitivity: 1,
  straighten: 2.5,
  overshoot: 6,
  grid: 24,
  sheet: true,
  title: "Norrvik House",
  subtitle: "South elevation \xb7 1:50",
  shade: 0,
  mode: "photo",
  trigger: "hover",
  brush: 140,
  softness: 0.4,
  cloud: 1,
  heal: 1,
  rim: true,
  sweep: true,
  drawIn: 2.2,
  editorPreview: true,
  width: 1200,
  height: 760,
};
addPropertyControls(BlueprintReveal, {
  image: { type: ControlType.ResponsiveImage, title: "Photo", description: "The finished building. The blueprint is traced from it." },
  drawing: {
    type: ControlType.Enum,
    title: "Drawing",
    options: ["auto", "custom"],
    optionTitles: ["Trace photo", "Custom"],
    displaySegmentedControl: true,
    defaultValue: "auto",
  },
  customDrawing: {
    type: ControlType.ResponsiveImage,
    title: "Line art",
    description: "Your own blueprint, same framing as the photo.",
    hidden: (p) => p.drawing !== "custom",
  },
  paper: { type: ControlType.Color, title: "Paper", defaultValue: "#1C3FA0" },
  ink: { type: ControlType.Color, title: "Ink", defaultValue: "#EEF3FF" },
  lineWidth: {
    type: ControlType.Number,
    title: "Line",
    min: 0.5,
    max: 3,
    step: 0.05,
    unit: "px",
    defaultValue: 1,
    hidden: (p) => p.drawing === "custom",
  },
  detail: {
    type: ControlType.Number,
    title: "Min length",
    min: 8,
    max: 140,
    step: 1,
    unit: "px",
    defaultValue: 26,
    description: "Shorter lines are dropped. Raise for a cleaner drawing.",
    hidden: (p) => p.drawing === "custom",
  },
  sensitivity: {
    type: ControlType.Number,
    title: "Sensitivity",
    min: 0.3,
    max: 3,
    step: 0.05,
    defaultValue: 1,
    hidden: (p) => p.drawing === "custom",
  },
  straighten: {
    type: ControlType.Number,
    title: "Straighten",
    min: 0,
    max: 8,
    step: 0.5,
    unit: "\xb0",
    defaultValue: 2.5,
    description: "Snaps near-vertical and near-horizontal lines.",
    hidden: (p) => p.drawing === "custom",
  },
  overshoot: {
    type: ControlType.Number,
    title: "Overshoot",
    min: 0,
    max: 24,
    step: 1,
    unit: "px",
    defaultValue: 6,
    description: "Drafting lines run past corners.",
    hidden: (p) => p.drawing === "custom",
  },
  grid: {
    type: ControlType.Number,
    title: "Grid",
    min: 0,
    max: 80,
    step: 2,
    unit: "px",
    defaultValue: 24,
    description: "0 hides the grid.",
  },
  sheet: { type: ControlType.Boolean, title: "Sheet frame", defaultValue: true, enabledTitle: "Show", disabledTitle: "Hide" },
  title: { type: ControlType.String, title: "Sheet title", defaultValue: "Norrvik House", hidden: (p) => !p.sheet },
  subtitle: { type: ControlType.String, title: "Sheet note", defaultValue: "South elevation \xb7 1:50", hidden: (p) => !p.sheet },
  shade: {
    type: ControlType.Number,
    title: "Hatching",
    min: 0,
    max: 1,
    step: 0.05,
    defaultValue: 0,
    description: "Diagonal hatch in dark areas.",
  },
  mode: {
    type: ControlType.Enum,
    title: "Reveals",
    options: ["photo", "drawing"],
    optionTitles: ["Photo", "Drawing"],
    displaySegmentedControl: true,
    defaultValue: "photo",
    description: "Drawing flips it: photo on top, cursor reveals the blueprint.",
  },
  trigger: {
    type: ControlType.Enum,
    title: "Cursor",
    options: ["hover", "press", "off"],
    optionTitles: ["Hover", "Drag", "Off"],
    displaySegmentedControl: true,
    defaultValue: "hover",
  },
  brush: { type: ControlType.Number, title: "Brush", min: 40, max: 400, step: 5, unit: "px", defaultValue: 140 },
  softness: { type: ControlType.Number, title: "Softness", min: 0, max: 1, step: 0.05, defaultValue: 0.4 },
  cloud: { type: ControlType.Number, title: "Cloudy edge", min: 0, max: 1.5, step: 0.05, defaultValue: 1 },
  heal: {
    type: ControlType.Number,
    title: "Redraw",
    min: 0,
    max: 4,
    step: 0.1,
    defaultValue: 1,
    description: "How fast the blueprint comes back. 0 keeps the reveal.",
  },
  rim: { type: ControlType.Boolean, title: "Ink rim", defaultValue: true, enabledTitle: "On", disabledTitle: "Off" },
  sweep: {
    type: ControlType.Boolean,
    title: "Idle sweep",
    defaultValue: true,
    enabledTitle: "On",
    disabledTitle: "Off",
    description: "A ghost cursor reveals the photo until someone moves.",
  },
  drawIn: {
    type: ControlType.Number,
    title: "Draw in",
    min: 0,
    max: 6,
    step: 0.1,
    unit: "s",
    defaultValue: 2.2,
    description: "Lines plot themselves on load. 0 skips it.",
  },
  editorPreview: {
    type: ControlType.Boolean,
    title: "Canvas preview",
    defaultValue: true,
    enabledTitle: "Reveal",
    disabledTitle: "Drawing",
    description: "Shows a sample reveal in the Framer canvas only.",
  },
});
export const __FramerMetadata__ = {
  exports: {
    default: { type: "reactComponent", name: "BlueprintReveal", slots: [], annotations: { framerContractVersion: "1" } },
    __FramerMetadata__: { type: "variable" },
  },
};
