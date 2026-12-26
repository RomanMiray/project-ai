export function revealInOrder(elements, { step = 32, duration = 300 } = {}) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  elements.forEach((element, index) => {
    element.animate?.(
      [
        { opacity: 0, translate: "0 -8px" },
        { opacity: 1, translate: "0 0" },
      ],
      {
        duration,
        delay: Math.min(index * step, 180),
        easing: "cubic-bezier(.22, 1, .36, 1)",
        fill: "backwards",
      },
    );
  });
}
