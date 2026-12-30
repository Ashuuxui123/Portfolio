import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useRef } from "react";
import { addPropertyControls, ControlType, RenderTarget } from "./framer.js";
/**
 * Particle Scatter: tens of thousands of points form a sculpture, a word or an image.
 * The cursor swirls them away in glowing ribbons and they spring back home. WebGL, no dependencies.
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 */ export default function ParticleScatter(props) {
  const {
    subject,
    text,
    font,
    image,
    layout,
    count,
    spacing,
    pointSize,
    fit,
    color,
    glow,
    background,
    trigger,
    force,
    strength,
    radius,
    returnSpeed,
    push,
    swirl,
    drag,
    damping,
    assemble,
    style,
  } = props;
  const rootRef = useRef(null);
  const cvsRef = useRef(null);
  const imageSrc = typeof image === "string" ? image : image?.src || "";
  useEffect(() => {
    const root = rootRef.current,
      cvs = cvsRef.current;
    if (!root || !cvs) return;
    const gl = cvs.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: false });
    if (!gl) return;
    const onCanvas = RenderTarget.current() === RenderTarget.canvas;
    const reduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rgba = (c, fb) => {
      if (!c) return fb;
      const h = /^#?([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(c.trim());
      if (h) {
        const n = parseInt(h[1], 16);
        return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, h[2] ? parseInt(h[2], 16) / 255 : 1];
      }
      const r = /rgba?\(([^)]+)\)/i.exec(c);
      if (r) {
        const p = r[1].split(",").map((v) => parseFloat(v));
        return [p[0] / 255, p[1] / 255, p[2] / 255, p[3] ?? 1];
      }
      return fb;
    };
    const col = rgba(color, [0.93, 0.9, 0.86, 1]),
      hot = rgba(glow, [1, 0.72, 0.48, 1]),
      bg = rgba(background, [0.04, 0.035, 0.03, 1]);
    const light = bg[3] > 0.5 && bg[0] * 0.299 + bg[1] * 0.587 + bg[2] * 0.114 > 0.5; // ---------- WebGL ----------
    const vs = `attribute vec4 a; uniform vec2 uRes; uniform float uSize; varying float vB; varying float vS;
          void main(){ vec2 p=a.xy/uRes*2.0-1.0; gl_Position=vec4(p.x,-p.y,0.0,1.0); vB=a.z; vS=a.w; gl_PointSize=uSize*(1.0+vS*0.6); }`;
    const fs = `precision mediump float; uniform vec3 uCol; uniform vec3 uHot; uniform float uAdd; varying float vB; varying float vS;
          void main(){ float m=smoothstep(0.5,0.38,length(gl_PointCoord-0.5));
            if(uAdd>0.5){ vec3 c=mix(uCol*vB,uHot*(0.8+vB*0.6),vS); gl_FragColor=vec4(c,m*(0.55+0.45*vB+vS*0.4)); }
            else { gl_FragColor=vec4(mix(uCol,uHot,vS), m*(0.35+0.65*vB)); } }`;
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
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0);
    const U = (k) => gl.getUniformLocation(prog, k);
    const uRes = U("uRes"),
      uSize = U("uSize"),
      uCol = U("uCol"),
      uHot = U("uHot"),
      uAdd = U("uAdd");
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, light ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE); // ---------- state ----------
    let W = 0,
      H = 0,
      dpr = 1,
      n = 0,
      raf = 0,
      visible = true,
      alive = true,
      idle = 0;
    let home = new Float32Array(0),
      pos = home,
      vel = home,
      attr = home;
    let source = null;
    const m = { x: -1e5, y: -1e5, px: NaN, py: NaN, vx: 0, vy: 0, active: false, down: false };
    const sculpture = () => {
      const w = 360,
        h = 480,
        cv = document.createElement("canvas");
      cv.width = w;
      cv.height = h;
      const ctx = cv.getContext("2d"),
        img = ctx.createImageData(w, h),
        len = Math.hypot;
      const smin = (a, b, k) => {
        const q = Math.max(k - Math.abs(a - b), 0) / k;
        return Math.min(a, b) - q * q * k * 0.25;
      };
      const ca = Math.cos(0.5),
        sa = Math.sin(0.5),
        cb = Math.cos(-0.35),
        sb = Math.sin(-0.35);
      const sdf = (x, y, z) => {
        const orb = len(x, y - 0.55, z) - 0.46;
        let rx = x,
          ry = y - 0.55,
          rz = z,
          t = ry * ca - rz * sa;
        rz = ry * sa + rz * ca;
        ry = t;
        t = rx * cb - ry * sb;
        ry = rx * sb + ry * cb;
        rx = t;
        const ring = Math.hypot(Math.hypot(rx, rz) - 0.66, ry) - 0.055;
        const neck = Math.max(Math.hypot(x, z) - (0.13 + Math.max(0, -y - 0.2) * 0.25), Math.abs(y + 0.25) - 0.35);
        const qx = Math.abs(x) - 0.38,
          qy = Math.abs(y + 0.78) - 0.16,
          qz = Math.abs(z) - 0.38;
        const plinth = len(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - 0.03;
        return Math.min(smin(smin(orb, neck, 0.25), plinth, 0.08), ring);
      };
      const L = [-0.55, 0.65, 0.55],
        ll = Math.hypot(L[0], L[1], L[2]);
      L[0] /= ll;
      L[1] /= ll;
      L[2] /= ll;
      const hash = (x, y) => {
        const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
        return s - Math.floor(s);
      };
      for (let py = 0; py < h; py++)
        for (let px = 0; px < w; px++) {
          const ox = (px / w - 0.5) * 2 * (w / h) * 1.45,
            oy = -(py / h - 0.5) * 2 * 1.45 + 0.05;
          let tt = 0,
            hit = false;
          for (let s = 0; s < 64; s++) {
            const d = sdf(ox, oy, 3 - tt);
            if (d < 0.002) {
              hit = true;
              break;
            }
            tt += d;
            if (tt > 6) break;
          }
          let lum = 0;
          if (hit) {
            const z = 3 - tt,
              e = 0.003;
            let nx = sdf(ox + e, oy, z) - sdf(ox - e, oy, z),
              ny = sdf(ox, oy + e, z) - sdf(ox, oy - e, z),
              nz = sdf(ox, oy, z + e) - sdf(ox, oy, z - e);
            const nl = Math.hypot(nx, ny, nz);
            nx /= nl;
            ny /= nl;
            nz /= nl;
            const diff = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
            const ao = Math.min(1, sdf(ox + nx * 0.08, oy + ny * 0.08, z + nz * 0.08) / 0.08);
            lum = (0.2 + diff + Math.pow(1 - Math.max(0, nz), 3) * 0.35) * (0.55 + 0.45 * ao) * (0.8 + 0.2 * hash(px, py));
          }
          const k = (py * w + px) * 4,
            c = Math.min(255, lum * 255);
          img.data[k] = img.data[k + 1] = img.data[k + 2] = c;
          img.data[k + 3] = 255;
        }
      ctx.putImageData(img, 0, 0);
      return cv;
    };
    const wordCanvas = () => {
      const t = document.createElement("canvas"),
        x = t.getContext("2d");
      const f = `800 200px ${font || "Inter"}, Inter, system-ui, sans-serif`;
      x.font = f;
      const w = Math.ceil(x.measureText(text || " ").width) + 40;
      t.width = w;
      t.height = 240;
      x.font = f;
      x.fillStyle = "#000";
      x.fillRect(0, 0, w, 240);
      x.fillStyle = "#fff";
      x.textBaseline = "middle";
      x.fillText(text || " ", 20, 128);
      return t;
    };
    const build = (first) => {
      if (!source) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2); // layout size, not the on-screen rect, so editor zoom does not change resolution or density
      W = Math.max(1, Math.round(root.clientWidth * dpr));
      H = Math.max(1, Math.round(root.clientHeight * dpr));
      cvs.width = W;
      cvs.height = H;
      gl.viewport(0, 0, W, H);
      const sw = source.naturalWidth || source.width,
        shh = source.naturalHeight || source.height;
      if (!sw || !shh) return;
      const scale = Math.min((H * fit) / shh, (W * fit) / sw);
      const dw = Math.max(1, Math.round(sw * scale)),
        dh = Math.max(1, Math.round(shh * scale));
      const oc = document.createElement("canvas");
      oc.width = dw;
      oc.height = dh;
      const o = oc.getContext("2d", { willReadFrequently: true });
      let d;
      try {
        o.drawImage(source, 0, 0, dw, dh);
        d = o.getImageData(0, 0, dw, dh).data;
      } catch (e) {
        return;
      }
      const Lm = new Float32Array(dw * dh);
      for (let i = 0; i < Lm.length; i++)
        Lm[i] = ((d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) / 255) * (d[i * 4 + 3] / 255);
      const ox = (W - dw) / 2,
        oy = (H - dh) / 2,
        hs = [],
        br = [];
      if (layout === "grid") {
        const step = Math.max(1, (pointSize + spacing) * dpr);
        for (let y = step / 2; y < dh; y += step)
          for (let x = step / 2; x < dw; x += step) {
            const l = Lm[(y | 0) * dw + (x | 0)];
            if (l > 0.3 && br.length < 4e5) {
              hs.push(ox + x, oy + y);
              br.push(Math.min(1, 0.45 + l * 0.6));
            }
          }
      } else {
        const area = (W * H) / (dpr * dpr);
        const target = Math.round(count * Math.min(1, Math.max(0.35, area / (1440 * 900))));
        let guard = 0;
        while (br.length < target && guard++ < target * 60) {
          const px = Math.random() * dw,
            py = Math.random() * dh,
            l = Lm[(py | 0) * dw + (px | 0)];
          if (l < 0.04 || Math.random() > Math.pow(l, 1.3)) continue;
          hs.push(ox + px, oy + py);
          br.push(Math.min(1, 0.35 + l * 0.75) * (0.75 + Math.random() * 0.25));
        }
      }
      const N = br.length;
      home = Float32Array.from(hs);
      pos = new Float32Array(N * 2);
      vel = new Float32Array(N * 2);
      attr = new Float32Array(N * 4);
      const fly = first && assemble && !reduced && !onCanvas;
      for (let i = 0; i < N; i++) {
        const j = i * 2;
        if (fly) {
          const a = Math.random() * Math.PI * 2,
            rr = Math.max(W, H) * (0.4 + Math.random() * 0.6);
          pos[j] = W / 2 + Math.cos(a) * rr;
          pos[j + 1] = H / 2 + Math.sin(a) * rr;
        } else {
          pos[j] = home[j];
          pos[j + 1] = home[j + 1];
        }
        attr[i * 4] = pos[j];
        attr[i * 4 + 1] = pos[j + 1];
        attr[i * 4 + 2] = br[i];
      }
      n = N;
    };
    const step = () => {
      const on = m.active && (trigger === "always" || (trigger === "hold" && m.down));
      const R = radius * dpr,
        R2 = R * R,
        s = strength;
      let pu = push * s * dpr,
        sw = swirl * s * dpr;
      if (force === "repel") {
        pu *= 1.8;
        sw = 0;
      } else if (force === "attract") {
        pu *= -0.9;
        sw *= 0.6;
      }
      const dg = drag * s * 0.12,
        spring = 0.012 * returnSpeed,
        damp = damping,
        hotK = 1 / (6 * dpr);
      const ax = isNaN(m.px) ? m.x : m.px,
        ay = isNaN(m.py) ? m.y : m.py,
        sx = m.x - ax,
        sy = m.y - ay,
        sl = sx * sx + sy * sy || 1;
      const minX = Math.min(ax, m.x) - R,
        maxX = Math.max(ax, m.x) + R,
        minY = Math.min(ay, m.y) - R,
        maxY = Math.max(ay, m.y) + R;
      let moving = false;
      for (let i = 0; i < n; i++) {
        const j = i * 2;
        let x = pos[j],
          y = pos[j + 1],
          vx = vel[j],
          vy = vel[j + 1];
        if (on && x > minX && x < maxX && y > minY && y < maxY) {
          let t = ((x - ax) * sx + (y - ay) * sy) / sl;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const dx = x - (ax + sx * t),
            dy = y - (ay + sy * t),
            d2 = dx * dx + dy * dy;
          if (d2 < R2) {
            const d = Math.sqrt(d2) + 0.001,
              f = 1 - d / R,
              f2 = f * f,
              nx = dx / d,
              ny = dy / d;
            vx += (nx * pu - ny * sw + m.vx * dg) * f2;
            vy += (ny * pu + nx * sw + m.vy * dg) * f2;
          }
        }
        vx = (vx + (home[j] - x) * spring) * damp;
        vy = (vy + (home[j + 1] - y) * spring) * damp;
        x += vx;
        y += vy;
        pos[j] = x;
        pos[j + 1] = y;
        vel[j] = vx;
        vel[j + 1] = vy;
        const sp = Math.sqrt(vx * vx + vy * vy);
        if (sp > 0.02 || Math.abs(home[j] - x) > 0.3) moving = true;
        const k = i * 4,
          h = sp * hotK;
        attr[k] = x;
        attr[k + 1] = y;
        attr[k + 3] = h > 1 ? 1 : h;
      }
      m.vx *= 0.5;
      m.vy *= 0.5;
      m.px = m.active ? m.x : NaN;
      m.py = m.active ? m.y : NaN;
      return moving || on;
    };
    const render = () => {
      gl.clearColor(bg[0], bg[1], bg[2], bg[3]);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (!n) return;
      gl.uniform1f(uAdd, light ? 0 : 1);
      gl.uniform2f(uRes, W, H);
      gl.uniform1f(uSize, pointSize * dpr);
      gl.uniform3f(uCol, col[0], col[1], col[2]);
      gl.uniform3f(uHot, hot[0], hot[1], hot[2]);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, attr.subarray(0, n * 4), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.POINTS, 0, n);
    }; // Runs while particles move; sleeps when everything is home and the cursor is away.
    const loop = () => {
      raf = 0;
      if (!alive) return;
      const busy = step();
      render();
      idle = busy ? 0 : idle + 1;
      if (visible && idle < 30) raf = requestAnimationFrame(loop);
    };
    const kick = () => {
      idle = 0;
      if (!raf && visible && alive) raf = requestAnimationFrame(loop);
    };
    const onMove = (e) => {
      const r = cvs.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) {
        if (m.active) {
          m.active = false;
          m.px = m.py = NaN;
        }
        return;
      }
      const k = r.width ? W / r.width : dpr;
      const x = (e.clientX - r.left) * k,
        y = (e.clientY - r.top) * k;
      if (m.active) {
        m.vx += x - m.x;
        m.vy += y - m.y;
      }
      m.x = x;
      m.y = y;
      m.active = true;
      kick();
    };
    const onDown = (e) => {
      m.down = true;
      onMove(e);
    };
    const onUp = (e) => {
      m.down = false;
      if (e.pointerType !== "mouse") {
        m.active = false;
        m.px = m.py = NaN;
      }
    };
    const onLeave = () => {
      m.active = false;
      m.down = false;
      m.px = m.py = NaN;
    };
    const start = async () => {
      if (subject === "image" && imageSrc) {
        source = await new Promise((res) => {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.onload = () => res(img);
          img.onerror = () => res(sculpture());
          img.src = imageSrc;
        });
      } else if (subject === "text") {
        const fonts = document.fonts;
        try {
          if (fonts?.load) await fonts.load(`800 200px "${font || "Inter"}"`, text || " ");
        } catch (e) {}
        source = wordCanvas();
      } else source = sculpture();
      if (!alive) return;
      build(true);
      if (onCanvas) {
        for (let i = 0; i < 3; i++) step();
        render();
        return;
      }
      kick();
    };
    start();
    let lastW = 0,
      lastH = 0;
    const ro = new ResizeObserver(() => {
      const w = root.clientWidth,
        h = root.clientHeight;
      if (w === lastW && h === lastH) return;
      lastW = w;
      lastH = h;
      if (!source) return;
      build(false);
      if (onCanvas) {
        step();
        render();
      } else kick();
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
    subject,
    text,
    font,
    imageSrc,
    layout,
    count,
    spacing,
    pointSize,
    fit,
    color,
    glow,
    background,
    trigger,
    force,
    strength,
    radius,
    returnSpeed,
    push,
    swirl,
    drag,
    damping,
    assemble,
  ]);
  return /*#__PURE__*/ _jsx("div", {
    ref: rootRef,
    role: "img",
    "aria-label": subject === "text" ? text : "Interactive particle sculpture",
    style: { ...style, position: "relative", overflow: "hidden", background, minWidth: 40, minHeight: 40 },
    children: /*#__PURE__*/ _jsx("canvas", {
      ref: cvsRef,
      style: { position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", touchAction: "pan-y" },
    }),
  });
}
ParticleScatter.defaultProps = {
  subject: "sculpture",
  text: "ASHUTOSH",
  font: "Inter",
  layout: "scatter",
  count: 9e4,
  spacing: 2,
  pointSize: 1.25,
  fit: 0.82,
  color: "#ECE6DC",
  glow: "#FFB87A",
  background: "#0B0908",
  trigger: "always",
  force: "swirl",
  strength: 1,
  radius: 120,
  returnSpeed: 1,
  push: 1.6,
  swirl: 2.6,
  drag: 0.9,
  damping: 0.92,
  assemble: true,
  width: 800,
  height: 600,
};
addPropertyControls(ParticleScatter, {
  subject: {
    type: ControlType.Enum,
    title: "Subject",
    options: ["sculpture", "text", "image"],
    optionTitles: ["Sculpture", "Word", "Image"],
    displaySegmentedControl: true,
    defaultValue: "sculpture",
  },
  text: { type: ControlType.String, title: "Word", defaultValue: "ASHUTOSH", hidden: (p) => p.subject !== "text" },
  font: {
    type: ControlType.String,
    title: "Font",
    defaultValue: "Inter",
    description: "Font family name, drawn at weight 800.",
    hidden: (p) => p.subject !== "text",
  },
  image: {
    type: ControlType.ResponsiveImage,
    title: "Image",
    description: "Light subject on a dark or transparent background works best.",
    hidden: (p) => p.subject !== "image",
  },
  color: { type: ControlType.Color, title: "Dots", defaultValue: "#ECE6DC" },
  glow: { type: ControlType.Color, title: "Glow", defaultValue: "#FFB87A" },
  background: { type: ControlType.Color, title: "Ground", defaultValue: "#0B0908" },
  layout: {
    type: ControlType.Enum,
    title: "Layout",
    options: ["scatter", "grid"],
    optionTitles: ["Scatter", "Grid"],
    displaySegmentedControl: true,
    defaultValue: "scatter",
  },
  pointSize: { type: ControlType.Number, title: "Size", min: 0.5, max: 8, step: 0.25, unit: "px", defaultValue: 1.25 },
  count: {
    type: ControlType.Number,
    title: "Density",
    min: 1e4,
    max: 15e4,
    step: 5e3,
    defaultValue: 9e4,
    hidden: (p) => p.layout === "grid",
  },
  spacing: {
    type: ControlType.Number,
    title: "Spacing",
    min: 0,
    max: 8,
    step: 0.5,
    unit: "px",
    defaultValue: 2,
    hidden: (p) => p.layout !== "grid",
  },
  fit: { type: ControlType.Number, title: "Scale", min: 0.3, max: 1, step: 0.01, defaultValue: 0.82 },
  trigger: {
    type: ControlType.Enum,
    title: "Cursor",
    options: ["always", "hold", "off"],
    optionTitles: ["Always", "Hold", "Off"],
    displaySegmentedControl: true,
    defaultValue: "always",
  },
  force: {
    type: ControlType.Enum,
    title: "Force",
    options: ["swirl", "repel", "attract"],
    optionTitles: ["Swirl", "Repel", "Attract"],
    displaySegmentedControl: true,
    defaultValue: "swirl",
    hidden: (p) => p.trigger === "off",
  },
  strength: {
    type: ControlType.Number,
    title: "Strength",
    min: 0,
    max: 2,
    step: 0.05,
    defaultValue: 1,
    hidden: (p) => p.trigger === "off",
  },
  radius: {
    type: ControlType.Number,
    title: "Radius",
    min: 30,
    max: 320,
    step: 5,
    unit: "px",
    defaultValue: 120,
    hidden: (p) => p.trigger === "off",
  },
  returnSpeed: {
    type: ControlType.Number,
    title: "Return",
    min: 0.1,
    max: 4,
    step: 0.05,
    defaultValue: 1,
    description: "How fast particles re-form.",
  },
  assemble: { type: ControlType.Boolean, title: "Fly in", defaultValue: true, enabledTitle: "On", disabledTitle: "Off" },
  push: {
    type: ControlType.Number,
    title: "Push",
    min: 0,
    max: 4,
    step: 0.1,
    defaultValue: 1.6,
    description: "Advanced",
    hidden: (p) => p.trigger === "off",
  },
  swirl: { type: ControlType.Number, title: "Swirl", min: 0, max: 6, step: 0.1, defaultValue: 2.6, hidden: (p) => p.trigger === "off" },
  drag: { type: ControlType.Number, title: "Drag", min: 0, max: 3, step: 0.05, defaultValue: 0.9, hidden: (p) => p.trigger === "off" },
  damping: { type: ControlType.Number, title: "Damping", min: 0.8, max: 0.98, step: 0.005, defaultValue: 0.92 },
});
export const __FramerMetadata__ = {
  exports: {
    default: {
      type: "reactComponent",
      name: "ParticleScatter",
      slots: [],
      annotations: { framerSupportedLayoutWidth: "any", framerSupportedLayoutHeight: "any", framerContractVersion: "1" },
    },
    __FramerMetadata__: { type: "variable" },
  },
};
