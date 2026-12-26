import { initTelegram } from "./core/telegram.js";
import { showScreen } from "./core/router.js";
import { initStarfield } from "./background/starfield.js";
import { initGlow } from "./background/glow.js";
import { renderTabbar } from "./tabbar/tabbar-render.js";
import { initTabbar } from "./tabbar/index.js";

import { authenticate, beginLogin } from "./core/auth.js";
import { profileState } from "./screens/profile/state.js";

initTelegram();
initStarfield();
initGlow();

const content = document.getElementById("content");

function showLogin(message) {
  const title = document.createElement("h1");
  title.textContent = "Вход в Lumina";
  const status = document.createElement("p");
  status.setAttribute("role", "status");
  status.textContent = message;
  const button = document.createElement("button");
  button.className = "topup-btn";
  const inTelegram = Boolean(window.Telegram?.WebApp?.initData);
  button.textContent = inTelegram ? "Повторить вход" : "Войти через Telegram";
  button.onclick = async () => {
    button.disabled = true;
    try {
      if (inTelegram) await start();
      else await beginLogin();
    } catch (error) {
      status.textContent = error.message === "Сервис входа ещё не подключён."
        ? error.message : "Не удалось связаться с сервисом. Попробуйте ещё раз.";
    } finally {
      button.disabled = false;
    }
  };
  content.replaceChildren(title, status, button);
}

async function start() {
  content.innerHTML = `
    <div class="login-loading" role="status">
      <div class="login-orbit" aria-hidden="true">
        <div class="login-plane"></div>
      </div>
      <p>Входим в аккаунт…</p>
    </div>
  `;
  let user;
  try {
    user = await authenticate();
  } catch {
    showLogin("Не удалось подтвердить вход. Попробуйте ещё раз.");
    return;
  }
  if (!user) {
    showLogin("При первом входе мы создадим аккаунт с вашим именем и фото из Telegram.");
    return;
  }
  profileState.user = user;
  document.getElementById("tabbar").hidden = false;
  renderTabbar();
  initTabbar();
  if (new URLSearchParams(location.search).get("screen") === "profile") {
    document.querySelector('[data-label="Профиль"]').click();
  } else {
    showScreen("Главная");
  }
}

start();
