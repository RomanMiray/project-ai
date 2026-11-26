// Builds an inline stroke SVG from a set of path markup
export function createIcon(set, name, extraClass = "") {
  return `<svg class="${extraClass}" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${set[name]}</svg>`;
}
