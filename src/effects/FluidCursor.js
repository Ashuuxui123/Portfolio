import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useRef } from "react";
import { addPropertyControls, ControlType, RenderTarget } from "./framer.js";
/**
 * Fluid Cursor: the cursor stirs coloured ink through a real-time fluid simulation.
 * Smoke-like swirls curl, fold and slowly fade. WebGL, no dependencies.
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 */ export default function FluidCursor(props) {
  const {
    colorA,
    colorB,
    colorC,
    background,
    transparent,
    intensity,
    radius,
    force,
    curl,
    dissipation,
    velocityDissipation,
    pressureSteps,
    resolution,
    autoplay,
    shading,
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
    let {
      colorA,
      colorB,
      colorC,
      background,
      transparent,
      intensity,
      radius,
      force,
      curl,
      dissipation,
      velocityDissipation,
      pressureSteps,
      autoplay,
      shading,
    } = live.current;
    const sync = () => {
      ({
        colorA,
        colorB,
        colorC,
        background,
        transparent,
        intensity,
        radius,
        force,
        curl,
        dissipation,
        velocityDissipation,
        pressureSteps,
        autoplay,
        shading,
      } = live.current);
    };
    const onCanvas = RenderTarget.current() === RenderTarget.canvas;
    const reduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const params = { alpha: true, premultipliedAlpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false };
    let gl = cvs.getContext("webgl2", params);
    const isGL2 = !!gl;
    if (!gl) gl = cvs.getContext("webgl", params);
    if (!gl) return;
    let halfType,
      internal,
      linear = true;
    if (isGL2) {
      gl.getExtension("EXT_color_buffer_float");
      linear = !!gl.getExtension("OES_texture_float_linear") || true;
      halfType = gl.HALF_FLOAT;
      internal = gl.RGBA16F;
    } else {
      const hf = gl.getExtension("OES_texture_half_float");
      linear = !!gl.getExtension("OES_texture_half_float_linear");
      if (!hf) return;
      halfType = hf.HALF_FLOAT_OES;
      internal = gl.RGBA;
    }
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
    let palette = [],
      bg = [];
    const readColors = () => {
      palette = [rgb(colorA, [0.1, 0.8, 0.7]), rgb(colorB, [0.24, 0.42, 1]), rgb(colorC, [0.78, 0.96, 0.2])];
      bg = rgb(background, [0.02, 0.06, 0.06]);
    };
    readColors(); // ---------- shaders ----------
    const baseVS = [
      "precision highp float; attribute vec2 aPos; uniform vec2 texel;",
      "varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;",
      "void main(){ vUv = aPos*0.5+0.5; vL = vUv - vec2(texel.x,0.0); vR = vUv + vec2(texel.x,0.0);",
      " vT = vUv + vec2(0.0,texel.y); vB = vUv - vec2(0.0,texel.y); gl_Position = vec4(aPos,0.0,1.0); }",
    ].join("\n");
    const head =
      "precision highp float; precision highp sampler2D; varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;\n";
    const FS = {
      splat:
        head +
        "uniform sampler2D uTarget; uniform float aspect; uniform vec3 color; uniform vec2 point; uniform float radius;" +
        "void main(){ vec2 p = vUv - point; p.x *= aspect; vec3 s = exp(-dot(p,p)/radius) * color; gl_FragColor = vec4(texture2D(uTarget, vUv).xyz + s, 1.0); }",
      advect:
        head +
        "uniform sampler2D uVelocity; uniform sampler2D uSource; uniform vec2 texel; uniform float dt; uniform float dissipation;" +
        "void main(){ vec2 c = vUv - dt * texture2D(uVelocity, vUv).xy * texel; gl_FragColor = texture2D(uSource, c) / (1.0 + dissipation * dt); }",
      divergence:
        head +
        "uniform sampler2D uVelocity;" +
        "void main(){ float L = texture2D(uVelocity, vL).x; float R = texture2D(uVelocity, vR).x; float T = texture2D(uVelocity, vT).y; float B = texture2D(uVelocity, vB).y;" +
        " vec2 C = texture2D(uVelocity, vUv).xy; if(vL.x<0.0){L=-C.x;} if(vR.x>1.0){R=-C.x;} if(vT.y>1.0){T=-C.y;} if(vB.y<0.0){B=-C.y;}" +
        " gl_FragColor = vec4(0.5*(R-L+T-B), 0.0, 0.0, 1.0); }",
      curl:
        head +
        "uniform sampler2D uVelocity;" +
        "void main(){ float L = texture2D(uVelocity, vL).y; float R = texture2D(uVelocity, vR).y; float T = texture2D(uVelocity, vT).x; float B = texture2D(uVelocity, vB).x;" +
        " gl_FragColor = vec4(0.5*(R-L-T+B), 0.0, 0.0, 1.0); }",
      vorticity:
        head +
        "uniform sampler2D uVelocity; uniform sampler2D uCurl; uniform float curl; uniform float dt;" +
        "void main(){ float L = texture2D(uCurl, vL).x; float R = texture2D(uCurl, vR).x; float T = texture2D(uCurl, vT).x; float B = texture2D(uCurl, vB).x; float C = texture2D(uCurl, vUv).x;" +
        " vec2 f = 0.5*vec2(abs(T)-abs(B), abs(R)-abs(L)); f /= length(f) + 0.0001; f *= curl * C; f.y *= -1.0;" +
        " vec2 v = texture2D(uVelocity, vUv).xy + f*dt; v = clamp(v, -1000.0, 1000.0); gl_FragColor = vec4(v, 0.0, 1.0); }",
      pressure:
        head +
        "uniform sampler2D uPressure; uniform sampler2D uDivergence;" +
        "void main(){ float L = texture2D(uPressure, vL).x; float R = texture2D(uPressure, vR).x; float T = texture2D(uPressure, vT).x; float B = texture2D(uPressure, vB).x;" +
        " float d = texture2D(uDivergence, vUv).x; gl_FragColor = vec4((L+R+B+T-d)*0.25, 0.0, 0.0, 1.0); }",
      gradient:
        head +
        "uniform sampler2D uPressure; uniform sampler2D uVelocity;" +
        "void main(){ float L = texture2D(uPressure, vL).x; float R = texture2D(uPressure, vR).x; float T = texture2D(uPressure, vT).x; float B = texture2D(uPressure, vB).x;" +
        " vec2 v = texture2D(uVelocity, vUv).xy - vec2(R-L, T-B); gl_FragColor = vec4(v, 0.0, 1.0); }",
      clear: head + "uniform sampler2D uTexture; uniform float value; void main(){ gl_FragColor = value * texture2D(uTexture, vUv); }",
      display:
        head +
        "uniform sampler2D uTexture; uniform vec3 bg; uniform float bgA; uniform float shading; uniform vec2 texel;" +
        "void main(){ vec3 c = texture2D(uTexture, vUv).rgb;" +
        " float l = length(texture2D(uTexture, vL).rgb); float r = length(texture2D(uTexture, vR).rgb); float t = length(texture2D(uTexture, vT).rgb); float b = length(texture2D(uTexture, vB).rgb);" +
        " vec3 n = normalize(vec3(l-r, t-b, length(texel)*40.0)); float diff = clamp(dot(n, normalize(vec3(-0.4,0.6,1.0))) + 0.6, 0.6, 1.25);" +
        " c *= mix(1.0, diff, shading); float a = clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0);" +
        " vec3 col = bg*(1.0 - a*0.85) + c; col = col / (1.0 + col*0.18);" +
        " float outA = max(bgA, a); gl_FragColor = vec4(bgA > 0.5 ? col : c / max(a, 0.001), outA); }",
    };
    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const vsh = compile(gl.VERTEX_SHADER, baseVS);
    const progs = {};
    for (const k in FS) {
      const p = gl.createProgram();
      gl.attachShader(p, vsh);
      gl.attachShader(p, compile(gl.FRAGMENT_SHADER, FS[k]));
      gl.bindAttribLocation(p, 0, "aPos");
      gl.linkProgram(p);
      const u = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) {
        const name = gl.getActiveUniform(p, i).name;
        u[name] = gl.getUniformLocation(p, name);
      }
      progs[k] = { p, u };
    }
    const vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), gl.STATIC_DRAW);
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(0);
    const makeFBO = (w, h) => {
      gl.activeTexture(gl.TEXTURE0);
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      const f = linear ? gl.LINEAR : gl.NEAREST;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, gl.RGBA, halfType, null);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return {
        tex,
        fb,
        w,
        h,
        attach: (i) => {
          gl.activeTexture(gl.TEXTURE0 + i);
          gl.bindTexture(gl.TEXTURE_2D, tex);
          return i;
        },
      };
    };
    const double = (w, h) => {
      let a = makeFBO(w, h),
        b = makeFBO(w, h);
      return {
        get read() {
          return a;
        },
        get write() {
          return b;
        },
        swap() {
          const t = a;
          a = b;
          b = t;
        },
        w,
        h,
      };
    };
    const blit = (target) => {
      if (target) {
        gl.viewport(0, 0, target.w, target.h);
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb);
      } else {
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    };
    const use = (k) => {
      gl.useProgram(progs[k].p);
      return progs[k].u;
    };
    let dye, vel, divg, curlF, pres;
    let W = 0,
      H = 0,
      raf = 0,
      visible = true,
      last = performance.now();
    const simSize = (res) => {
      const a = W / Math.max(1, H);
      return a >= 1 ? [Math.round(res * a), res] : [res, Math.round(res / a)];
    };
    const init = () => {
      const [sw, sh] = simSize(Math.round(64 + resolution * 1.6));
      const [dw, dh] = simSize(Math.round(256 + resolution * 6));
      vel = double(sw, sh);
      divg = makeFBO(sw, sh);
      curlF = makeFBO(sw, sh);
      pres = double(sw, sh);
      dye = double(dw, dh);
    };
    const resize = () => {
      const r = root.getBoundingClientRect(),
        dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(r.width * dpr)),
        h = Math.max(1, Math.round(r.height * dpr));
      if (w === W && h === H) return;
      W = cvs.width = w;
      H = cvs.height = h;
      init();
    };
    const splat = (x, y, dx, dy, color, rad = radius) => {
      let u = use("splat");
      gl.uniform1i(u.uTarget, vel.read.attach(0));
      gl.uniform1f(u.aspect, W / H);
      gl.uniform2f(u.point, x, y);
      gl.uniform3f(u.color, dx, dy, 0);
      gl.uniform1f(u.radius, (rad / 100) * (W / H > 1 ? W / H : 1));
      blit(vel.write);
      vel.swap();
      gl.uniform1i(u.uTarget, dye.read.attach(0));
      gl.uniform3f(u.color, color[0], color[1], color[2]);
      blit(dye.write);
      dye.swap();
    };
    let hue = 0;
    const pickColor = () => {
      hue = (hue + 0.004) % 3;
      const i = Math.floor(hue),
        f = hue - i,
        a = palette[i],
        b = palette[(i + 1) % 3];
      const k = 0.15 * intensity;
      return [(a[0] + (b[0] - a[0]) * f) * k, (a[1] + (b[1] - a[1]) * f) * k, (a[2] + (b[2] - a[2]) * f) * k];
    };
    const step = (dt) => {
      const tx = 1 / vel.w,
        ty = 1 / vel.h;
      let u = use("curl");
      gl.uniform2f(u.texel, tx, ty);
      gl.uniform1i(u.uVelocity, vel.read.attach(0));
      blit(curlF);
      u = use("vorticity");
      gl.uniform2f(u.texel, tx, ty);
      gl.uniform1i(u.uVelocity, vel.read.attach(0));
      gl.uniform1i(u.uCurl, curlF.attach(1));
      gl.uniform1f(u.curl, curl);
      gl.uniform1f(u.dt, dt);
      blit(vel.write);
      vel.swap();
      u = use("divergence");
      gl.uniform2f(u.texel, tx, ty);
      gl.uniform1i(u.uVelocity, vel.read.attach(0));
      blit(divg);
      u = use("clear");
      gl.uniform1i(u.uTexture, pres.read.attach(0));
      gl.uniform1f(u.value, 0.8);
      blit(pres.write);
      pres.swap();
      u = use("pressure");
      gl.uniform2f(u.texel, tx, ty);
      gl.uniform1i(u.uDivergence, divg.attach(0));
      for (let i = 0; i < pressureSteps; i++) {
        gl.uniform1i(u.uPressure, pres.read.attach(1));
        blit(pres.write);
        pres.swap();
      }
      u = use("gradient");
      gl.uniform2f(u.texel, tx, ty);
      gl.uniform1i(u.uPressure, pres.read.attach(0));
      gl.uniform1i(u.uVelocity, vel.read.attach(1));
      blit(vel.write);
      vel.swap();
      u = use("advect");
      gl.uniform2f(u.texel, tx, ty);
      gl.uniform1i(u.uVelocity, vel.read.attach(0));
      gl.uniform1i(u.uSource, vel.read.attach(0));
      gl.uniform1f(u.dt, dt);
      gl.uniform1f(u.dissipation, velocityDissipation);
      blit(vel.write);
      vel.swap();
      gl.uniform1i(u.uVelocity, vel.read.attach(0));
      gl.uniform1i(u.uSource, dye.read.attach(1));
      gl.uniform1f(u.dissipation, dissipation);
      blit(dye.write);
      dye.swap();
    };
    const render = () => {
      const u = use("display");
      gl.uniform2f(u.texel, 1 / W, 1 / H);
      gl.uniform1i(u.uTexture, dye.read.attach(0));
      gl.uniform3f(u.bg, bg[0], bg[1], bg[2]);
      gl.uniform1f(u.bgA, transparent ? 0 : 1);
      gl.uniform1f(u.shading, shading);
      blit(null);
    };
    const ptr = { x: 0.5, y: 0.5, px: 0.5, py: 0.5, moved: false, lastMove: 0 };
    let tAuto = 0;
    const frame = (now) => {
      const dt = Math.min((now - last) / 1e3, 0.025);
      last = now;
      sync();
      readColors();
      resize();
      if (ptr.moved) {
        ptr.moved = false;
        const dx = (ptr.x - ptr.px) * force * 1e3,
          dy = (ptr.y - ptr.py) * force * 1e3;
        splat(ptr.x, ptr.y, (dx * W) / H, dy, pickColor());
        ptr.px = ptr.x;
        ptr.py = ptr.y;
      }
      if (autoplay && !reduced && now - ptr.lastMove > 1800) {
        const pos = (t) => [0.5 + Math.sin(t * 0.7) * 0.32 + Math.sin(t * 1.9) * 0.06, 0.5 + Math.cos(t * 0.53) * 0.28];
        const [ax, ay] = pos(tAuto);
        tAuto += dt;
        const [x, y] = pos(tAuto);
        const dx = (x - ax) * force * 1e3,
          dy = (y - ay) * force * 1e3;
        splat(
          x,
          y,
          (dx * W) / H,
          dy,
          pickColor().map((v) => v * 0.6),
        );
      }
      step(dt);
      render();
      if (!onCanvas && visible) raf = requestAnimationFrame(frame);
    };
    const onMove = (e) => {
      const r = root.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width,
        y = 1 - (e.clientY - r.top) / r.height;
      if (!ptr.lastMove || performance.now() - ptr.lastMove > 200) {
        ptr.px = x;
        ptr.py = y;
      }
      ptr.x = x;
      ptr.y = y;
      ptr.moved = true;
      ptr.lastMove = performance.now();
    };
    resize(); // seed a few swirls so it never starts empty
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      splat(
        0.5 + Math.cos(a) * 0.25,
        0.5 + Math.sin(a) * 0.2,
        -Math.sin(a) * 120 * force,
        Math.cos(a) * 120 * force,
        palette[i % 3].map((v) => v * 0.5 * intensity),
        radius * 2.5,
      );
    }
    const io = new IntersectionObserver(([en]) => {
      const v = en.isIntersecting;
      if (v && !visible) {
        visible = true;
        last = performance.now();
        raf = requestAnimationFrame(frame);
      } else visible = v;
    });
    io.observe(root);
    window.addEventListener("pointermove", onMove);
    if (onCanvas) {
      for (let i = 0; i < 40; i++) step(0.016);
      render();
    } else raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      cvs.remove();
    };
  }, [resolution]);
  return /*#__PURE__*/ _jsx("div", {
    ref: rootRef,
    style: { position: "relative", overflow: "hidden", background: transparent ? "transparent" : background, ...style },
  });
}
FluidCursor.defaultProps = { width: 1e3, height: 600 };
addPropertyControls(FluidCursor, {
  colorA: { type: ControlType.Color, title: "Ink 1", defaultValue: "#1FC8B4" },
  colorB: { type: ControlType.Color, title: "Ink 2", defaultValue: "#3D6BFF" },
  colorC: { type: ControlType.Color, title: "Ink 3", defaultValue: "#C6F432" },
  background: { type: ControlType.Color, title: "Ground", defaultValue: "#05100F", hidden: (p) => p.transparent },
  transparent: { type: ControlType.Boolean, title: "Transparent", defaultValue: false, enabledTitle: "Yes", disabledTitle: "No" },
  intensity: { type: ControlType.Number, title: "Ink amount", min: 0.1, max: 3, step: 0.05, defaultValue: 1 },
  radius: { type: ControlType.Number, title: "Brush", min: 0.05, max: 1.5, step: 0.01, defaultValue: 0.35 },
  force: { type: ControlType.Number, title: "Force", min: 0.5, max: 12, step: 0.1, defaultValue: 4.5 },
  curl: { type: ControlType.Number, title: "Swirl", min: 0, max: 60, step: 1, defaultValue: 28 },
  dissipation: {
    type: ControlType.Number,
    title: "Fade",
    min: 0,
    max: 4,
    step: 0.05,
    defaultValue: 0.6,
    description: "How quickly the ink disappears.",
  },
  velocityDissipation: {
    type: ControlType.Number,
    title: "Thickness",
    min: 0,
    max: 4,
    step: 0.05,
    defaultValue: 0.25,
    description: "Higher feels like honey, lower like smoke.",
  },
  shading: { type: ControlType.Number, title: "Relief", min: 0, max: 1, step: 0.05, defaultValue: 0.6 },
  autoplay: { type: ControlType.Boolean, title: "Idle swirl", defaultValue: true, enabledTitle: "On", disabledTitle: "Off" },
  resolution: { type: ControlType.Number, title: "Detail", min: 20, max: 160, step: 5, defaultValue: 80 },
  pressureSteps: { type: ControlType.Number, title: "Accuracy", min: 4, max: 40, step: 1, defaultValue: 18 },
});
export const __FramerMetadata__ = {
  exports: {
    default: {
      type: "reactComponent",
      name: "FluidCursor",
      slots: [],
      annotations: { framerSupportedLayoutHeight: "any", framerSupportedLayoutWidth: "any", framerContractVersion: "1" },
    },
    __FramerMetadata__: { type: "variable" },
  },
};
