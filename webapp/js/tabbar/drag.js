import { ARM_DELAY } from "./config.js";
import { nearestTab, highlightTab } from "./helpers.js";

/* Drag flow:
   1. pointerdown: pill grows and slides to the pressed tab.
   2. After ARM_DELAY the pill is "armed"; the first move only sets the anchor.
   3. Further moves shift the pill by the pointer delta (no snapping).
      Past the outermost tab the panel stretches and the pill pokes out (see indicator.moveToX).
      Vertical movement only lifts the pill (indicator.setLift), the panel does not stretch.
   4. pointerup: stretch is released, pill snaps to the nearest tab and onCommit fires. */
export function initDrag({ tabbar, tabs, indicator, onCommit }) {
  let dragging = false;
  let armed = false;     // pill reached the tab, waiting for first move
  let anchored = false;  // pill now follows the pointer
  let hoveredTab = null;
  let armTimer = null;
  let baseCenter = 0;    // pill center (client X) when armed
  let anchorX = 0;       // pointer X at first move
  let anchorY = 0;       // pointer Y at first move
  let lastCenter = 0;

  function arm() {
    if (!dragging) return;
    armed = true;
    const r = indicator.el.getBoundingClientRect();
    baseCenter = r.left + r.width / 2;
    lastCenter = baseCenter;
  }

  function onPointerMove(e) {
    if (!dragging || !armed) return; // ignore while the pill is still travelling

    if (!anchored) {
      anchored = true;
      anchorX = e.clientX;
      anchorY = e.clientY;
      indicator.setInstant(true);
      return;
    }

    lastCenter = baseCenter + (e.clientX - anchorX);
    indicator.moveToX(lastCenter);
    indicator.setLift(e.clientY - anchorY);

    const nearest = nearestTab(tabs, lastCenter);
    if (nearest !== hoveredTab) {
      hoveredTab = nearest;
      highlightTab(tabs, nearest);
    }
  }

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    clearTimeout(armTimer);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", endDrag);
    window.removeEventListener("pointercancel", endDrag);
    document.body.style.userSelect = "";
    indicator.el.classList.remove("is-dragging");
    indicator.setStretch(0); // glass springs back (transition in CSS)
    indicator.setLift(0);

    // Without movement, keep the tab the pill traveled to
    const finalTab = anchored ? nearestTab(tabs, lastCenter) : hoveredTab;
    armed = false;
    anchored = false;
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
    armed = false;
    anchored = false;
    hoveredTab = target;
    highlightTab(tabs, target);
    document.body.style.userSelect = "none";

    indicator.el.classList.add("is-dragging");
    indicator.moveToButton(target);

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);

    armTimer = setTimeout(arm, ARM_DELAY);
  });
}