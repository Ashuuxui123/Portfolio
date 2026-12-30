import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useMemo, useRef } from "react";
import { addPropertyControls, ControlType, RenderTarget } from "./framer.js"; /**
 * Image Trail: moving the cursor drops a trail of photos that pop in, tilt with the
 * direction of travel, then shrink and fade away. DOM only, no dependencies.
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 */ // Moody painted portraits (people placeholders), used until real photos are added.
function samplePhotos(n, w = 360, h = 480) {
  if (typeof document === "undefined") return [];
  const SKIN = ["#F1C9A5", "#D9A27C", "#B9805A", "#8D5A3B", "#6B4128", "#E8B896"];
  const HAIR = ["#1B1411", "#3B2618", "#6A4527", "#0E0E10", "#9C6B3F", "#2A1E1A"];
  const CLOTH = ["#2E3B36", "#C6F432", "#1FC8B4", "#E9E4DA", "#3D6BFF", "#B4573E", "#202226"];
  const BG = [
    ["#1C2124", "#0A0C0D"],
    ["#2B2420", "#0E0B0A"],
    ["#17201E", "#080B0A"],
    ["#24222B", "#0B0A0E"],
  ];
  let seed = 13;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const out = [];
  for (let i = 0; i < n; i++) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    const [b0, b1] = BG[i % BG.length];
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, b0);
    bg.addColorStop(1, b1);
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    const skin = SKIN[(i * 5 + 1) % SKIN.length],
      hair = HAIR[(i * 3) % HAIR.length],
      cloth = CLOTH[(i * 2 + 1) % CLOTH.length];
    const cx = w * (0.42 + rnd() * 0.16),
      s = Math.min(w, h) / 100,
      tilt = (rnd() - 0.5) * 0.12;
    const lx = rnd() > 0.5 ? 1 : -1; // side the key light comes from
    // window light
    const wl = g.createRadialGradient(cx - lx * 40 * s, h * 0.2, 0, cx - lx * 40 * s, h * 0.2, w * 0.8);
    wl.addColorStop(0, "rgba(255,236,210,.18)");
    wl.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = wl;
    g.fillRect(0, 0, w, h);
    g.save();
    g.translate(cx, h * 0.5);
    g.rotate(tilt); // shoulders and body
    g.fillStyle = cloth;
    g.beginPath();
    g.moveTo(-60 * s, 60 * s);
    g.bezierCurveTo(-58 * s, 22 * s, -34 * s, 12 * s, -12 * s, 8 * s);
    g.lineTo(12 * s, 8 * s);
    g.bezierCurveTo(34 * s, 12 * s, 58 * s, 22 * s, 60 * s, 60 * s);
    g.closePath();
    g.fill(); // neck
    g.fillStyle = skin;
    g.fillRect(-7 * s, -6 * s, 14 * s, 18 * s);
    g.fillStyle = "rgba(0,0,0,.25)";
    g.fillRect(-7 * s, 4 * s, 14 * s, 6 * s); // back hair
    const longHair = i % 3 !== 1;
    g.fillStyle = hair;
    if (longHair) {
      g.beginPath();
      g.ellipse(0, -16 * s, 21 * s, 30 * s, 0, 0, Math.PI * 2);
      g.fill();
    } // face
    g.fillStyle = skin;
    g.beginPath();
    g.ellipse(0, -22 * s, 15 * s, 19 * s, 0, 0, Math.PI * 2);
    g.fill(); // light and shadow on the face
    const sh = g.createLinearGradient(-lx * 15 * s, 0, lx * 15 * s, 0);
    sh.addColorStop(0, "rgba(255,240,220,.22)");
    sh.addColorStop(0.55, "rgba(0,0,0,0)");
    sh.addColorStop(1, "rgba(0,0,0,.45)");
    g.fillStyle = sh;
    g.beginPath();
    g.ellipse(0, -22 * s, 15 * s, 19 * s, 0, 0, Math.PI * 2);
    g.fill(); // front hair
    g.fillStyle = hair;
    g.beginPath();
    g.ellipse(0, -36 * s, 16.5 * s, 9 * s, 0, Math.PI, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(-lx * 6 * s, -35 * s, 13 * s, 7 * s, lx * 0.3, 0, Math.PI * 2);
    g.fill(); // eyes, brows, mouth, kept soft
    g.fillStyle = "rgba(20,14,12,.75)";
    g.beginPath();
    g.ellipse(-5.5 * s, -23 * s, 1.6 * s, 1 * s, 0, 0, 6.3);
    g.ellipse(5.5 * s, -23 * s, 1.6 * s, 1 * s, 0, 0, 6.3);
    g.fill();
    g.fillRect(-8 * s, -27.5 * s, 5 * s, 0.9 * s);
    g.fillRect(3 * s, -27.5 * s, 5 * s, 0.9 * s);
    g.fillStyle = "rgba(120,50,45,.55)";
    g.beginPath();
    g.ellipse(0, -12 * s, 4 * s, 1.3 * s, 0, 0, 6.3);
    g.fill();
    g.restore(); // grain and vignette for a photographic feel
    const img = g.getImageData(0, 0, w, h),
      d = img.data;
    for (let k = 0; k < d.length; k += 4) {
      const q = (rnd() - 0.5) * 14;
      d[k] += q;
      d[k + 1] += q;
      d[k + 2] += q;
    }
    g.putImageData(img, 0, 0);
    const v = g.createRadialGradient(w / 2, h * 0.45, w * 0.25, w / 2, h / 2, w * 0.9);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(0,0,0,.55)");
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
    out.push(c.toDataURL("image/jpeg", 0.86));
  }
  return out;
}
export default function ImageTrail(props) {
  const {
    images,
    count,
    size,
    aspect,
    spacing,
    lifetime,
    maxVisible,
    tilt,
    rotation,
    popScale,
    exitScale,
    exitDrift,
    radiusCorner,
    shadow,
    grayscale,
    mode,
    background,
    style,
  } = props;
  const rootRef = useRef(null);
  const srcs = useMemo(() => {
    const list = (images || []).map((im) => (typeof im === "string" ? im : im?.src)).filter(Boolean);
    return list.length ? list : samplePhotos(Math.max(2, Math.round(count)), 400, 500);
  }, [images, count]);
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const onCanvas = RenderTarget.current() === RenderTarget.canvas;
    const reduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    srcs.forEach((s) => {
      const i = new Image();
      i.src = s;
    });
    const layer = document.createElement("div");
    layer.style.cssText = "position:absolute;inset:0;pointer-events:none;perspective:900px;overflow:hidden";
    root.appendChild(layer);
    const pool = [];
    const live = [];
    let next = 0,
      lastX = NaN,
      lastY = NaN,
      raf = 0,
      z = 1;
    const W = size,
      Hh = size / aspect;
    const make = () => {
      const d = pool.pop() || document.createElement("div");
      d.style.cssText =
        "position:absolute;left:0;top:0;will-change:transform,opacity;background-size:cover;background-position:center;" +
        "width:" +
        W +
        "px;height:" +
        Hh +
        "px;border-radius:" +
        radiusCorner +
        "px;" +
        (shadow ? "box-shadow:0 18px 40px -12px rgba(0,0,0,.55);" : "") +
        (grayscale ? "filter:grayscale(1);" : "");
      return d;
    };
    const spawn = (x, y, dx, dy) => {
      const el = make();
      el.style.backgroundImage = "url(" + JSON.stringify(srcs[next % srcs.length]) + ")";
      next++;
      el.style.zIndex = String(z++);
      layer.appendChild(el);
      const len = Math.hypot(dx, dy) || 1;
      live.push({
        el,
        born: performance.now(),
        x,
        y,
        dx: dx / len,
        dy: dy / len,
        rot: (Math.random() - 0.5) * 2 * rotation,
        tx: (-dy / len) * tilt,
        ty: (dx / len) * tilt,
      });
      while (live.length > maxVisible) {
        const it = live.shift();
        it.el.remove();
        pool.push(it.el);
      }
    };
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    const frame = (now) => {
      for (let i = live.length - 1; i >= 0; i--) {
        const it = live[i];
        const t = (now - it.born) / (lifetime * 1e3);
        if (t >= 1) {
          it.el.remove();
          pool.push(it.el);
          live.splice(i, 1);
          continue;
        }
        const pin = Math.min(1, t / 0.18),
          pout = Math.max(0, (t - 0.45) / 0.55);
        const s = (popScale + (1 - popScale) * ease(pin)) * (1 - (1 - exitScale) * ease(pout));
        const drift = ease(pout) * exitDrift;
        const x = it.x + it.dx * drift - W / 2,
          y = it.y + it.dy * drift - Hh / 2 + ease(pout) * exitDrift * 0.3;
        const tiltK = 1 - ease(pin) * 0.6;
        it.el.style.transform =
          "translate3d(" +
          x.toFixed(1) +
          "px," +
          y.toFixed(1) +
          "px,0) rotateX(" +
          (it.tx * tiltK).toFixed(2) +
          "deg) rotateY(" +
          (it.ty * tiltK).toFixed(2) +
          "deg) rotate(" +
          it.rot.toFixed(2) +
          "deg) scale(" +
          s.toFixed(3) +
          ")";
        it.el.style.opacity = String(Math.min(1, pin * 2) * (1 - ease(Math.max(0, (t - 0.7) / 0.3))));
      }
      raf = requestAnimationFrame(frame);
    };
    const onMove = (e) => {
      if (reduced) return;
      if (mode === "press" && !(e.buttons & 1)) {
        lastX = NaN;
        return;
      }
      const r = root.getBoundingClientRect();
      const x = e.clientX - r.left,
        y = e.clientY - r.top;
      if (isNaN(lastX)) {
        lastX = x;
        lastY = y;
        return;
      }
      const dx = x - lastX,
        dy = y - lastY,
        d = Math.hypot(dx, dy);
      if (d >= spacing) {
        const steps = Math.min(4, Math.floor(d / spacing));
        for (let k = 1; k <= steps; k++) spawn(lastX + (dx * k) / steps, lastY + (dy * k) / steps, dx, dy);
        lastX = x;
        lastY = y;
      }
    };
    const onLeave = () => {
      lastX = NaN;
    };
    if (onCanvas) {
      // static preview of a short trail
      const r = root.getBoundingClientRect();
      const now = performance.now();
      for (let k = 0; k < 5; k++) {
        spawn(r.width * (0.25 + k * 0.12), r.height * (0.55 - k * 0.05), 1, -0.3);
        live[live.length - 1].born = now - (4 - k) * lifetime * 150;
      }
      frame(now);
      cancelAnimationFrame(raf);
    } else {
      root.addEventListener("pointermove", onMove);
      root.addEventListener("pointerleave", onLeave);
      raf = requestAnimationFrame(frame);
    }
    return () => {
      cancelAnimationFrame(raf);
      layer.remove();
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
    };
  }, [
    srcs,
    size,
    aspect,
    spacing,
    lifetime,
    maxVisible,
    tilt,
    rotation,
    popScale,
    exitScale,
    exitDrift,
    radiusCorner,
    shadow,
    grayscale,
    mode,
  ]);
  return /*#__PURE__*/ _jsx("div", { ref: rootRef, style: { position: "relative", overflow: "hidden", background, ...style } });
}
ImageTrail.defaultProps = { width: 1e3, height: 560 };
addPropertyControls(ImageTrail, {
  images: {
    type: ControlType.Array,
    title: "Images",
    control: { type: ControlType.ResponsiveImage },
    description: "Leave empty to use generated sample photos.",
  },
  count: {
    type: ControlType.Number,
    title: "Samples",
    min: 2,
    max: 16,
    step: 1,
    defaultValue: 8,
    hidden: (p) => p.images && p.images.length > 0,
  },
  background: { type: ControlType.Color, title: "Ground", defaultValue: "#0B0C0E" },
  mode: {
    type: ControlType.Enum,
    title: "Trigger",
    options: ["move", "press"],
    optionTitles: ["Move", "Drag"],
    displaySegmentedControl: true,
    defaultValue: "move",
  },
  size: { type: ControlType.Number, title: "Size", min: 60, max: 480, step: 2, unit: "px", defaultValue: 190 },
  aspect: { type: ControlType.Number, title: "Aspect", min: 0.5, max: 1.8, step: 0.01, defaultValue: 0.8 },
  radiusCorner: { type: ControlType.Number, title: "Corners", min: 0, max: 40, step: 1, unit: "px", defaultValue: 4 },
  spacing: {
    type: ControlType.Number,
    title: "Spacing",
    min: 10,
    max: 300,
    step: 2,
    unit: "px",
    defaultValue: 70,
    description: "Cursor travel between photos.",
  },
  maxVisible: { type: ControlType.Number, title: "Max visible", min: 2, max: 40, step: 1, defaultValue: 14 },
  lifetime: { type: ControlType.Number, title: "Lifetime", min: 0.3, max: 4, step: 0.05, unit: "s", defaultValue: 1.3 },
  tilt: {
    type: ControlType.Number,
    title: "3D tilt",
    min: 0,
    max: 60,
    step: 1,
    unit: "\xb0",
    defaultValue: 26,
    description: "Photos lean into the direction of travel.",
  },
  rotation: { type: ControlType.Number, title: "Scatter", min: 0, max: 30, step: 0.5, unit: "\xb0", defaultValue: 6 },
  popScale: { type: ControlType.Number, title: "Pop from", min: 0, max: 1.5, step: 0.05, defaultValue: 0.6 },
  exitScale: { type: ControlType.Number, title: "Shrink to", min: 0, max: 1.2, step: 0.05, defaultValue: 0.2 },
  exitDrift: { type: ControlType.Number, title: "Drift", min: 0, max: 200, step: 2, unit: "px", defaultValue: 40 },
  shadow: { type: ControlType.Boolean, title: "Shadow", defaultValue: true, enabledTitle: "On", disabledTitle: "Off" },
  grayscale: { type: ControlType.Boolean, title: "Mono", defaultValue: false, enabledTitle: "On", disabledTitle: "Off" },
});
export const __FramerMetadata__ = {
  exports: {
    default: { type: "reactComponent", name: "ImageTrail", slots: [], annotations: { framerContractVersion: "1" } },
    __FramerMetadata__: { type: "variable" },
  },
};
