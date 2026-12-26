import { revealInOrder } from "./entrance.js";
import { renderHome } from "../screens/home.js";
import { renderFavorites } from "../screens/favorites.js";
import { renderGallery } from "../screens/gallery.js";
import { renderProfile } from "../screens/profile/index.js";

// Keys match data-label on the tabbar buttons
const SCREENS = {
  "Главная": renderHome,
  "Любимые": renderFavorites,
  "Галерея": renderGallery,
  "Профиль": renderProfile,
};

export function showScreen(label) {
  const render = SCREENS[label];
  if (!render) return;

  render();
  const content = document.getElementById("content");
  content.scrollTop = 0;
  revealInOrder(content.querySelectorAll(
    ".profile-header, .admin-entry, .balance-card, .profile-row, " +
    ".profile-section-title, .catalog-toolbar, .catalog-section .section-title, .empty-state"
  ));
}
