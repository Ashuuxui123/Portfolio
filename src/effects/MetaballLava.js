import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useRef } from "react";
import { addPropertyControls, ControlType, RenderTarget } from "./framer.js";
/**
 * Metaball Lava: glossy 3D blobs drift, stretch and melt into each other like a lava lamp.
 * One blob follows the cursor and merges with the rest. Raymarched in WebGL, no dependencies.
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 */ export default function MetaballLava(props) {
  const {
    count,
    size,
    spread,
    speed,
    smoothness,
    color,
    highlight,
    shadow,
    background,
    transparent,
    gloss,
    rim,
    follow,
    cursorSize,
    quality,
    style,
  } = props;
  const rootRef = useRef(null);
  const live = useRef(props);
  live.current = props;
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return; // a fresh canvas per run: a canvas whose WebGL context was released cannot be reused
    const cvs = document.createElement("canvas");
    cvs.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    root.appendChild(cvs);
    let { size, spread, speed, smoothness, color, highlight, shadow, background, transparent, gloss, rim, follow, cursorSize } =
      live.current;
    const sync = () => {
      ({ size, spread, speed, smoothness, color, highlight, shadow, background, transparent, gloss, rim, follow, cursorSize } =
        live.current);
    };
    const gl = cvs.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    const onCanvas = RenderTarget.current() === RenderTarget.canvas;
    const reduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const N = Math.max(1, Math.min(14, Math.round(count)));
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
    };
    const vs = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }";
    const fs = [
      "precision highp float;",
      "uniform vec2 uRes; uniform vec4 uB[15]; uniform float uK; uniform vec3 uCol; uniform vec3 uHi; uniform vec3 uSh;",
      "uniform vec3 uBg; uniform float uBgA; uniform float uGloss; uniform float uRim;",
      "float smin(float a, float b, float k){ float h = clamp(0.5 + 0.5*(b-a)/k, 0.0, 1.0); return mix(b, a, h) - k*h*(1.0-h); }",
      "float map(vec3 p){ float d = 1e5;",
      "  for(int i=0;i<" + (N + 1) + ";i++){ vec4 b = uB[i]; if(b.w <= 0.0) continue; d = smin(d, length(p - b.xyz) - b.w, uK); }",
      "  return d; }",
      "vec3 nrm(vec3 p){ vec2 e = vec2(0.002, 0.0);",
      "  return normalize(vec3(map(p+e.xyy)-map(p-e.xyy), map(p+e.yxy)-map(p-e.yxy), map(p+e.yyx)-map(p-e.yyx))); }",
      "void main(){",
      "  vec2 uv = (gl_FragCoord.xy - 0.5*uRes) / uRes.y;",
      "  vec3 ro = vec3(0.0, 0.0, 4.0); vec3 rd = normalize(vec3(uv, -1.6));",
      "  float t = 0.0; float hit = 0.0; float md = 1e5; float px = 1.6 / (uRes.y * 1.6);",
      "  for(int i=0;i<72;i++){ vec3 p = ro + rd*t; float d = map(p); md = min(md, d / t); if(d < 0.002){ hit = 1.0; break; } t += d; if(t > 9.0) break; }",
      "  if(hit < 0.5){ float e = (1.0 - smoothstep(0.0, px, md)) * 0.9; vec3 ec = mix(uSh, uCol, 0.5) + uHi * uRim * 0.6;",
      "    float a = max(uBgA, e); gl_FragColor = vec4(mix(uBg*uBgA, ec, e), a); return; }",
      "  vec3 p = ro + rd*t; vec3 n = nrm(p);",
      "  vec3 L = normalize(vec3(-0.5, 0.8, 0.6)); vec3 L2 = normalize(vec3(0.7, -0.3, 0.4));",
      "  float dif = clamp(dot(n, L), 0.0, 1.0); float dif2 = clamp(dot(n, L2), 0.0, 1.0);",
      "  float fre = pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 2.5);",
      "  vec3 h = normalize(L - rd); float spec = pow(clamp(dot(n, h), 0.0, 1.0), 60.0) * uGloss;",
      "  float spec2 = pow(clamp(dot(reflect(rd, n), vec3(0.0, 1.0, 0.0)), 0.0, 1.0), 6.0) * 0.35 * uGloss;",
      "  vec3 base = mix(uSh, uCol, smoothstep(-0.2, 0.9, dif));",
      "  base = mix(base, uHi, pow(dif, 3.0) * 0.6);",
      "  vec3 c = base + uHi * dif2 * 0.25 + uHi * fre * uRim + vec3(1.0) * (spec + spec2);",
      "  c = pow(c, vec3(0.95));",
      "  gl_FragColor = vec4(c, 1.0);",
      "}",
    ].join("\n");
    const sh = (t, s) => {
      const x = gl.createShader(t);
      gl.shaderSource(x, s);
      gl.compileShader(x);
      return x;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (k) => gl.getUniformLocation(prog, k);
    const uRes = U("uRes"),
      uB = U("uB");
    const setUniforms = () => {
      gl.uniform1f(U("uK"), smoothness);
      gl.uniform3fv(U("uCol"), rgb(color, [1, 0.35, 0.1]));
      gl.uniform3fv(U("uHi"), rgb(highlight, [1, 0.8, 0.4]));
      gl.uniform3fv(U("uSh"), rgb(shadow, [0.45, 0.05, 0.02]));
      gl.uniform3fv(U("uBg"), rgb(background, [0.2, 0.03, 0.02]));
      gl.uniform1f(U("uBgA"), transparent ? 0 : 1);
      gl.uniform1f(U("uGloss"), gloss);
      gl.uniform1f(U("uRim"), rim);
    }; // blob seeds
    let seed = 7;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const seeds = Array.from({ length: N }, () => ({
      ax: 0.6 + rnd() * 1.2,
      ay: 0.5 + rnd() * 0.9,
      fx: 0.15 + rnd() * 0.35,
      fy: 0.12 + rnd() * 0.3,
      ph: rnd() * 6.28,
      pz: rnd() * 6.28,
      r: 0.2 + rnd() * 0.22,
    }));
    const data = new Float32Array(15 * 4);
    const mouse = { x: 0, y: 0, tx: 0, ty: 0, on: 0, ton: 0 };
    let W = 0,
      H = 0,
      raf = 0,
      visible = true,
      t0 = performance.now(),
      aspect = 1,
      tAcc = 0;
    const resize = () => {
      const r = root.getBoundingClientRect();
      const q = Math.min(window.devicePixelRatio || 1, 2) * quality;
      W = Math.max(1, Math.round(r.width * q));
      H = Math.max(1, Math.round(r.height * q));
      cvs.width = W;
      cvs.height = H;
      aspect = r.width / Math.max(1, r.height);
      gl.viewport(0, 0, W, H);
      gl.uniform2f(uRes, W, H);
    };
    const frame = (now) => {
      sync();
      setUniforms();
      if (!reduced) tAcc += Math.min(0.05, (now - t0) / 1e3) * speed;
      t0 = now;
      const t = tAcc;
      for (let i = 0; i < N; i++) {
        const s = seeds[i];
        const x = Math.sin(t * s.fx + s.ph) * s.ax * spread * 0.75 * Math.max(0.6, aspect * 0.6);
        const y = Math.cos(t * s.fy + s.ph * 1.3) * s.ay * spread * 0.75;
        const z = Math.sin(t * 0.21 + s.pz) * 0.5;
        const pulse = 1 + 0.12 * Math.sin(t * 0.9 + s.pz);
        data.set([x, y, z, s.r * size * pulse], i * 4);
      }
      mouse.x += (mouse.tx - mouse.x) * 0.08;
      mouse.y += (mouse.ty - mouse.y) * 0.08;
      mouse.on += (mouse.ton - mouse.on) * 0.06;
      data.set([mouse.x, mouse.y, 0.3, follow ? cursorSize * mouse.on : 0], N * 4);
      gl.uniform4fv(uB, data);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!onCanvas && visible) raf = requestAnimationFrame(frame);
    };
    const onMove = (e) => {
      const r = root.getBoundingClientRect(); // map to world plane at z ~ 0.3 (camera at z=4, focal 1.6)
      const k = (4 - 0.3) / 1.6;
      mouse.tx = ((e.clientX - r.left - r.width / 2) / r.height) * k;
      mouse.ty = (-(e.clientY - r.top - r.height / 2) / r.height) * k;
      mouse.ton = 1;
    };
    const onLeave = () => {
      mouse.ton = 0;
    };
    const ro = new ResizeObserver(() => {
      resize();
      if (onCanvas) frame(performance.now());
    });
    ro.observe(root);
    resize();
    const io = new IntersectionObserver(([en]) => {
      const v = en.isIntersecting;
      if (v && !visible) {
        visible = true;
        raf = requestAnimationFrame(frame);
      } else visible = v;
    });
    io.observe(root);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      cvs.remove();
    };
  }, [count, quality]);
  return /*#__PURE__*/ _jsx("div", {
    ref: rootRef,
    style: { position: "relative", overflow: "hidden", background: transparent ? "transparent" : background, ...style },
  });
}
MetaballLava.defaultProps = { width: 800, height: 520 };
addPropertyControls(MetaballLava, {
  color: { type: ControlType.Color, title: "Color", defaultValue: "#2FD4C0" },
  highlight: { type: ControlType.Color, title: "Highlight", defaultValue: "#E4FF8A" },
  shadow: { type: ControlType.Color, title: "Shadow", defaultValue: "#06433D" },
  background: { type: ControlType.Color, title: "Ground", defaultValue: "#06100F", hidden: (p) => p.transparent },
  transparent: { type: ControlType.Boolean, title: "Transparent", defaultValue: false, enabledTitle: "Yes", disabledTitle: "No" },
  count: { type: ControlType.Number, title: "Blobs", min: 1, max: 14, step: 1, defaultValue: 7 },
  size: { type: ControlType.Number, title: "Size", min: 0.3, max: 2, step: 0.05, defaultValue: 1 },
  spread: { type: ControlType.Number, title: "Spread", min: 0, max: 2, step: 0.05, defaultValue: 1 },
  speed: { type: ControlType.Number, title: "Speed", min: 0, max: 3, step: 0.05, defaultValue: 0.8 },
  smoothness: {
    type: ControlType.Number,
    title: "Melt",
    min: 0.05,
    max: 1,
    step: 0.01,
    defaultValue: 0.4,
    description: "How eagerly blobs merge.",
  },
  follow: { type: ControlType.Boolean, title: "Cursor blob", defaultValue: true, enabledTitle: "On", disabledTitle: "Off" },
  cursorSize: {
    type: ControlType.Number,
    title: "Cursor size",
    min: 0.05,
    max: 0.8,
    step: 0.01,
    defaultValue: 0.26,
    hidden: (p) => !p.follow,
  },
  gloss: { type: ControlType.Number, title: "Gloss", min: 0, max: 2, step: 0.05, defaultValue: 1 },
  rim: { type: ControlType.Number, title: "Rim light", min: 0, max: 1.5, step: 0.05, defaultValue: 0.5 },
  quality: {
    type: ControlType.Number,
    title: "Quality",
    min: 0.3,
    max: 1,
    step: 0.05,
    defaultValue: 0.6,
    description: "Render scale. Lower is faster.",
  },
});
export const __FramerMetadata__ = {
  exports: {
    default: {
      type: "reactComponent",
      name: "MetaballLava",
      slots: [],
      annotations: { framerSupportedLayoutWidth: "any", framerContractVersion: "1", framerSupportedLayoutHeight: "any" },
    },
    __FramerMetadata__: { type: "variable" },
  },
};
