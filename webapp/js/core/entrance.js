export function revealInOrder(elements, { step = 60, duration = 480 } = {}) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  elements.forEach((element, index) => {
    element.animate?.(
      [
        { opacity: 0, translate: "0 -10px" },
        { opacity: 1, translate: "0 0" },
      ],
      {
        duration,
        delay: Math.min(index * step, 240),
        easing: "cubic-bezier(.25, .65, .25, 1)",
        fill: "backwards",
      },
    );
  });
}
