// Lens content: crisp clones of the tab buttons inside the indicator, colour fringes (chromatic
// aberration) and per-frame vars that cut the real buttons out under the pill.
//
// Chromatic aberration depends ONLY on position (never on speed):
//  - blue and red have their own strength and start point (see CA below)
//  - every icon and every label is treated as one object and shifted as a whole,
//    so a word doubles cleanly instead of smearing
//  - the shift depends on where the object's centre sits relative to the lens centre:
//    objects in the middle of the lens stay clean, towards the rim the shift grows smoothly
//  - BLUE copy goes outwards (to the rim), RED copy goes inwards (to the middle of the pill)

const CA = {
  // BLUE: appears early, a bit stronger
  blue: { edge: 3.4, deadZone: 0.06, curve: 1.1 },
  // RED: weaker and appears later
  red:  { edge: 2.1, deadZone: 0.24, curve: 1.3 },
  // BLUE for the text labels only (icons keep the "blue" settings above): appears earlier
  blueText: { edge: 3.4, deadZone: 0.0, curve: 0.9 },
};
// Only the red fringe of the round create button is scaled down (1 = same as everything else)
const CIRCLE_RED = 0.4;
// Start state of the fringe, visible from the first moment of the press, even in the middle of the lens:
// BLUE slightly below and to the left, RED slightly above and to the right (x / y in px).
// On top of that the copies move sideways with the pill. alpha = how visible they are in the middle of the
// lens; towards the rim they fade in to full strength.
const LABEL_CA = { x: 1.2, y: 1.2, alpha: 0.55 };  // text under the icons
const ICON_CA  = { x: 1.0, y: 1.0, alpha: 0.75 };  // tab icons (the round create button is not touched)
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

  const makeTrack = (cls, src) => {
    const track = document.createElement("div");
    track.className = `lens-track ${cls}`;
    track.append(...src.map(el => el.cloneNode(true)));
    return track;
  };

  // One colour layer: a full copy of the tab row whose icons/labels get shifted by applyCA()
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

    // each real button needs its own offsets for the cut-out mask (left and top in tab-row px)
    tabbar.querySelectorAll(":scope > .tabbar-btn").forEach((b) => {
      b.style.setProperty("--bx", b.offsetLeft + "px");
      b.style.setProperty("--bt", b.offsetTop + "px");
    });
    // inner height of the tab row (the cut-out's bottom edge)
    tabbar.style.setProperty("--th", tabbar.clientHeight + "px");

    // Centre of every icon / label in tab-row px (same order as the clones)
    const centers = src
      .flatMap(btn => [...btn.querySelectorAll(OBJ)])
      .map(el => el.closest(".tabbar-btn").offsetLeft + el.offsetLeft + el.offsetWidth / 2);

    layers = [];
    // Bottom -> top: blue, red, crisp main layer
    zoom.replaceChildren(makeLayer("b", src, centers), makeLayer("r", src, centers), makeTrack("lens-main", src));

    const zoomK = parseFloat(getComputedStyle(lens).getPropertyValue("--zoom")) || 1;
    const gx = parseFloat(indicatorEl.style.getPropertyValue("--gx")) || 1;
    halfW = (indicatorEl.offsetWidth * gx) / zoomK / 2;

    // top of the round button in tab-row px (its cut-out is a capsule, see CSS)
    const mainIcon = tabbar.querySelector(":scope > .tabbar-main .tabbar-icon-main");
    if (mainIcon) {
      const btn = mainIcon.closest(".tabbar-btn");
      tabbar.style.setProperty("--ct", (btn.offsetTop + mainIcon.offsetTop) + "px");
    }
  };

  // center: lens centre in tab-row px
  let center = 0;
  const applyCA = () => {
    for (const { color, items } of layers) {
      const sign = color === "b" ? 1 : -1; // blue outwards, red inwards
      for (const { el, cx, k, circle, label } of items) {
        const p = color === "b" ? (label ? CA.blueText : CA.blue) : CA.red;
        const d = fringe((cx - center) / halfW, p) * k;
        const base = label ? LABEL_CA : circle ? null : ICON_CA;
        if (base) {
          const near = Math.min(1, Math.abs(d) / p.edge);
          // icons reach full strength sooner than text, so the middle of the range does not get weaker
          const ramp = label ? near : Math.min(1, near * 3);
          // s: 0 in the middle of the lens, +-1 towards the rim (smooth, so both sides are symmetric)
          const s = Math.max(-1, Math.min(1, (cx - center) / halfW / 0.15));
          // bx: middle = -base.x (blue left / red right), right rim = +base.x, left rim = -base.x
          const bx = base.x * (s - 1 + Math.abs(s));
          const x = color === "b" ? d + bx : -(d + bx);
          const y = color === "b" ? base.y : -base.y;
          el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
          el.style.opacity = (base.alpha + (1 - base.alpha) * ramp).toFixed(2);
          continue;
        }
        const px = `${(sign * d).toFixed(2)}px`;
        el.style.transform = d ? `translateX(${px})` : "";
        // the round button's copies are masked in CSS so only the part outside the circle stays;
        // the mask has to know how far its copy was moved
        if (circle) el.style.setProperty("--dx", px);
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