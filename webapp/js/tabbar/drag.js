import { FOLLOW_TAU } from "./config.js";
import { nearestTab, highlightTab } from "./helpers.js";

/* Drag flow:
   1. pointerdown: pill grows; its target is the pressed tab's centre.
   2. Every frame the pill eases towards (target + pointer delta), so it glides to the tab
      and follows the finger at the same time, no hold needed.
      Past the outermost tab the panel stretches and the pill pokes out (see indicator.moveToX).
      Vertical movement only lifts the pill (indicator.setLift).
   3. pointerup: stretch is released, pill snaps to the nearest tab and onCommit fires. */
export function initDrag({ tabbar, tabs, indicator, onCommit }) {
  let dragging = false;
  let hoveredTab = null;
  let downX = 0;
  let downY = 0;
  let startCenter = 0;   // centre (client X) of the pressed tab once the panel has finished swelling
  let targetCenter = 0;  // where the finger wants the pill
  let shownCenter = 0;   // eased position actually shown
  let raf = 0;
  let lastT = 0;

  function frame(t) {
    raf = 0;
    if (!dragging) return;
    const dt = Math.min(48, t - lastT || 16);
    lastT = t;
    const k = 1 - Math.exp(-dt / FOLLOW_TAU);
    shownCenter += (targetCenter - shownCenter) * k;
    indicator.moveToX(shownCenter);
    raf = requestAnimationFrame(frame);
  }

  function onPointerMove(e) {
    if (!dragging) return;
    targetCenter = startCenter + (e.clientX - downX);
    indicator.setLift(e.clientY - downY);

    const nearest = nearestTab(tabs, targetCenter);
    if (nearest !== hoveredTab) {
      hoveredTab = nearest;
      highlightTab(tabs, nearest);
    }
  }

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    cancelAnimationFrame(raf);
    raf = 0;
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", endDrag);
    window.removeEventListener("pointercancel", endDrag);
    document.body.style.userSelect = "";
    indicator.el.classList.remove("is-dragging");
    indicator.setStretch(0); // glass springs back (transition in CSS)
    indicator.setLift(0);

    const finalTab = nearestTab(tabs, targetCenter);
    indicator.setInstant(false);
    onCommit(finalTab);
  }

  tabbar.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".tabbar-main")) return;
    if (typeof e.button === "number" && e.button !== 0) return;

    // Pressed tab, or the nearest one if the press landed in a gap
    const pressed = e.target.closest(".tabbar-btn:not(.tabbar-main)");
    const target = pressed || nearestTab(tabs, e.clientX);

    dragging = true;
    hoveredTab = target;
    highlightTab(tabs, target);
    document.body.style.userSelect = "none";

    downX = e.clientX;
    downY = e.clientY;

    // The panel swells about its centre while pressed, so tabs drift outwards.
    // Aim at the tab's position AFTER the swell, so the pill ends exactly under it.
    const pr = tabbar.getBoundingClientRect();
    const tr = target.getBoundingClientRect();
    const grow = parseFloat(getComputedStyle(tabbar).getPropertyValue("--tabbar-grow")) || 1;
    const cur = indicator.scale();
    const panelC = pr.left + pr.width / 2;
    startCenter = panelC + ((tr.left + tr.width / 2) - panelC) * grow / cur;
    targetCenter = startCenter;

    // Start from where the pill is now and glide, instead of jumping
    const ir = indicator.el.getBoundingClientRect();
    shownCenter = ir.left + ir.width / 2;

    indicator.el.classList.add("is-dragging");
    indicator.setInstant(true); // JS easing replaces the CSS slide while pressed (scale stays animated)
    indicator.moveToX(shownCenter);

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);

    lastT = performance.now();
    raf = requestAnimationFrame(frame);
  });
}