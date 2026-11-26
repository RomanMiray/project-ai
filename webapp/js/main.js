import { initTelegram } from "./core/telegram.js";
import { showScreen } from "./core/router.js";
import { applyTheme } from "./screens/profile/theme.js";
import { initStarfield } from "./background/starfield.js";
import { initGlow } from "./background/glow.js";
import { renderTabbar } from "./tabbar/tabbar-render.js";
import { initTabbar } from "./tabbar/index.js";

initTelegram();
applyTheme();
initStarfield();
showScreen("Главная");
renderTabbar();
initTabbar();
initGlow();
