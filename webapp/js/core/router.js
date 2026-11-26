import { renderHome } from "../screens/home.js";
import { renderFavorites } from "../screens/favorites.js";
import { renderWardrobe } from "../screens/wardrobe/index.js";
import { renderProfile } from "../screens/profile/index.js";

// Keys match data-label on the tabbar buttons
const SCREENS = {
  "Главная": renderHome,
  "Гардероб": renderWardrobe,
  "Любимые": renderFavorites,
  "Профиль": renderProfile,
};

export function showScreen(label) {
  const render = SCREENS[label];
  if (render) render();
}
