import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useRef } from "react";
import "@fontsource-variable/roboto-flex/wdth.css"; // served from this site instead of Google Fonts
import { addPropertyControls, ControlType, RenderTarget } from "./framer.js";
/**
 * Text Pressure: thin, condensed headline letters swell wider and bolder as the cursor
 * passes, picking up an accent colour, then relax back. Uses variable font axes.
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 */ const FONTS = {
  "Roboto Flex": { css: "Roboto+Flex:opsz,slnt,wdth,wght@8..144,-10..0,25..151,100..1000", wdth: [25, 151], wght: [100, 1e3] },
  Anybody: { css: "Anybody:wdth,wght@50..150,100..900", wdth: [50, 150], wght: [100, 900] },
  Archivo: { css: "Archivo:wdth,wght@62..125,100..900", wdth: [62, 125], wght: [100, 900] },
  "Encode Sans": { css: "Encode+Sans:wdth,wght@75..125,100..900", wdth: [75, 125], wght: [100, 900] },
};
export default function TextPressure(props) {
  const {
    text,
    font,
    color,
    accent,
    background,
    align,
    fit,
    fontSize,
    lineHeight,
    tracking,
    uppercase,
    minWeight,
    maxWeight,
    minWidth,
    maxWidth,
    radius,
    falloff,
    smoothing,
    italic,
    idle,
    style,
  } = props;
  const rootRef = useRef(null);
  const textRef = useRef(null);
  useEffect(() => {
    const root = rootRef.current,
      box = textRef.current;
    if (!root || !box) return;
    const onCanvas = RenderTarget.current() === RenderTarget.canvas;
    const reduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const F = FONTS[font] || FONTS["Roboto Flex"];
    const clampAxis = (v, r) => Math.max(r[0], Math.min(r[1], v));
    const w0 = clampAxis(minWidth, F.wdth),
      w1 = clampAxis(maxWidth, F.wdth);
    const g0 = clampAxis(minWeight, F.wght),
      g1 = clampAxis(maxWeight, F.wght);
    const rgb = (c, fb) => {
      const h = /^#?([0-9a-f]{6})/i.exec((c || "").trim());
      if (h) {
        const n = parseInt(h[1], 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      }
      const r = /rgba?\(([^)]+)\)/i.exec(c || "");
      if (r) {
        const p = r[1].split(",").map((v) => parseFloat(v));
        return [p[0], p[1], p[2]];
      }
      return fb;
    };
    const c0 = rgb(color, [240, 236, 230]),
      c1 = rgb(accent, [255, 110, 80]); // build letters
    box.innerHTML = "";
    const lines = String(text || "").split("\n");
    const letters = [];
    const lineEls = [];
    for (const line of lines) {
      const ld = document.createElement("div");
      ld.style.cssText = "white-space:pre;display:block;line-height:" + lineHeight;
      for (const ch of uppercase ? line.toUpperCase() : line) {
        const s = document.createElement("span");
        s.textContent = ch;
        s.style.cssText = "display:inline-block;will-change:font-variation-settings";
        ld.appendChild(s);
        letters.push({ el: s, cx: 0, cy: 0, v: 0 });
      }
      if (!line.length) ld.innerHTML = "&nbsp;";
      box.appendChild(ld);
      lineEls.push(ld);
    }
    const apply = (l) => {
      const v = l.v;
      const wd = w0 + (w1 - w0) * v,
        wg = g0 + (g1 - g0) * v;
      l.el.style.fontVariationSettings =
        "'wdth' " + wd.toFixed(1) + ", 'wght' " + wg.toFixed(0) + (italic ? ", 'slnt' " + (-10 * v).toFixed(1) : "");
      l.el.style.color =
        "rgb(" +
        Math.round(c0[0] + (c1[0] - c0[0]) * v) +
        "," +
        Math.round(c0[1] + (c1[1] - c0[1]) * v) +
        "," +
        Math.round(c0[2] + (c1[2] - c0[2]) * v) +
        ")";
    };
    letters.forEach(apply);
    const layout = () => {
      const r = root.getBoundingClientRect();
      if (fit !== "off") {
        box.style.fontSize = "100px";
        letters.forEach((l) => {
          const v = l.v;
          l.v = 0;
          apply(l);
          l.v = v;
        });
        const widths = lineEls.map((ld) => {
          ld.style.width = "max-content";
          const w = ld.getBoundingClientRect().width;
          ld.style.width = "";
          return w || 1;
        });
        const avail = r.width * 0.98;
        if (fit === "uniform") {
          const byH = (r.height * 0.9) / (lines.length * lineHeight);
          const s = Math.min(byH, ...widths.map((w) => (avail / w) * 100));
          box.style.fontSize = s + "px";
          lineEls.forEach((ld) => (ld.style.fontSize = ""));
        } else {
          box.style.fontSize = "100px";
          const byH = (r.height * 0.9) / (lines.length * lineHeight);
          lineEls.forEach((ld, i) => (ld.style.fontSize = Math.min(byH, (avail / widths[i]) * 100) + "px"));
        }
        letters.forEach(apply);
      } else {
        box.style.fontSize = fontSize + "px";
        lineEls.forEach((ld) => (ld.style.fontSize = ""));
      }
      for (const l of letters) {
        const b = l.el.getBoundingClientRect();
        l.cx = b.left - r.left + b.width / 2;
        l.cy = b.top - r.top + b.height / 2;
      }
    };
    const m = { x: -9999, y: -9999, on: false, t: 0 };
    let raf = 0,
      visible = true,
      lastMove = 0;
    const frame = (now) => {
      let mx = m.x,
        my = m.y;
      if (idle && !reduced && now - lastMove > 2e3) {
        const r = root.getBoundingClientRect();
        m.t += 0.006;
        mx = r.width * (0.5 + 0.45 * Math.sin(m.t * 2.1));
        my = r.height * (0.5 + 0.32 * Math.sin(m.t * 3.3));
      } else if (!m.on) {
        mx = -9999;
        my = -9999;
      }
      const k = 1 - Math.pow(smoothing, 1);
      for (const l of letters) {
        const dx = l.cx - mx,
          dy = (l.cy - my) * 1.4;
        const d = Math.sqrt(dx * dx + dy * dy);
        const target = Math.pow(Math.max(0, 1 - d / radius), falloff);
        const nv = l.v + (target - l.v) * k;
        if (Math.abs(nv - l.v) > 5e-4) {
          l.v = nv;
          apply(l);
        }
      }
      if (visible) raf = requestAnimationFrame(frame);
    };
    const onMove = (e) => {
      const r = root.getBoundingClientRect();
      m.x = e.clientX - r.left;
      m.y = e.clientY - r.top;
      m.on = true;
      lastMove = performance.now();
    };
    const onLeave = () => {
      m.on = false;
    };
    const ro = new ResizeObserver(() => layout());
    ro.observe(root);
    layout(); // re-measure once the variable font has arrived
    const fontSet = document.fonts;
    const relayout = () => {
      if (fontSet)
        fontSet
          .load("400 40px '" + font + "'")
          .then(() => layout())
          .catch(() => {});
    };
    relayout();
    if (fontSet) fontSet.load("400 40px 'Roboto Flex Variable'").then(relayout, () => {});
    if (fontSet) fontSet.addEventListener("loadingdone", layout);
    const io = new IntersectionObserver(([en]) => {
      const v = en.isIntersecting;
      if (v && !visible) {
        visible = true;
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
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      if (fontSet) fontSet.removeEventListener("loadingdone", layout);
    };
  }, [
    text,
    font,
    color,
    accent,
    align,
    fit,
    fontSize,
    lineHeight,
    tracking,
    uppercase,
    minWeight,
    maxWeight,
    minWidth,
    maxWidth,
    radius,
    falloff,
    smoothing,
    italic,
    idle,
  ]);
  return /*#__PURE__*/ _jsx("div", {
    ref: rootRef,
    style: {
      position: "relative",
      overflow: "hidden",
      background,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      ...style,
    },
    children: /*#__PURE__*/ _jsx("div", {
      ref: textRef,
      "aria-label": text,
      style: {
        fontFamily: "'" + font + " Variable', system-ui, sans-serif",
        color,
        textAlign: align,
        letterSpacing: tracking + "em",
        width: "100%",
        userSelect: "none",
      },
    }),
  });
}
TextPressure.defaultProps = { width: 1e3, height: 420 };
addPropertyControls(TextPressure, {
  text: { type: ControlType.String, title: "Text", defaultValue: "HI, I'M\nASHUTOSH", displayTextArea: true },
  font: {
    type: ControlType.Enum,
    title: "Font",
    options: Object.keys(FONTS),
    defaultValue: "Roboto Flex",
    description: "Variable Google fonts with width and weight axes.",
  },
  uppercase: { type: ControlType.Boolean, title: "Uppercase", defaultValue: true, enabledTitle: "Yes", disabledTitle: "No" },
  color: { type: ControlType.Color, title: "Text", defaultValue: "#EDE8E1" },
  accent: { type: ControlType.Color, title: "Pressed", defaultValue: "#C6F432" },
  background: { type: ControlType.Color, title: "Ground", defaultValue: "#0B0C0E" },
  align: {
    type: ControlType.Enum,
    title: "Align",
    options: ["left", "center", "right"],
    optionTitles: ["Left", "Center", "Right"],
    displaySegmentedControl: true,
    defaultValue: "left",
  },
  fit: {
    type: ControlType.Enum,
    title: "Fit",
    options: ["uniform", "lines", "off"],
    optionTitles: ["Width", "Per line", "Off"],
    displaySegmentedControl: true,
    defaultValue: "uniform",
  },
  fontSize: {
    type: ControlType.Number,
    title: "Size",
    min: 12,
    max: 400,
    step: 1,
    unit: "px",
    defaultValue: 120,
    hidden: (p) => p.fit !== "off",
  },
  lineHeight: { type: ControlType.Number, title: "Line height", min: 0.7, max: 1.6, step: 0.01, defaultValue: 0.92 },
  tracking: { type: ControlType.Number, title: "Tracking", min: -0.1, max: 0.2, step: 0.005, defaultValue: -0.01 },
  minWeight: { type: ControlType.Number, title: "Rest weight", min: 100, max: 1e3, step: 10, defaultValue: 150 },
  maxWeight: { type: ControlType.Number, title: "Press weight", min: 100, max: 1e3, step: 10, defaultValue: 900 },
  minWidth: { type: ControlType.Number, title: "Rest width", min: 25, max: 151, step: 1, defaultValue: 40 },
  maxWidth: { type: ControlType.Number, title: "Press width", min: 25, max: 151, step: 1, defaultValue: 140 },
  radius: { type: ControlType.Number, title: "Radius", min: 40, max: 800, step: 10, unit: "px", defaultValue: 260 },
  falloff: {
    type: ControlType.Number,
    title: "Falloff",
    min: 0.3,
    max: 4,
    step: 0.05,
    defaultValue: 1.6,
    description: "Higher keeps the swell tight around the cursor.",
  },
  smoothing: { type: ControlType.Number, title: "Smoothing", min: 0, max: 0.97, step: 0.01, defaultValue: 0.84 },
  italic: {
    type: ControlType.Boolean,
    title: "Lean",
    defaultValue: false,
    enabledTitle: "On",
    disabledTitle: "Off",
    description: "Slants pressed letters (Roboto Flex only).",
  },
  idle: { type: ControlType.Boolean, title: "Idle sweep", defaultValue: true, enabledTitle: "On", disabledTitle: "Off" },
});
export const __FramerMetadata__ = {
  exports: {
    default: { type: "reactComponent", name: "TextPressure", slots: [], annotations: { framerContractVersion: "1" } },
    __FramerMetadata__: { type: "variable" },
  },
};
