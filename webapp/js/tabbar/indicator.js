import { EDGE_GAP, INDICATOR_HEIGHT, PILL_OUT, PILL_EXTRA_W, SCALE_TRANSITION } from "./config.js";

const STRETCH_MAX = 12;    // max horizontal stretch of the whole panel, px
const STRETCH_RANGE = 80;  // finger overshoot (px) at which the stretch reaches ~76% of max

// The pill itself also pokes out a little past the panel edge when pulled sideways past the outermost tab
const OUT_MAX = 6;         // max px the pill goes beyond the edge
const OUT_RANGE = 80;      // finger overshoot (px) at which it reaches ~76% of max

// Pulling the pill vertically (rubber band). The panel does NOT stretch for this.
const LIFT_UP = 7;         // max px the pill goes up
const LIFT_DOWN = 6;       // max px the pill goes down (0 = only up)
const LIFT_RANGE = 90;     // finger travel (px) at which the lift reaches ~76% of max

// Sliding pill behind the active tab. Position is driven by the --x CSS variable.
// The whole panel swells while pressed, so every viewport->local conversion divides by that scale.
export function createIndicator(panel, tabs) {
  if (getComputedStyle(panel).position === "static") {
    panel.style.position = "relative";
  }

  const el = document.createElement("div");
  el.className = "tabbar-indicator";
  panel.insertBefore(el, panel.firstChild);

  const indicator = {
    el,
    panel,
    width: 0,
    height: 0,
    stretch: 0, // signed: > 0 stretched to the right, < 0 to the left
    lift: 0,    // > 0 = pill pulled up, < 0 = pushed down (px)

    // dy: finger travel from the anchor point (client px, negative = up) -> rubber-band lift of the pill (CSS var --lift)
    setLift(dy) {
      const l = dy < 0
        ? LIFT_UP * Math.tanh(-dy / LIFT_RANGE)
        : -LIFT_DOWN * Math.tanh(dy / LIFT_RANGE);
      this.lift = l;
      this.panel.style.setProperty("--lift", l.toFixed(2) + "px");
    },

    // Stretches the whole panel horizontally by |s| px (CSS vars --sx / --stx); the opposite edge stays put
    setStretch(s) {
      this.stretch = s;
      const w = this.panel.offsetWidth || 1;
      this.panel.style.setProperty("--sx", (1 + Math.abs(s) / w).toFixed(4));
      this.panel.style.setProperty("--stx", s.toFixed(2) + "px");
    },

    // Current on-screen scale of the panel (1 at rest, --tabbar-grow while pressed)
    scale() {
      return this.panel.getBoundingClientRect().width / this.panel.offsetWidth || 1;
    },

    // Fixed size based on the widest tab, plus the pressed-state growth factors
    measure() {
      const s = this.scale();
      this.width = Math.max(...tabs.map(btn => btn.getBoundingClientRect().width / s));
      this.height = INDICATOR_HEIGHT;
      el.style.width = this.width + "px";
      el.style.height = this.height + "px";

      // The pill is a child of the panel, so the panel's swell multiplies its own growth.
      // Target on-screen height = panel height * grow + PILL_OUT px on each side.
      const grow = parseFloat(getComputedStyle(this.panel).getPropertyValue("--tabbar-grow")) || 1;
      el.style.setProperty("--gx", ((this.width + PILL_EXTRA_W / grow) / this.width).toFixed(3));
      el.style.setProperty("--gy", ((this.panel.offsetHeight + (2 * PILL_OUT) / grow) / this.height).toFixed(3));
    },

    // Disables only the translate animation; scale stays smooth
    setInstant(instant) {
      el.style.transition = instant ? "translate 0s, " + SCALE_TRANSITION : "";
    },

    // Viewport X -> panel-local X (undoes the panel's current swell)
    toLocalX(clientX) {
      const r = this.panel.getBoundingClientRect();
      const s = r.width / this.panel.offsetWidth || 1;
      return (clientX - r.left) / s - this.panel.clientLeft;
    },

    clampX(x) {
      const max = this.panel.clientWidth - this.width - EDGE_GAP;
      return Math.min(Math.max(x, EDGE_GAP), max);
    },

    // Center the pill on a viewport X coordinate.
    // Past the clamp (pill on the outermost tab) the whole panel stretches like a rubber band.
    // The pill is a child of the panel, so it is stretched together with it; on top of that it pokes out by `out`.
    moveToX(clientX) {
      const raw = this.toLocalX(clientX) - this.width / 2;
      const x = this.clampX(raw);
      const over = raw - x; // > 0 past the right edge, < 0 past the left edge
      const s = STRETCH_MAX * Math.tanh(over / STRETCH_RANGE);
      this.setStretch(s);
      const out = OUT_MAX * Math.tanh(over / OUT_RANGE);
      el.style.setProperty("--x", (x + out) + "px");
    },

    moveToButton(btn, instant = false) {
      if (!btn) return;
      this.setInstant(instant);
      const r = btn.getBoundingClientRect();
      const centerX = this.toLocalX(r.left + r.width / 2);
      el.style.setProperty("--x", this.clampX(centerX - this.width / 2) + "px");
      if (instant) {
        void el.offsetWidth; // flush styles so the jump isn't animated
        this.setInstant(false);
      }
    },
  };

  indicator.measure();
  return indicator;
}