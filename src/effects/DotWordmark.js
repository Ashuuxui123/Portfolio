import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useRef } from "react";
import { addPropertyControls, ControlType, RenderTarget } from "./framer.js";
/**
 * Giant edge-to-edge dot-matrix wordmark. The cursor pushes the dots aside like a brush; pushed dots light up
 * lime to green, leave a pale green trail that fades back to white, and spring home.
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight fixed
 */ export default function DotWordmark(props) {
  const { text, dotColor, activeColor, deepColor, trailColor, spacing, radius, strength, cut, weight = 0.04, style } = props;
  const rootRef = useRef(null);
  const cvsRef = useRef(null);
  useEffect(() => {
    const root = rootRef.current,
      cvs = cvsRef.current;
    if (!root || !cvs) return;
    const ctx = cvs.getContext("2d");
    if (!ctx) return;
    const canvasMode = RenderTarget.current() === RenderTarget.canvas;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const hex = (c) => {
      const m = /^#?([0-9a-f]{6})$/i.exec(c.trim());
      if (m) {
        const n = parseInt(m[1], 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      }
      const r = /rgba?\(([^)]+)\)/i.exec(c);
      if (r) {
        const p = r[1].split(",").map((v) => parseFloat(v));
        return [p[0], p[1], p[2]];
      }
      return [249, 249, 249];
    };
    const base = hex(dotColor),
      lime = hex(activeColor),
      deep = hex(deepColor),
      pale = hex(trailColor);
    let W = 0,
      H = 0,
      raf = 0,
      visible = true;
    let mx = -9999,
      my = -9999,
      mvx = 0,
      mvy = 0,
      lastMove = 0; // per dot: home, position, velocity, heat (trail), push (how hard it is being moved now)
    let hx = new Float32Array(0),
      hy = hx,
      px = hx,
      py = hx,
      vx = hx,
      vy = hx,
      heat = hx,
      push = hx;
    let n = 0;
    const build = () => {
      W = root.clientWidth;
      H = root.clientHeight;
      if (!W || !H) return;
      cvs.width = W * dpr;
      cvs.height = H * dpr;
      cvs.style.width = W + "px";
      cvs.style.height = H + "px";
      const off = document.createElement("canvas");
      off.width = W;
      off.height = H;
      const o = off.getContext("2d");
      if (!o) return;
      let fs = 100;
      o.font = "700 " + fs + "px Geist, Inter, Helvetica Neue, Arial, sans-serif";
      const tw = o.measureText(text).width;
      fs = (fs * W * 1) / Math.max(1, tw);
      o.font = "700 " + fs + "px Geist, Inter, Helvetica Neue, Arial, sans-serif";
      o.textAlign = "center";
      o.textBaseline = "alphabetic";
      o.fillStyle = "#000";
      o.letterSpacing = "0px";
      o.fillText(text, W / 2, H + fs * cut); // thicken the strokes so the letters read heavy, like a black-weight wordmark
      if (weight > 0) {
        o.strokeStyle = "#000";
        o.lineJoin = "round";
        o.lineWidth = fs * weight;
        o.strokeText(text, W / 2, H + fs * cut);
      }
      const data = o.getImageData(0, 0, W, H).data;
      const xs = [],
        ys = [];
      for (let y = spacing / 2; y < H; y += spacing)
        for (let x = spacing / 2; x < W; x += spacing) {
          if (data[(Math.floor(y) * W + Math.floor(x)) * 4 + 3] > 128) {
            xs.push(x);
            ys.push(y);
          }
        }
      n = xs.length;
      hx = Float32Array.from(xs);
      hy = Float32Array.from(ys);
      px = Float32Array.from(xs);
      py = Float32Array.from(ys);
      vx = new Float32Array(n);
      vy = new Float32Array(n);
      heat = new Float32Array(n);
      push = new Float32Array(n);
    };
    const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const draw = () => {
      raf = 0;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const r = spacing * 0.42;
      const R = radius,
        R2 = R * R; // the brush stays on while the cursor is over the wordmark; its sweep fades when the cursor rests
      const active = mx > -R && my > -R && mx < W + R && my < H + R;
      mvx *= 0.85;
      mvy *= 0.85;
      let busy = false;
      for (let i = 0; i < n; i++) {
        let fx = (hx[i] - px[i]) * 0.07,
          fy = (hy[i] - py[i]) * 0.07;
        let p = 0;
        if (active) {
          const dx = px[i] - mx,
            dy = py[i] - my,
            d2 = dx * dx + dy * dy;
          if (d2 < R2) {
            const d = Math.sqrt(d2) || 1;
            const t = 1 - d / R;
            p = t;
            const f = t * t * strength;
            fx += (dx / d) * f + mvx * t * 0.22;
            fy += (dy / d) * f + mvy * t * 0.22;
          }
        }
        vx[i] = (vx[i] + fx) * 0.8;
        vy[i] = (vy[i] + fy) * 0.8;
        px[i] += vx[i];
        py[i] += vy[i];
        const off = Math.hypot(px[i] - hx[i], py[i] - hy[i]);
        push[i] = Math.max(p, Math.min(1, off / 26), push[i] * 0.9);
        heat[i] = Math.max(heat[i] * 0.985, push[i]);
        if (off > 0.1 || Math.abs(vx[i]) + Math.abs(vy[i]) > 0.02 || heat[i] > 0.01) busy = true;
        let c = base;
        if (heat[i] > 0.01) {
          c = mix(base, pale, Math.min(1, heat[i] * 1.6));
          if (push[i] > 0.05) c = mix(c, mix(deep, lime, Math.min(1, p * 1.4 + push[i] * 0.3)), Math.min(1, push[i] * 1.8));
        }
        ctx.fillStyle = "rgb(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + ")";
        ctx.beginPath();
        ctx.arc(px[i], py[i], r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (active) busy = true;
      if (busy && visible) raf = requestAnimationFrame(draw);
    };
    const kick = () => {
      if (!raf && visible) raf = requestAnimationFrame(draw);
    };
    const onMove = (e) => {
      if (!visible || e.pointerType === "touch") return;
      const rect = cvs.getBoundingClientRect();
      const nx = e.clientX - rect.left,
        ny = e.clientY - rect.top;
      if (mx > -9e3) {
        mvx = Math.max(-40, Math.min(40, nx - mx));
        mvy = Math.max(-40, Math.min(40, ny - my));
      }
      mx = nx;
      my = ny;
      lastMove = performance.now();
      kick();
    };
    const onLeave = () => {
      mx = -9999;
      my = -9999;
      mvx = 0;
      mvy = 0;
    };
    const setup = () => {
      build();
      draw();
    };
    const fonts = document.fonts;
    setup();
    if (fonts && fonts.load)
      Promise.all([fonts.load('700 100px "Geist"'), fonts.load('700 100px "Inter"')])
        .catch(() => null)
        .then(() => fonts.ready || Promise.resolve())
        .then(setup);
    const ro = new ResizeObserver(setup);
    ro.observe(root);
    if (canvasMode) return () => ro.disconnect();
    const io = new IntersectionObserver(
      (e) => {
        visible = e[0].isIntersecting;
        if (visible) kick();
      },
      { rootMargin: "50px" },
    );
    io.observe(root);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [text, dotColor, activeColor, deepColor, trailColor, spacing, radius, strength, cut, weight]);
  return /*#__PURE__*/ _jsx("div", {
    ref: rootRef,
    style: { ...style, position: "relative", overflow: "hidden" },
    "aria-label": text,
    role: "img",
    children: /*#__PURE__*/ _jsx("canvas", { ref: cvsRef, style: { position: "absolute", inset: 0, display: "block" } }),
  });
}
DotWordmark.defaultProps = {
  text: "ashutosh",
  dotColor: "#F9F9F9",
  activeColor: "#E7FF25",
  deepColor: "#3F9A12",
  trailColor: "#B7D79F",
  spacing: 10,
  radius: 90,
  strength: 7,
  cut: 0.02,
  weight: 0.04,
};
addPropertyControls(DotWordmark, {
  text: { type: ControlType.String, title: "Text" },
  spacing: { type: ControlType.Number, title: "Dot grid", min: 4, max: 24, defaultValue: 12 },
  dotColor: { type: ControlType.Color, title: "Dots", defaultValue: "#F9F9F9" },
  activeColor: { type: ControlType.Color, title: "Glow", defaultValue: "#E7FF25" },
  deepColor: { type: ControlType.Color, title: "Glow deep", defaultValue: "#3F9A12" },
  trailColor: { type: ControlType.Color, title: "Trail", defaultValue: "#B7D79F" },
  radius: { type: ControlType.Number, title: "Brush size", min: 30, max: 240, defaultValue: 90, unit: "px" },
  strength: { type: ControlType.Number, title: "Push", min: 1, max: 20, step: 0.5, defaultValue: 7 },
  weight: { type: ControlType.Number, title: "Thickness", min: 0, max: 0.12, step: 0.005, defaultValue: 0.04 },
  cut: {
    type: ControlType.Number,
    title: "Bottom cut",
    min: -0.3,
    max: 0.3,
    step: 0.01,
    defaultValue: 0.02,
    description: "How far the letters run off the bottom edge.",
  },
});
export const __FramerMetadata__ = {
  exports: {
    default: {
      type: "reactComponent",
      name: "DotWordmark",
      slots: [],
      annotations: { framerSupportedLayoutWidth: "any", framerSupportedLayoutHeight: "fixed", framerContractVersion: "1" },
    },
    __FramerMetadata__: { type: "variable" },
  },
};
