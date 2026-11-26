import { createIcon } from "./create-icon.js";

const PROFILE_ICONS = {
  person: `<circle cx="12" cy="9" r="3.4"/><path d="M5 20c1.3-4 4.2-6 7-6s5.7 2 7 6"/>`,
  generations: `<rect x="4" y="4" width="12" height="12" rx="2.5"/><path d="M8 20h9a2.5 2.5 0 0 0 2.5-2.5V8.5"/>`,
  coins: `<ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v5a7 3 0 0 0 14 0V7"/><path d="M5 12v5a7 3 0 0 0 14 0v-5"/>`,
  history: `<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2.5"/>`,
  referral: `<circle cx="9" cy="8" r="3"/><path d="M3.3 19c.8-3 3-4.5 5.7-4.5s4.9 1.5 5.7 4.5"/><circle cx="17" cy="9" r="2.3"/><path d="M15.6 14.3c2 .4 3.2 1.8 3.8 3.8"/>`,
  promo: `<path d="M20 12.6 12.6 20a2 2 0 0 1-2.8 0L3.6 13.8a2 2 0 0 1-.6-1.4V6.8A2.8 2.8 0 0 1 5.8 4h5.6c.5 0 1 .2 1.4.6l6.6 6.6a2 2 0 0 1 .6 1.4z"/><circle cx="8.2" cy="8.2" r="1.2" fill="currentColor" stroke="none"/>`,
  help: `<circle cx="12" cy="12" r="9"/><path d="M9.3 9.3a2.7 2.7 0 0 1 5.2 1c0 1.8-2.5 2-2.5 3.6"/><circle cx="12" cy="17.2" r="0.1" fill="currentColor" stroke-width="1.8"/>`,
  support: `<path d="M4 13v-1a8 8 0 0 1 16 0v1"/><rect x="2.5" y="12.5" width="4" height="6" rx="1.5"/><rect x="17.5" y="12.5" width="4" height="6" rx="1.5"/><path d="M19.5 18.5v1a3 3 0 0 1-3 3h-3"/>`,
  theme: `<path d="M20 14.2A8 8 0 1 1 9.8 4a6.4 6.4 0 0 0 10.2 10.2z"/>`,
  fullscreen: `<path d="M8 4H4v4"/><path d="M16 4h4v4"/><path d="M8 20H4v-4"/><path d="M16 20h4v-4"/>`,
  chevron: `<path d="M9 6l6 6-6 6"/>`,
  close: `<path d="M6 6l12 12M18 6L6 18"/>`,
};

export const profileIcon = (name, extraClass) => createIcon(PROFILE_ICONS, name, extraClass);
