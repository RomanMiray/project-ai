import { drawNebulae } from "./nebula.js";
import { createStars, driftStar, starAlpha, drawStar } from "./stars.js";

export function initStarfield() {
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const canvas = document.createElement("canvas");
  canvas.id = "stars-canvas";
  document.body.prepend(canvas);
  const ctx = canvas.getContext("2d");

  // Nebulae live on an offscreen canvas and are copied in each frame
  const nebulaCanvas = document.createElement("canvas");
  const nebulaCtx = nebulaCanvas.getContext("2d");

  let stars = [];
  let w = 0, h = 0, dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    nebulaCanvas.width = canvas.width;
    nebulaCanvas.height = canvas.height;
    drawNebulae(nebulaCtx, nebulaCanvas.width, nebulaCanvas.height);
    stars = createStars(w, h);
  }

  let lastTimestamp = 0;

  function frame(timestamp) {
    const dt = lastTimestamp ? Math.min((timestamp - lastTimestamp) / 1000, 0.1) : 0;
    lastTimestamp = timestamp;

    // Nebulae in device pixels, then stars in CSS pixels
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(nebulaCanvas, 0, 0);
    ctx.restore();

    const t = timestamp / 1000;
    for (const s of stars) {
      if (!reduceMotion && dt) driftStar(s, dt, w, h);
      drawStar(ctx, s, starAlpha(s, t, reduceMotion));
    }

    requestAnimationFrame(frame);
  }

  window.addEventListener("resize", resize, { passive: true });
  resize();
  requestAnimationFrame(frame);
}
