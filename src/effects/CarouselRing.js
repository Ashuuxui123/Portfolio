import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useMemo, useRef } from "react";
import { addPropertyControls, ControlType, RenderTarget } from "./framer.js"; /**
 * Carousel Ring: photos stand on a slowly turning 3D ring. Drag or flick to spin it,
 * panels at the back dim into the dark. Pure CSS 3D, no dependencies.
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
export default function CarouselRing(props) {
  const {
    images,
    count,
    panelHeight,
    aspect,
    gap,
    tilt,
    perspective,
    autoSpeed,
    direction,
    dragPower,
    friction,
    radiusCorner,
    backDim,
    reflection,
    grayscale,
    hoverPause,
    background,
    style,
  } = props;
  const rootRef = useRef(null);
  const ringRef = useRef(null);
  const srcs = useMemo(() => {
    const list = (images || []).map((im) => (typeof im === "string" ? im : im?.src)).filter(Boolean);
    return list.length ? list : samplePhotos(Math.max(3, Math.round(count)));
  }, [images, count]);
  const n = srcs.length;
  useEffect(() => {
    const root = rootRef.current,
      ring = ringRef.current;
    if (!root || !ring) return;
    const onCanvas = RenderTarget.current() === RenderTarget.canvas;
    const reduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const panels = Array.from(ring.children);
    let angle = 0,
      vel = 0,
      raf = 0,
      visible = true,
      hovering = false,
      dragging = false;
    let lastX = 0,
      lastT = 0,
      H = 0,
      R = 0,
      pw = 0;
    const layout = () => {
      const r = root.getBoundingClientRect();
      H = r.height * panelHeight;
      pw = H * aspect;
      R = (pw + gap) / (2 * Math.tan(Math.PI / n));
      ring.style.transform = "translateZ(" + -R + "px) rotateX(" + -tilt + "deg)";
      panels.forEach((p, i) => {
        p.style.width = pw + "px";
        p.style.height = H + "px";
        p.style.marginLeft = -pw / 2 + "px";
        p.style.marginTop = -H / 2 + "px";
        p.dataset.base = String((i * 360) / n);
      });
      root.style.perspective = perspective + "px";
    };
    const draw = () => {
      panels.forEach((p, i) => {
        const a = (i * 360) / n + angle;
        p.style.transform = "rotateY(" + a + "deg) translateZ(" + R + "px)";
        const facing = Math.cos((a * Math.PI) / 180); // 1 front, -1 back
        const shade = 1 - backDim * (1 - (facing + 1) / 2);
        p.firstChild.style.filter = "brightness(" + shade.toFixed(3) + ")" + (grayscale ? " grayscale(1)" : "");
      });
    };
    const frame = (now) => {
      const dt = Math.min(0.05, (now - (lastT || now)) / 1e3);
      lastT = now;
      if (!dragging) {
        const auto = reduced || (hoverPause && hovering) ? 0 : autoSpeed * (direction === "right" ? 1 : -1);
        vel += (auto - vel) * (1 - Math.pow(friction, dt * 60));
      }
      angle += vel * dt;
      draw();
      if (visible) raf = requestAnimationFrame(frame);
    };
    let dragVel = 0;
    const down = (e) => {
      dragging = true;
      lastX = e.clientX;
      dragVel = 0;
      root.setPointerCapture(e.pointerId);
      root.style.cursor = "grabbing";
    };
    const move = (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      const deg = dx * dragPower * 0.25;
      angle += deg;
      dragVel = dragVel * 0.6 + deg * 60 * 0.4;
      vel = dragVel;
    };
    const up = () => {
      dragging = false;
      root.style.cursor = "grab";
    };
    const enter = () => (hovering = true),
      leave = () => {
        hovering = false;
        up();
      };
    const ro = new ResizeObserver(() => {
      layout();
      draw();
    });
    ro.observe(root);
    layout();
    draw();
    const io = new IntersectionObserver(([en]) => {
      const v = en.isIntersecting;
      if (v && !visible) {
        visible = true;
        lastT = 0;
        raf = requestAnimationFrame(frame);
      } else visible = v;
    });
    io.observe(root);
    if (!onCanvas) {
      root.addEventListener("pointerdown", down);
      root.addEventListener("pointermove", move);
      root.addEventListener("pointerup", up);
      root.addEventListener("pointercancel", up);
      root.addEventListener("pointerenter", enter);
      root.addEventListener("pointerleave", leave);
      raf = requestAnimationFrame(frame);
    }
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      root.removeEventListener("pointerdown", down);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerup", up);
      root.removeEventListener("pointercancel", up);
      root.removeEventListener("pointerenter", enter);
      root.removeEventListener("pointerleave", leave);
    };
  }, [srcs, panelHeight, aspect, gap, tilt, perspective, autoSpeed, direction, dragPower, friction, backDim, grayscale, hoverPause]);
  return /*#__PURE__*/ _jsx("div", {
    ref: rootRef,
    style: { position: "relative", overflow: "hidden", background, cursor: "grab", touchAction: "pan-y", userSelect: "none", ...style },
    children: /*#__PURE__*/ _jsx("div", {
      ref: ringRef,
      style: { position: "absolute", left: "50%", top: "50%", transformStyle: "preserve-3d" },
      children: srcs.map((src, i) =>
        /*#__PURE__*/ _jsx(
          "div",
          {
            style: { position: "absolute", left: 0, top: 0, transformStyle: "preserve-3d", backfaceVisibility: "visible" },
            children: /*#__PURE__*/ _jsx("div", {
              style: {
                width: "100%",
                height: "100%",
                borderRadius: radiusCorner,
                backgroundImage: "url(" + JSON.stringify(src) + ")",
                backgroundSize: "cover",
                backgroundPosition: "center",
                boxShadow: "0 0 0 1px rgba(255,255,255,.06) inset",
                WebkitBoxReflect: reflection ? "below 6px linear-gradient(transparent 55%, rgba(255,255,255,.22))" : undefined,
              },
            }),
          },
          i,
        ),
      ),
    }),
  });
}
CarouselRing.defaultProps = { width: 1e3, height: 520 };
addPropertyControls(CarouselRing, {
  images: {
    type: ControlType.Array,
    title: "Images",
    control: { type: ControlType.ResponsiveImage },
    description: "Leave empty to use generated sample photos.",
  },
  count: {
    type: ControlType.Number,
    title: "Samples",
    min: 3,
    max: 24,
    step: 1,
    defaultValue: 12,
    hidden: (p) => p.images && p.images.length > 0,
  },
  background: { type: ControlType.Color, title: "Ground", defaultValue: "#0B0C0E" },
  panelHeight: {
    type: ControlType.Number,
    title: "Height",
    min: 0.15,
    max: 0.9,
    step: 0.01,
    defaultValue: 0.42,
    description: "Panel height as a share of the frame.",
  },
  aspect: { type: ControlType.Number, title: "Aspect", min: 0.3, max: 1.6, step: 0.01, defaultValue: 0.62 },
  gap: { type: ControlType.Number, title: "Gap", min: 0, max: 80, step: 1, unit: "px", defaultValue: 6 },
  radiusCorner: { type: ControlType.Number, title: "Corners", min: 0, max: 40, step: 1, unit: "px", defaultValue: 2 },
  tilt: {
    type: ControlType.Number,
    title: "Tilt",
    min: -30,
    max: 30,
    step: 0.5,
    unit: "\xb0",
    defaultValue: 8,
    description: "Look down onto the ring (or up into it).",
  },
  perspective: { type: ControlType.Number, title: "Perspective", min: 300, max: 4e3, step: 50, unit: "px", defaultValue: 1400 },
  autoSpeed: { type: ControlType.Number, title: "Auto spin", min: 0, max: 60, step: 0.5, unit: "\xb0/s", defaultValue: 9 },
  direction: {
    type: ControlType.Enum,
    title: "Direction",
    options: ["left", "right"],
    optionTitles: ["Left", "Right"],
    displaySegmentedControl: true,
    defaultValue: "left",
  },
  hoverPause: { type: ControlType.Boolean, title: "Hover pause", defaultValue: false, enabledTitle: "On", disabledTitle: "Off" },
  dragPower: { type: ControlType.Number, title: "Drag", min: 0, max: 3, step: 0.05, defaultValue: 1 },
  friction: {
    type: ControlType.Number,
    title: "Glide",
    min: 0.8,
    max: 0.995,
    step: 0.005,
    defaultValue: 0.95,
    description: "How long a flick keeps spinning.",
  },
  backDim: { type: ControlType.Number, title: "Back dim", min: 0, max: 1, step: 0.01, defaultValue: 0.75 },
  grayscale: { type: ControlType.Boolean, title: "Mono", defaultValue: false, enabledTitle: "On", disabledTitle: "Off" },
  reflection: { type: ControlType.Boolean, title: "Reflection", defaultValue: true, enabledTitle: "On", disabledTitle: "Off" },
});
export const __FramerMetadata__ = {
  exports: {
    default: { type: "reactComponent", name: "CarouselRing", slots: [], annotations: { framerContractVersion: "1" } },
    __FramerMetadata__: { type: "variable" },
  },
};
