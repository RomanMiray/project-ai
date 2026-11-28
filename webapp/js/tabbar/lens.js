// Lens content: crisp clones of the tab buttons inside the indicator, a "curl" near the ends of the pill,
// colour fringes (chromatic aberration) and per-frame vars that cut the real buttons out under the pill.
//
// The magnification itself is plain CSS (--zoom on .tabbar-lens). Nothing shrinks towards the rim.
// Instead, near the ends of the pill the content follows the rounded shape of the pill (see CURL):
//  - icons get a little taller (stretched vertically along the pill's shape)
//  - text curls slightly upwards: every letter rises and turns a bit, so the word bends like an arc
//
// Chromatic aberration depends ONLY on position (never on speed):
//  - blue and red have their own strength and start point (see CA below)
//  - an icon, or a whole label, gets ONE shift (all letters of a word share it), so a word doubles cleanly
//  - the shift depends on where the object sits in the lens: in the middle it stays clean,
//    towards the rim it grows smoothly
//  - BLUE copy goes outwards (to the rim), RED copy goes inwards (to the middle of the pill)
//
// Only flat 2D transforms are used ON PURPOSE: 3D transforms (perspective, rotateY) inside the layers that carry
// the SVG colour filter make the browser drop that filter, and the red / blue copies turn white.

// ---- curl along the pill's shape ----------------------------------------------------------------
const CURL = {
  start: 0.5,        // 0..1: share of the lens half-width where the curl begins (flat before that)
  curve: 2,          // 2 = smooth quadratic start; bigger = curl only right at the rim
  iconStretch: 0.18, // icons are this much taller right at the rim (0 = off)
  textLift: 4,       // px the outer letters rise right at the rim (0 = off); the turn of each letter follows from it
};

// ---- chromatic aberration -----------------------------------------------------------------------
const CA = {
  // BLUE: appears early, a bit stronger
  blue: { edge: 5.5, deadZone: 0.06, curve: 1.1 },
  // RED: weaker and appears later
  red:  { edge: 3.4, deadZone: 0.24, curve: 1.3 },
  // BLUE for the text labels only (icons keep the "blue" settings above): appears earlier
  blueText: { edge: 5.5, deadZone: 0.0, curve: 0.9 },
};
// Only the red fringe of the round create button is scaled down (1 = same as everything else)
const CIRCLE_RED = 0.4;
// Start state of the fringe, visible from the first moment of the press, even in the middle of the lens:
// BLUE slightly below and to the left, RED slightly above and to the right (x / y in px).
// On top of that the copies move sideways with the pill. alpha = how visible they are in the middle of the
// lens; towards the rim they fade in to full strength.
const LABEL_CA = { x: 1.5, y: 1.5, alpha: 0.65 };  // text under the icons
const ICON_CA  = { x: 1.3, y: 1.3, alpha: 0.85 };  // tab icons (the round create button is not touched)
// edge: px shift of an object whose centre sits at the rim of the lens
// deadZone: share of the half-width around the centre that stays clean (0..1)
// curve: > 1 = weak near the start, ramps up towards the rim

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

  // Inner wrapper gets the counter-scale (see CSS)
  const zoom = document.createElement("div");
  zoom.className = "lens-zoom";
  lens.appendChild(zoom);
  indicatorEl.appendChild(lens);

  const OBJ = ".tabbar-icon, .tabbar-label";

  // Labels of a clone are split into one inline-block span per letter, so the word can bend along the pill
  const splitLabels = (track) => {
    for (const label of track.querySelectorAll(".tabbar-label")) {
      const chars = [...label.textContent].map((c) => {
        const s = document.createElement("span");
        s.className = "ch";
        s.textContent = c === " " ? "\u00a0" : c;
        return s;
      });
      label.replaceChildren(...chars);
    }
  };

  const makeTrack = (cls, src) => {
    const track = document.createElement("div");
    track.className = `lens-track ${cls}`;
    track.append(...src.map(el => el.cloneNode(true)));
    splitLabels(track);
    return track;
  };

  // Every moving object of a clone (icons and letters) with its centre in tab-row px:
  // cx from the row's left edge, cy from the row's vertical centre;
  // gx: centre of the whole icon / whole label (the colour fringe is the same for all letters of a word)
  const collect = (track, color) => {
    const rowC = track.offsetHeight / 2;
    const pos = (el) => {
      const btn = el.closest(".tabbar-btn");
      return {
        x: btn.offsetLeft + el.offsetLeft + el.offsetWidth / 2,
        y: btn.offsetTop + el.offsetTop + el.offsetHeight / 2 - rowC,
      };
    };
    const items = [];
    for (const el of track.querySelectorAll(OBJ)) {
      const label = el.classList.contains("tabbar-label");
      const circle = el.classList.contains("tabbar-icon-main");
      const g = pos(el);
      const parts = label ? [...el.querySelectorAll(".ch")] : [el];
      for (const part of parts) {
        const p = label ? pos(part) : g;
        items.push({
          el: part,
          cx: p.x,
          gx: g.x,
          label,
          circle,
          k: color === "r" && circle ? CIRCLE_RED : 1,
        });
      }
    }
    return items;
  };

  let layers = [];
  let halfW = 50; // half of the visible lens width, in tab-row px
  const build = () => {
    const src = [...tabbar.children].filter(el => !el.classList.contains("tabbar-indicator"));

    // each real button needs its own offsets for the cut-out mask (left and top in tab-row px)
    tabbar.querySelectorAll(":scope > .tabbar-btn").forEach((b) => {
      b.style.setProperty("--bx", b.offsetLeft + "px");
      b.style.setProperty("--bt", b.offsetTop + "px");
    });
    // inner height of the tab row (the cut-out's bottom edge)
    tabbar.style.setProperty("--th", tabbar.clientHeight + "px");

    // top of the round button in tab-row px (its cut-out is a capsule, see CSS)
    const mainIcon = tabbar.querySelector(":scope > .tabbar-main .tabbar-icon-main");
    if (mainIcon) {
      const btn = mainIcon.closest(".tabbar-btn");
      tabbar.style.setProperty("--ct", (btn.offsetTop + mainIcon.offsetTop) + "px");
    }

    // Bottom -> top: blue, red, crisp main layer. The clones are measured after they are in the DOM.
    const tracks = [];
    const makeLayer = (color) => {
      const layer = document.createElement("div");
      layer.className = `lens-ca lens-ca-${color}`;
      const track = makeTrack("", src);
      layer.append(track);
      tracks.push({ color, track });
      return layer;
    };
    const layerB = makeLayer("b");
    const layerR = makeLayer("r");
    const mainTrack = makeTrack("lens-main", src);
    tracks.push({ color: "m", track: mainTrack });
    zoom.replaceChildren(layerB, layerR, mainTrack);
    layers = tracks.map(({ color, track }) => ({ color, items: collect(track, color) }));

    const zoomK = parseFloat(getComputedStyle(lens).getPropertyValue("--zoom")) || 1;
    const gx = parseFloat(indicatorEl.style.getPropertyValue("--gx")) || 1;
    halfW = (indicatorEl.offsetWidth * gx) / zoomK / 2; // half of the visible lens width in tab-row px
  };

  // center: lens centre in tab-row px
  let center = 0;
  const applyLens = () => {
    for (const { color, items } of layers) {
      const sign = color === "b" ? 1 : -1; // blue outwards, red inwards
      for (const { el, cx, gx, k, circle, label } of items) {
        const u = (cx - center) / halfW;  // own position in the lens, -1..1 = inside the window
        if (Math.abs(u) > 1.5) {          // far outside the lens: nothing to draw
          el.style.visibility = "hidden";
          continue;
        }
        el.style.visibility = "";

        // ---- curl: follow the rounded ends of the pill (flat in the middle, grows towards the rim)
        const g = Math.max(0, (Math.min(1, Math.abs(u)) - CURL.start) / (1 - CURL.start));
        const c = Math.pow(g, CURL.curve);
        let x = 0, y = 0, rot = 0, sy = 1;
        if (label) {
          // the letter rises along a curve; its turn follows the slope of that curve
          const dc = g > 0 ? CURL.curve * Math.pow(g, CURL.curve - 1) / (1 - CURL.start) : 0;
          y = -CURL.textLift * c;
          rot = Math.atan(-Math.sign(u) * CURL.textLift * dc / halfW) * 180 / Math.PI;
        } else if (!circle) {
          sy = 1 + CURL.iconStretch * c; // the round create button is left alone
        }

        // ---- chromatic aberration: decided per whole icon / whole label
        if (color !== "m") {
          const ug = (gx - center) / halfW;
          const p = color === "b" ? (label ? CA.blueText : CA.blue) : CA.red;
          const d = fringe(ug, p) * k;
          const base = label ? LABEL_CA : circle ? null : ICON_CA;
          if (base) {
            const near = Math.min(1, Math.abs(d) / p.edge);
            // icons reach full strength sooner than text, so the middle of the range does not get weaker
            const ramp = label ? near : Math.min(1, near * 3);
            // s: 0 in the middle of the lens, +-1 towards the rim (smooth, so both sides are symmetric)
            const s = Math.max(-1, Math.min(1, ug / 0.15));
            // bx: middle = -base.x (blue left / red right), right rim = +base.x, left rim = -base.x
            const bx = base.x * (s - 1 + Math.abs(s));
            x += color === "b" ? d + bx : -(d + bx);
            y += color === "b" ? base.y : -base.y;
            el.style.opacity = (base.alpha + (1 - base.alpha) * ramp).toFixed(2);
          } else {
            x += sign * d;
            // the round button's copies are masked in CSS so only the part outside the circle stays;
            // the mask has to know how far its copy was moved
            el.style.setProperty("--dx", (sign * d).toFixed(2) + "px");
          }
        }
        el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${rot.toFixed(2)}deg) scale(1, ${sy.toFixed(3)})`;
      }
    }
  };

  let raf = 0;
  const loop = () => {
    if (!indicatorEl.classList.contains("is-dragging")) {
      raf = 0;
      for (const p of ["--lx", "--ly", "--hl", "--hw"]) tabbar.style.removeProperty(p);
      return;
    }

    const r = indicatorEl.getBoundingClientRect();
    const tr = tabbar.getBoundingClientRect();
    const sc = tr.width / tabbar.offsetWidth || 1;
    const localCx = ((r.left + r.width / 2) - tr.left) / sc - tabbar.clientLeft;
    center = localCx;

    // how far the pill is lifted above the row's centre, in tab-row px (positive = up).
    // The lens content must stay under the real buttons, so the track is shifted by this much (see CSS).
    const scy = tr.height / tabbar.offsetHeight || 1;
    const lift = ((tr.top + tr.height / 2) - (r.top + r.height / 2)) / scy;
    tabbar.style.setProperty("--ly", lift.toFixed(2) + "px");

    // where the lens samples the tab row (the pill's unscaled left edge)
    tabbar.style.setProperty("--lx", (localCx - indicatorEl.offsetWidth / 2).toFixed(2) + "px");
    // the hole in the real buttons: the full, grown pill box
    tabbar.style.setProperty("--hl", (localCx - r.width / sc / 2).toFixed(2) + "px");
    tabbar.style.setProperty("--hw", (r.width / sc).toFixed(2) + "px");

    applyLens();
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
      if (!raf) loop(); else applyLens();
    });
  };
  new MutationObserver(onChange).observe(tabbar, {
    subtree: true,
    attributes: true,
    attributeFilter: ["class"],
  });
}