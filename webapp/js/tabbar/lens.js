// Lens content: crisp clones of the tab buttons inside the indicator, colour fringes (chromatic
// aberration) and per-frame vars that cut the real buttons out under the pill.
//
// Chromatic aberration depends on position; on top of that it gets a small boost while the pill
// glides to a tapped tab on its own (--glide from drag.js):
//  - blue and red have their own strength and start point (see CA below)
//  - every icon and every label is treated as one object and shifted as a whole
//  - objects in the middle of the lens stay clean, towards the rim the shift grows smoothly
//  - BLUE copy goes outwards (to the rim), RED copy goes inwards (to the middle of the pill)

const CA = {
  blue:     { edge: 3.4, deadZone: 0.06, curve: 1.1 },
  red:      { edge: 2.1, deadZone: 0.24, curve: 1.3 },
  blueText: { edge: 3.4, deadZone: 0.0,  curve: 0.9 },
};

// Chromatic aberration fades in / out instead of switching on in one frame (time constants, ms)
const CA_IN = 110;
const CA_OUT = 90;

// Extra CA while the pill glides to a tapped tab (not while dragged by the finger)
const GLIDE_BOOST = 0.6; // +60% at full glide
const GLIDE_TAU = 60;    // ms, smoothing of the boost

// Round create button: red fringe scale, base offset (px) and extra strength towards the rim
const CIRCLE_RED = 0.7;
const CIRCLE_CA = { x: 1.3, y: 1.3, k: 1.3 };

// Start state of the fringe, visible from the first moment of the press:
// BLUE slightly below and to the left, RED slightly above and to the right (x / y in px).
const LABEL_CA = { x: 1.2, y: 1.2, alpha: 0.55 };  // text under the icons
const ICON_CA  = { x: 1.0, y: 1.0, alpha: 0.75 };  // tab icons

// t: -1..1, object centre relative to the lens centre -> signed shift in px (outwards is positive)
const fringe = (t, p) => {
  const a = Math.min(1, Math.abs(t));
  const k = Math.max(0, (a - p.deadZone) / (1 - p.deadZone));
  return Math.sign(t) * p.edge * Math.pow(k, p.curve);
};

export function initLens(tabbar, indicatorEl) {
  const lens = document.createElement("div");
  lens.className = "tabbar-lens";
  lens.setAttribute("aria-hidden", "true");
  lens.inert = true;

  const zoom = document.createElement("div");
  zoom.className = "lens-zoom";
  lens.appendChild(zoom);
  indicatorEl.appendChild(lens);

  const OBJ = ".tabbar-icon, .tabbar-label";

  const makeTrack = (cls, src) => {
    const track = document.createElement("div");
    track.className = `lens-track ${cls}`;
    track.append(...src.map(el => el.cloneNode(true)));
    return track;
  };

  let layers = [];
  const makeLayer = (color, src, centers) => {
    const layer = document.createElement("div");
    layer.className = `lens-ca lens-ca-${color}`;
    const track = makeTrack("", src);
    layer.append(track);
    const items = [...track.querySelectorAll(OBJ)].map((el, i) => ({
      el,
      cx: centers[i],
      k: color === "r" && el.classList.contains("tabbar-icon-main") ? CIRCLE_RED : 1,
      circle: el.classList.contains("tabbar-icon-main"),
      label: el.classList.contains("tabbar-label"),
    }));
    layers.push({ color, items });
    return layer;
  };

  let halfW = 50; // half of the visible lens width, in tab-row px
  const build = () => {
    const src = [...tabbar.children].filter(el => !el.classList.contains("tabbar-indicator"));

    tabbar.querySelectorAll(":scope > .tabbar-btn").forEach((b) => {
      b.style.setProperty("--bx", b.offsetLeft + "px");
      b.style.setProperty("--bt", b.offsetTop + "px");
    });
    tabbar.style.setProperty("--th", tabbar.clientHeight + "px");

    const centers = src
      .flatMap(btn => [...btn.querySelectorAll(OBJ)])
      .map(el => el.closest(".tabbar-btn").offsetLeft + el.offsetLeft + el.offsetWidth / 2);

    layers = [];
    zoom.replaceChildren(makeLayer("b", src, centers), makeLayer("r", src, centers), makeTrack("lens-main", src));

    const zoomK = parseFloat(getComputedStyle(lens).getPropertyValue("--zoom")) || 1;
    const gx = parseFloat(indicatorEl.style.getPropertyValue("--gx")) || 1;
    halfW = (indicatorEl.offsetWidth * gx) / zoomK / 2;

    const mainIcon = tabbar.querySelector(":scope > .tabbar-main .tabbar-icon-main");
    if (mainIcon) {
      const btn = mainIcon.closest(".tabbar-btn");
      tabbar.style.setProperty("--ct", (btn.offsetTop + mainIcon.offsetTop) + "px");
    }
  };

  let center = 0;    // lens centre in tab-row px
  let strength = 0;  // 0..1, fade in / out of the whole effect
  let glideS = 0;    // 0..1, smoothed glide boost
  let str = 0;       // final multiplier used by applyCA
  let lastT = 0;

  const applyCA = () => {
    for (const { color, items } of layers) {
      const blue = color === "b";
      for (const { el, cx, k, circle, label } of items) {
        const p = blue ? (label ? CA.blueText : CA.blue) : CA.red;
        const t = (cx - center) / halfW;
        const d = fringe(t, p) * k * str;
        // s: 0 in the middle of the lens, +-1 towards the rim; side: middle = -1, rims = -1 / +1
        const s = Math.max(-1, Math.min(1, t / 0.15));
        const side = s - 1 + Math.abs(s);

        if (circle) {
          const dd = d * CIRCLE_CA.k;
          const bx = CIRCLE_CA.x * side * str;
          const x = blue ? dd + bx : -(dd + bx);
          const y = (blue ? CIRCLE_CA.y : -CIRCLE_CA.y) * str;
          el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
          // the mask keeps only the part outside the real circle, so it must know the shift
          el.style.setProperty("--dx", x.toFixed(2) + "px");
          el.style.setProperty("--dy", y.toFixed(2) + "px");
          continue;
        }

        const base = label ? LABEL_CA : ICON_CA;
        const near = Math.min(1, Math.abs(d) / p.edge);
        // icons reach full strength sooner than text
        const ramp = label ? near : Math.min(1, near * 3);
        const bx = base.x * side * str;
        const x = blue ? d + bx : -(d + bx);
        const y = (blue ? base.y : -base.y) * str;
        el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
        el.style.opacity = Math.min(1, (base.alpha + (1 - base.alpha) * ramp) * str).toFixed(2);
      }
    }
  };

  let raf = 0;
  const loop = (t = performance.now()) => {
    const on = indicatorEl.classList.contains("is-dragging");
    const dt = Math.min(48, lastT ? t - lastT : 16);
    lastT = t;
    strength += ((on ? 1 : 0) - strength) * (1 - Math.exp(-dt / (on ? CA_IN : CA_OUT)));
    const g = on ? (parseFloat(indicatorEl.style.getPropertyValue("--glide")) || 0) : 0;
    glideS += (g - glideS) * (1 - Math.exp(-dt / GLIDE_TAU));
    str = strength * (1 + GLIDE_BOOST * glideS);

    if (!on && strength < 0.02) {
      raf = 0;
      lastT = 0;
      strength = 0;
      glideS = 0;
      str = 0;
      for (const p of ["--lx", "--ly", "--hl", "--hw"]) tabbar.style.removeProperty(p);
      return;
    }

    const r = indicatorEl.getBoundingClientRect();
    const tr = tabbar.getBoundingClientRect();
    const sc = tr.width / tabbar.offsetWidth || 1;
    const localCx = ((r.left + r.width / 2) - tr.left) / sc - tabbar.clientLeft;
    center = localCx;

    const scy = tr.height / tabbar.offsetHeight || 1;
    const lift = ((tr.top + tr.height / 2) - (r.top + r.height / 2)) / scy;
    tabbar.style.setProperty("--ly", lift.toFixed(2) + "px");

    tabbar.style.setProperty("--lx", (localCx - indicatorEl.offsetWidth / 2).toFixed(2) + "px");
    tabbar.style.setProperty("--hl", (localCx - r.width / sc / 2).toFixed(2) + "px");
    tabbar.style.setProperty("--hw", (r.width / sc).toFixed(2) + "px");

    applyCA();
    raf = requestAnimationFrame(loop);
  };

  // Rebuild clones while dragging so the active-tab state stays current
  let queued = false;
  const onChange = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (!indicatorEl.classList.contains("is-dragging")) return;
      build();
      if (!raf) loop(); else applyCA();
    });
  };
  new MutationObserver(onChange).observe(tabbar, {
    subtree: true,
    attributes: true,
    attributeFilter: ["class"],
  });
}