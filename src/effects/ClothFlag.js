import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useRef } from "react";
import { addPropertyControls, ControlType, RenderTarget } from "./framer.js";
/**
 * Cloth Flag: a printed flag ripples on a pole in gusty wind, simulated as real cloth.
 * Poke it with the cursor. Uses your image, or draws a poster from the title fields.
 * WebGL, no dependencies.
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 */ export default function ClothFlag(props) {
  const {
    image,
    title,
    subtitle,
    footer,
    posterColor,
    sunTop,
    sunBottom,
    inkColor,
    flagAspect,
    flagSize,
    offsetX,
    wind,
    gust,
    turbulence,
    gravity,
    stiffness,
    detail,
    interaction,
    shading,
    sheen,
    showPole,
    poleColor,
    background,
    transparent,
    style,
  } = props;
  const rootRef = useRef(null);
  const live = useRef(props);
  live.current = props;
  const imageSrc = typeof image === "string" ? image : image?.src || "";
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return; // a fresh canvas per run: a canvas whose WebGL context was released cannot be reused
    const cvs = document.createElement("canvas");
    cvs.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    root.appendChild(cvs);
    let { offsetX, wind, gust, turbulence, gravity, stiffness, interaction, shading, sheen, showPole, poleColor, background, transparent } =
      live.current;
    const sync = () => {
      ({ offsetX, wind, gust, turbulence, gravity, stiffness, interaction, shading, sheen, showPole, poleColor, background, transparent } =
        live.current);
    };
    const gl = cvs.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) return;
    const onCanvas = RenderTarget.current() === RenderTarget.canvas;
    const reduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rgb = (c, fb) => {
      const h = /^#?([0-9a-f]{6})/i.exec((c || "").trim());
      if (h) {
        const n = parseInt(h[1], 16);
        return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
      }
      const r = /rgba?\(([^)]+)\)/i.exec(c || "");
      if (r) {
        const p = r[1].split(",").map((v) => parseFloat(v));
        return [p[0] / 255, p[1] / 255, p[2] / 255];
      }
      return fb;
    }; // ---------- poster texture ----------
    const TW = 1024,
      TH = Math.round(1024 / flagAspect);
    const tc = document.createElement("canvas");
    tc.width = TW;
    tc.height = TH;
    const g = tc.getContext("2d");
    const drawPoster = () => {
      g.fillStyle = posterColor;
      g.fillRect(0, 0, TW, TH);
      const cx = TW * 0.79,
        cy = TH * 0.5,
        R = TH * 0.26;
      g.save();
      g.beginPath();
      g.arc(cx, cy, R, 0, Math.PI * 2);
      g.clip();
      const sg = g.createLinearGradient(0, cy - R, 0, cy + R);
      sg.addColorStop(0, sunTop);
      sg.addColorStop(1, sunBottom);
      g.fillStyle = sg;
      g.fillRect(cx - R, cy - R, R * 2, R * 2);
      g.fillStyle = posterColor;
      for (let k = 0; k < 7; k++) {
        const y = cy + R * 0.05 + k * R * 0.14,
          h = R * (0.02 + k * 0.012);
        g.fillRect(cx - R, y, R * 2, h);
      }
      g.restore();
      g.fillStyle = inkColor;
      g.textBaseline = "alphabetic";
      g.font = "600 " + Math.round(TH * 0.05) + "px Inter, Helvetica, Arial, sans-serif";
      g.fillText(footer.toUpperCase(), TW * 0.07, TH * 0.16);
      g.font = "800 " + Math.round(TH * 0.2) + "px Inter, Helvetica, Arial, sans-serif";
      let fs = TH * 0.2;
      while (g.measureText(title.toUpperCase()).width > TW * 0.68 && fs > 10) {
        fs *= 0.95;
        g.font = "800 " + Math.round(fs) + "px Inter, Helvetica, Arial, sans-serif";
      }
      g.fillText(title.toUpperCase(), TW * 0.07, TH * 0.56);
      g.font = "italic 700 " + Math.round(TH * 0.09) + "px Inter, Helvetica, Arial, sans-serif";
      g.fillStyle = sunTop;
      g.fillText(subtitle, TW * 0.07, TH * 0.7);
      g.strokeStyle = inkColor;
      g.globalAlpha = 0.4;
      g.lineWidth = 3;
      g.strokeRect(TW * 0.03, TH * 0.05, TW * 0.94, TH * 0.9);
      g.globalAlpha = 1;
    };
    const tex = gl.createTexture();
    const upload = () => {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };
    let alive = true;
    if (imageSrc) {
      const im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = () => {
        if (!alive) return;
        const s = Math.max(TW / im.width, TH / im.height);
        g.drawImage(im, (TW - im.width * s) / 2, (TH - im.height * s) / 2, im.width * s, im.height * s);
        upload();
      };
      im.src = imageSrc;
      g.fillStyle = posterColor;
      g.fillRect(0, 0, TW, TH);
    } else {
      drawPoster();
      const fonts = document.fonts;
      if (fonts)
        fonts.ready.then(() => {
          if (alive && !imageSrc) {
            drawPoster();
            upload();
          }
        });
    }
    upload(); // ---------- cloth ----------
    const FW = flagSize,
      FH = flagSize / flagAspect;
    const cols = Math.max(8, Math.round(detail)),
      rows = Math.max(4, Math.round(detail / flagAspect));
    const NP = (cols + 1) * (rows + 1);
    const P = new Float32Array(NP * 3),
      O = new Float32Array(NP * 3),
      pinned = new Uint8Array(NP);
    const idx = (i, j) => j * (cols + 1) + i;
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const k = idx(i, j) * 3;
        P[k] = (i / cols) * FW;
        P[k + 1] = (-j / rows) * FH;
        P[k + 2] = 0;
        O[k] = P[k];
        O[k + 1] = P[k + 1];
        O[k + 2] = 0;
        if (i === 0) pinned[idx(i, j)] = 1;
      }
    const cons = [];
    const add = (a, b) => {
      const dx = P[a * 3] - P[b * 3],
        dy = P[a * 3 + 1] - P[b * 3 + 1];
      cons.push(a, b, Math.hypot(dx, dy));
    };
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        if (i < cols) add(idx(i, j), idx(i + 1, j));
        if (j < rows) add(idx(i, j), idx(i, j + 1));
        if (i < cols && j < rows) {
          add(idx(i, j), idx(i + 1, j + 1));
          add(idx(i + 1, j), idx(i, j + 1));
        }
        if (i < cols - 1) add(idx(i, j), idx(i + 2, j));
        if (j < rows - 1) add(idx(i, j), idx(i, j + 2));
      }
    const C = new Float32Array(cons);
    const tris = [];
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const a = idx(i, j),
          b = idx(i + 1, j),
          c = idx(i, j + 1),
          d = idx(i + 1, j + 1);
        tris.push(a, c, b, b, c, d);
      }
    const T = new Uint16Array(tris);
    const N = new Float32Array(NP * 3);
    const UV = new Float32Array(NP * 2);
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const k = idx(i, j) * 2;
        UV[k] = i / cols;
        UV[k + 1] = j / rows;
      } // ---------- GL programs ----------
    const sh = (t, s) => {
      const x = gl.createShader(t);
      gl.shaderSource(x, s);
      gl.compileShader(x);
      return x;
    };
    const prog = (vs, fs) => {
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      return p;
    };
    const clothP = prog(
      "attribute vec3 aP; attribute vec3 aN; attribute vec2 aUV; uniform mat4 uM; varying vec3 vN; varying vec2 vUV; varying vec3 vP;" +
        "void main(){ vN = aN; vUV = aUV; vP = aP; gl_Position = uM * vec4(aP, 1.0); }",
      "precision mediump float; uniform sampler2D uT; uniform float uShade; uniform float uSheen; uniform vec3 uEye; varying vec3 vN; varying vec2 vUV; varying vec3 vP;" +
        "void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; vec3 L = normalize(vec3(-0.35, 0.55, 0.75));" +
        " float d = dot(n, L); float lit = mix(1.0, 0.55 + 0.6 * clamp(d, 0.0, 1.0), uShade);" +
        " vec3 V = normalize(uEye - vP); float sp = pow(clamp(dot(reflect(-L, n), V), 0.0, 1.0), 18.0) * uSheen;" +
        " vec4 t = texture2D(uT, vUV); gl_FragColor = vec4(t.rgb * lit + sp * 0.35, 1.0); }",
    );
    const poleP = prog(
      "attribute vec3 aP; attribute vec3 aN; uniform mat4 uM; varying vec3 vN; void main(){ vN = aN; gl_Position = uM * vec4(aP, 1.0); }",
      "precision mediump float; uniform vec3 uC; varying vec3 vN; void main(){ vec3 n = normalize(vN); float d = clamp(dot(n, normalize(vec3(-0.5, 0.5, 0.8))), 0.0, 1.0);" +
        " float s = pow(d, 24.0); gl_FragColor = vec4(uC * (0.35 + 0.75 * d) + s * 0.6, 1.0); }",
    );
    const bP = gl.createBuffer(),
      bN = gl.createBuffer(),
      bUV = gl.createBuffer(),
      bI = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bUV);
    gl.bufferData(gl.ARRAY_BUFFER, UV, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bI);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, T, gl.STATIC_DRAW); // pole: cylinder along y at x = -r, plus a ball on top
    const poleR = FH * 0.022,
      poleTop = FH * 0.08,
      poleBot = -FH * 3;
    const pv = [],
      pn = [],
      pi = [];
    const SEG = 16;
    for (let s = 0; s <= SEG; s++) {
      const a = (s / SEG) * Math.PI * 2,
        x = Math.cos(a),
        z = Math.sin(a);
      pv.push(-poleR + x * poleR, poleTop, z * poleR, -poleR + x * poleR, poleBot, z * poleR);
      pn.push(x, 0, z, x, 0, z);
    }
    for (let s = 0; s < SEG; s++) {
      const a = s * 2;
      pi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const base = pv.length / 3,
      BR = poleR * 2.2;
    for (let la = 0; la <= 10; la++)
      for (let lo = 0; lo <= SEG; lo++) {
        const th = (la / 10) * Math.PI,
          ph = (lo / SEG) * Math.PI * 2;
        const x = Math.sin(th) * Math.cos(ph),
          y = Math.cos(th),
          z = Math.sin(th) * Math.sin(ph);
        pv.push(-poleR + x * BR, poleTop + BR * 0.8 + y * BR, z * BR);
        pn.push(x, y, z);
      }
    for (let la = 0; la < 10; la++)
      for (let lo = 0; lo < SEG; lo++) {
        const a = base + la * (SEG + 1) + lo,
          b = a + SEG + 1;
        pi.push(a, b, a + 1, b, b + 1, a + 1);
      }
    const pbP = gl.createBuffer(),
      pbN = gl.createBuffer(),
      pbI = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, pbP);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pv), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, pbN);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pn), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, pbI);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(pi), gl.STATIC_DRAW); // ---------- camera ----------
    const fov = (32 * Math.PI) / 180;
    let M = new Float32Array(16),
      eye = [0, 0, 0],
      W = 0,
      H = 0;
    const mul = (a, b) => {
      const o = new Float32Array(16);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          let s = 0;
          for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k];
          o[i * 4 + j] = s;
        }
      return o;
    };
    const layout = () => {
      const r = root.getBoundingClientRect(),
        dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cvs.width = Math.max(1, Math.round(r.width * dpr));
      H = cvs.height = Math.max(1, Math.round(r.height * dpr));
      gl.viewport(0, 0, W, H);
      const asp = r.width / Math.max(1, r.height); // fit the flag (with margin) in view
      const needH = FH * 1.9,
        needW = FW * 1.5;
      const dist = Math.max(needH / 2 / Math.tan(fov / 2), needW / 2 / Math.tan(fov / 2) / asp);
      const cx = FW * 0.5 - offsetX * (Math.tan(fov / 2) * dist * asp),
        cy = -FH * 0.5;
      eye = [cx - FW * 0.12, cy + FH * 0.04, dist];
      const f = 1 / Math.tan(fov / 2),
        n = 0.1,
        fa = 100;
      const proj = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, (2 * fa * n) / (n - fa), 0]); // lookAt
      const zx = eye[0] - cx,
        zy = eye[1] - cy,
        zz = eye[2];
      const zl = Math.hypot(zx, zy, zz);
      const Z = [zx / zl, zy / zl, zz / zl];
      const X = [Z[2], 0, -Z[0]];
      const xl = Math.hypot(X[0], X[1], X[2]);
      X[0] /= xl;
      X[2] /= xl;
      const Y = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]];
      const view = new Float32Array([
        X[0],
        Y[0],
        Z[0],
        0,
        X[1],
        Y[1],
        Z[1],
        0,
        X[2],
        Y[2],
        Z[2],
        0,
        -(X[0] * eye[0] + X[1] * eye[1] + X[2] * eye[2]),
        -(Y[0] * eye[0] + Y[1] * eye[1] + Y[2] * eye[2]),
        -(Z[0] * eye[0] + Z[1] * eye[1] + Z[2] * eye[2]),
        1,
      ]);
      M = mul(proj, view);
    }; // ---------- sim ----------
    const mouse = { x: -9, y: -9, vx: 0, vy: 0, on: false };
    let t = 0;
    const noise = (x, y, z) => Math.sin(x * 1.7 + z * 1.3) * Math.cos(y * 2.3 - z * 0.7) + 0.5 * Math.sin(x * 3.1 - y * 1.9 + z * 2.1);
    const normals = () => {
      N.fill(0);
      for (let k = 0; k < T.length; k += 3) {
        const a = T[k] * 3,
          b = T[k + 1] * 3,
          c = T[k + 2] * 3;
        const ux = P[b] - P[a],
          uy = P[b + 1] - P[a + 1],
          uz = P[b + 2] - P[a + 2];
        const vx = P[c] - P[a],
          vy = P[c + 1] - P[a + 1],
          vz = P[c + 2] - P[a + 2];
        const nx = uy * vz - uz * vy,
          ny = uz * vx - ux * vz,
          nz = ux * vy - uy * vx;
        for (const q of [a, b, c]) {
          N[q] += nx;
          N[q + 1] += ny;
          N[q + 2] += nz;
        }
      }
      for (let k = 0; k < N.length; k += 3) {
        const l = Math.hypot(N[k], N[k + 1], N[k + 2]) || 1;
        N[k] /= -l;
        N[k + 1] /= -l;
        N[k + 2] /= -l;
      }
    };
    const step = (dt) => {
      t += dt;
      const gustK = 1 + gust * (0.5 * Math.sin(t * 0.9) + 0.35 * Math.sin(t * 2.3 + 1.2));
      const wx = wind * gustK,
        wz = wind * 0.12 * Math.sin(t * 1.1);
      normals();
      const dt2 = dt * dt;
      const k = 0.99;
      for (let p = 0; p < NP; p++) {
        if (pinned[p]) continue;
        const q = p * 3;
        const x = P[q],
          y = P[q + 1],
          z = P[q + 2];
        const nx = N[q],
          ny = N[q + 1],
          nz = N[q + 2];
        const tb = turbulence * noise(x * 2 - t * 2.4, y * 2, t * 0.8);
        const wwx = wx * (1 + tb * 0.4),
          wwz = wz + tb * wind * 0.35;
        const dot = nx * wwx + nz * wwz;
        let ax = nx * dot * 3,
          ay = ny * dot * 3 - gravity * 9.8 * 0.25,
          az = nz * dot * 3;
        ax += wwx * 1.8;
        az += wwz * 0.4;
        if (mouse.on && interaction > 0) {
          const sx = M[0] * x + M[4] * y + M[8] * z + M[12],
            sy = M[1] * x + M[5] * y + M[9] * z + M[13],
            sw = M[3] * x + M[7] * y + M[11] * z + M[15];
          const dx = sx / sw - mouse.x,
            dy = sy / sw - mouse.y,
            d2 = dx * dx + dy * dy * (H / W) * (H / W);
          if (d2 < 0.02) {
            const f = (1 - d2 / 0.02) * interaction;
            az -= f * 40;
            ax += mouse.vx * f * 30;
            ay += mouse.vy * f * 30;
          }
        }
        P[q] = x + (x - O[q]) * k + ax * dt2;
        P[q + 1] = y + (y - O[q + 1]) * k + ay * dt2;
        P[q + 2] = z + (z - O[q + 2]) * k + az * dt2;
        O[q] = x;
        O[q + 1] = y;
        O[q + 2] = z;
      }
      const it = Math.max(1, Math.round(stiffness));
      for (let r = 0; r < it; r++) {
        for (let c = 0; c < C.length; c += 3) {
          const a = C[c] * 3,
            b = C[c + 1] * 3,
            rest = C[c + 2];
          const dx = P[b] - P[a],
            dy = P[b + 1] - P[a + 1],
            dz = P[b + 2] - P[a + 2];
          const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
          const diff = (d - rest) / d;
          const pa = pinned[C[c]],
            pb = pinned[C[c + 1]];
          const wa = pa ? 0 : pb ? 1 : 0.5,
            wb = pb ? 0 : pa ? 1 : 0.5;
          P[a] += dx * diff * wa;
          P[a + 1] += dy * diff * wa;
          P[a + 2] += dz * diff * wa;
          P[b] -= dx * diff * wb;
          P[b + 1] -= dy * diff * wb;
          P[b + 2] -= dz * diff * wb;
        }
      }
    };
    const draw = () => {
      const bg = rgb(background, [0.1, 0.08, 0.2]);
      if (transparent) gl.clearColor(0, 0, 0, 0);
      else gl.clearColor(bg[0], bg[1], bg[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      normals();
      gl.useProgram(clothP);
      const aP = gl.getAttribLocation(clothP, "aP"),
        aN = gl.getAttribLocation(clothP, "aN"),
        aUV = gl.getAttribLocation(clothP, "aUV");
      gl.bindBuffer(gl.ARRAY_BUFFER, bP);
      gl.bufferData(gl.ARRAY_BUFFER, P, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(aP);
      gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, bN);
      gl.bufferData(gl.ARRAY_BUFFER, N, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(aN);
      gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, bUV);
      gl.enableVertexAttribArray(aUV);
      gl.vertexAttribPointer(aUV, 2, gl.FLOAT, false, 0, 0);
      gl.uniformMatrix4fv(gl.getUniformLocation(clothP, "uM"), false, M);
      gl.uniform1f(gl.getUniformLocation(clothP, "uShade"), shading);
      gl.uniform1f(gl.getUniformLocation(clothP, "uSheen"), sheen);
      gl.uniform3f(gl.getUniformLocation(clothP, "uEye"), eye[0], eye[1], eye[2]);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(gl.getUniformLocation(clothP, "uT"), 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bI);
      gl.drawElements(gl.TRIANGLES, T.length, gl.UNSIGNED_SHORT, 0);
      gl.disableVertexAttribArray(aUV);
      if (showPole) {
        gl.useProgram(poleP);
        const qP = gl.getAttribLocation(poleP, "aP"),
          qN = gl.getAttribLocation(poleP, "aN");
        gl.bindBuffer(gl.ARRAY_BUFFER, pbP);
        gl.enableVertexAttribArray(qP);
        gl.vertexAttribPointer(qP, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, pbN);
        gl.enableVertexAttribArray(qN);
        gl.vertexAttribPointer(qN, 3, gl.FLOAT, false, 0, 0);
        gl.uniformMatrix4fv(gl.getUniformLocation(poleP, "uM"), false, M);
        gl.uniform3fv(gl.getUniformLocation(poleP, "uC"), rgb(poleColor, [0.8, 0.65, 0.3]));
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, pbI);
        gl.drawElements(gl.TRIANGLES, pi.length, gl.UNSIGNED_SHORT, 0);
      }
    };
    let raf = 0,
      visible = true,
      last = 0;
    const frame = (now) => {
      const el = Math.min(0.05, (now - (last || now)) / 1e3);
      last = now;
      const ox = offsetX;
      sync();
      if (ox !== offsetX) layout();
      const sub = 3;
      if (!reduced) for (let s = 0; s < sub; s++) step(el / sub || 0.005);
      draw();
      mouse.vx *= 0.85;
      mouse.vy *= 0.85;
      if (visible) raf = requestAnimationFrame(frame);
    };
    const onMove = (e) => {
      const r = root.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 2 - 1,
        y = 1 - ((e.clientY - r.top) / r.height) * 2;
      if (mouse.on) {
        mouse.vx = (x - mouse.x) * 8;
        mouse.vy = (y - mouse.y) * 8;
      }
      mouse.x = x;
      mouse.y = y;
      mouse.on = true;
    };
    const onLeave = () => {
      mouse.on = false;
    };
    const ro = new ResizeObserver(() => {
      layout();
      draw();
    });
    ro.observe(root);
    layout();
    for (let s = 0; s < 240; s++) step(1 / 120); // settle into a natural drape
    draw();
    const io = new IntersectionObserver(([en]) => {
      const v = en.isIntersecting;
      if (v && !visible) {
        visible = true;
        last = 0;
        raf = requestAnimationFrame(frame);
      } else visible = v;
    });
    io.observe(root);
    if (!onCanvas) {
      root.addEventListener("pointermove", onMove);
      root.addEventListener("pointerleave", onLeave);
      raf = requestAnimationFrame(frame);
    }
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      cvs.remove();
    };
  }, [imageSrc, title, subtitle, footer, posterColor, sunTop, sunBottom, inkColor, flagAspect, flagSize, detail]);
  return /*#__PURE__*/ _jsx("div", {
    ref: rootRef,
    style: { position: "relative", overflow: "hidden", background: transparent ? "transparent" : background, ...style },
  });
}
ClothFlag.defaultProps = { width: 1e3, height: 600 };
addPropertyControls(ClothFlag, {
  image: {
    type: ControlType.ResponsiveImage,
    title: "Image",
    description: "Optional. Without one, the poster below is printed on the flag.",
  },
  title: { type: ControlType.String, title: "Title", defaultValue: "Hello", hidden: (p) => !!p.image },
  subtitle: { type: ControlType.String, title: "Subtitle", defaultValue: "Let’s make something", hidden: (p) => !!p.image },
  footer: { type: ControlType.String, title: "Top line", defaultValue: "Open for collaboration", hidden: (p) => !!p.image },
  posterColor: { type: ControlType.Color, title: "Cloth", defaultValue: "#0F1412", hidden: (p) => !!p.image },
  sunTop: { type: ControlType.Color, title: "Sun top", defaultValue: "#C6F432", hidden: (p) => !!p.image },
  sunBottom: { type: ControlType.Color, title: "Sun bottom", defaultValue: "#1FC8B4", hidden: (p) => !!p.image },
  inkColor: { type: ControlType.Color, title: "Ink", defaultValue: "#F4EFE6", hidden: (p) => !!p.image },
  background: { type: ControlType.Color, title: "Ground", defaultValue: "#0A1513", hidden: (p) => p.transparent },
  transparent: { type: ControlType.Boolean, title: "Transparent", defaultValue: false, enabledTitle: "Yes", disabledTitle: "No" },
  flagAspect: { type: ControlType.Number, title: "Flag ratio", min: 0.8, max: 2.4, step: 0.05, defaultValue: 1.5 },
  flagSize: {
    type: ControlType.Number,
    title: "Zoom",
    min: 0.5,
    max: 2,
    step: 0.05,
    defaultValue: 1,
    description: "Advanced: cloth scale. Wind feels stronger on smaller flags.",
  },
  offsetX: {
    type: ControlType.Number,
    title: "Position",
    min: -0.6,
    max: 0.6,
    step: 0.01,
    defaultValue: 0.3,
    description: "Shift the flag left or right in the frame.",
  },
  wind: { type: ControlType.Number, title: "Wind", min: 0, max: 6, step: 0.05, defaultValue: 2.2 },
  gust: { type: ControlType.Number, title: "Gusts", min: 0, max: 1.5, step: 0.05, defaultValue: 0.6 },
  turbulence: { type: ControlType.Number, title: "Ripple", min: 0, max: 2, step: 0.05, defaultValue: 0.8 },
  gravity: { type: ControlType.Number, title: "Weight", min: 0, max: 2, step: 0.05, defaultValue: 0.6 },
  stiffness: { type: ControlType.Number, title: "Stiffness", min: 1, max: 12, step: 1, defaultValue: 5 },
  interaction: { type: ControlType.Number, title: "Cursor push", min: 0, max: 3, step: 0.05, defaultValue: 1 },
  shading: { type: ControlType.Number, title: "Folds", min: 0, max: 1, step: 0.05, defaultValue: 0.85 },
  sheen: { type: ControlType.Number, title: "Sheen", min: 0, max: 1.5, step: 0.05, defaultValue: 0.5 },
  showPole: { type: ControlType.Boolean, title: "Pole", defaultValue: true, enabledTitle: "Show", disabledTitle: "Hide" },
  poleColor: { type: ControlType.Color, title: "Pole color", defaultValue: "#B9C2C0", hidden: (p) => !p.showPole },
  detail: { type: ControlType.Number, title: "Detail", min: 12, max: 60, step: 1, defaultValue: 36 },
});
export const __FramerMetadata__ = {
  exports: {
    default: {
      type: "reactComponent",
      name: "ClothFlag",
      slots: [],
      annotations: { framerContractVersion: "1", framerSupportedLayoutHeight: "any", framerSupportedLayoutWidth: "any" },
    },
    __FramerMetadata__: { type: "variable" },
  },
};
