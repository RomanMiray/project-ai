const PALETTE = [
  [255, 95, 162],  // accent pink
  [120, 150, 255], // muted blue
  [170, 130, 255], // soft violet
];

// Faint colored blobs drawn once per resize (device pixels, no dpr transform)
export function drawNebulae(ctx, width, height) {
  ctx.clearRect(0, 0, width, height);

  const blobCount = 8 + Math.floor(Math.random() * 3);
  for (let i = 0; i < blobCount; i++) {
    const [r, g, b] = PALETTE[i % PALETTE.length];
    const cx = Math.random() * width;
    const cy = Math.random() * height;
    const radius = Math.min(width, height) * (0.3 + Math.random() * 0.4);

    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    grad.addColorStop(0, `rgba(${r},${g},${b},0.05)`);
    grad.addColorStop(0.45, `rgba(${r},${g},${b},0.022)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}
