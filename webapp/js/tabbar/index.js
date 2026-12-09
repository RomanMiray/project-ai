import { showScreen } from "../core/router.js";
import { createIndicator } from "./indicator.js";
import { initDrag } from "./drag.js";
import { highlightTab } from "./helpers.js";
import { initLens } from "./lens.js";

export function initTabbar() {
  const tabbar = document.getElementById("tabbar");
  if (!tabbar) return;

  // The center "create" button is excluded from drag selection
  const tabs = [...tabbar.querySelectorAll(".tabbar-btn:not(.tabbar-main)")];
  if (!tabs.length) return;

  const indicator = createIndicator(tabbar, tabs);
  initLens(tabbar, indicator.el);

  // Pill + highlight (called after the press is fully released)
  function commitSelection(btn) {
    if (!btn) return;
    highlightTab(tabs, btn);
    indicator.moveToButton(btn);
  }

  // Screen switch (called right on pointerup, no waiting for the release animation)
  function selectScreen(btn) {
    if (!btn) return;
    showScreen(btn.dataset.label);
  }

  initDrag({ tabbar, tabs, indicator, onSelect: selectScreen, onCommit: commitSelection });

  // Keyboard activation (Enter/Space) fires click with detail === 0;
  // mouse/touch clicks are already handled by the drag logic.
  tabs.forEach(btn => {
    btn.addEventListener("click", (e) => {
      if (e.detail !== 0) return;
      commitSelection(btn);
      selectScreen(btn);
    });
  });

  const mainBtn = tabbar.querySelector(".tabbar-main");
  if (mainBtn) {
    mainBtn.addEventListener("click", () => console.log("Open create screen"));
  }

  const activeTab = () => tabs.find(b => b.classList.contains("active")) || tabs[0];

  highlightTab(tabs, activeTab());
  indicator.moveToButton(activeTab(), true);

  window.addEventListener("resize", () => {
    indicator.measure();
    indicator.moveToButton(activeTab(), true);
  }, { passive: true });
}