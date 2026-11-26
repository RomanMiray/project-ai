import { createIcon } from "./create-icon.js";

const WARDROBE_ICONS = {
  person: `<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"/><path d="M4.5 20.5c1.4-4 4.2-6 7.5-6s6.1 2 7.5 6"/>`,
  top: `<path d="M9 3 5 6.5 7 9l1.5-1V20h7V8l1.5 1 2-2.5L15 3l-1.5 1.5h-3L9 3z"/>`,
  bottom: `<path d="M8 3h8l1 6-1.2 12h-3L12 11l-0.8 10h-3L7 9 8 3z"/>`,
  shoes: `<path d="M4 18v-4.5c1.6 0 2.4-.6 3-1.8.5-1 1.3-1.7 2.4-1.7.9 0 1.6.5 1.6 1.4 0 .8-.5 1.2-1 1.6 1.6.3 3.4 1.2 5 2.3.8.5 1.3.8 2 .8v2.4H4z"/>`,
  accessories: `<path d="M8 10V7a4 4 0 1 1 8 0v3"/><rect x="4.5" y="10" width="15" height="9.5" rx="2.5"/>`,
  arrow: `<path d="M9 6l6 6-6 6"/>`,
  question: `<circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.5 2.5 0 0 1 4.8 1c0 1.6-2.3 1.8-2.3 3.3"/><circle cx="12" cy="17" r="0.1" fill="currentColor" stroke="currentColor" stroke-width="1.8"/>`,
};

export const wardrobeIcon = (name, extraClass) => createIcon(WARDROBE_ICONS, name, extraClass);
