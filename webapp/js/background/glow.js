// Publishes pointer position as --mx / --my on the #glow element
export function initGlow() {
  const glow = document.getElementById("glow");
  if (!glow) return;
  window.addEventListener("pointermove", (e) => {
    glow.style.setProperty("--mx", e.clientX + "px");
    glow.style.setProperty("--my", e.clientY + "px");
  }, { passive: true });
}
