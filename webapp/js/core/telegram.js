function miniApp() {
  const telegram = window.Telegram?.WebApp;
  return telegram?.initData ? telegram : null;
}

export function isFullscreen() {
  const telegram = miniApp();
  return telegram ? Boolean(telegram.isFullscreen) : Boolean(document.fullscreenElement);
}

function syncFullscreen(message = "") {
  document.documentElement.classList.toggle("app-fullscreen", isFullscreen());
  window.dispatchEvent(new CustomEvent("lumina:fullscreen", { detail: message }));
}

export async function toggleFullscreen() {
  const telegram = miniApp();
  try {
    if (telegram) {
      if (!telegram.isVersionAtLeast?.("8.0") || typeof telegram.requestFullscreen !== "function") {
        syncFullscreen("Обновите Telegram, чтобы включить полный экран.");
        return;
      }
      if (isFullscreen()) {
        telegram.exitFullscreen();
      } else {
        telegram.requestFullscreen();
      }
    } else if (isFullscreen()) {
      await document.exitFullscreen();
    } else if (document.fullscreenEnabled) {
      await document.documentElement.requestFullscreen();
    } else {
      syncFullscreen("Браузер не поддерживает полноэкранный режим.");
    }
  } catch {
    syncFullscreen("Не удалось изменить полноэкранный режим.");
  }
}

export function initTelegram() {
  document.addEventListener("fullscreenchange", () => syncFullscreen());
  const telegram = miniApp();
  if (telegram) {
    document.documentElement.classList.add("telegram-app");
    telegram.onEvent("fullscreenChanged", () => syncFullscreen());
    telegram.onEvent("fullscreenFailed", () => syncFullscreen("Полный экран недоступен в этом клиенте Telegram."));
    if (telegram.isVersionAtLeast?.("8.0")) telegram.setHeaderColor?.("#000000");
    telegram.ready();
    telegram.expand();
  }
  syncFullscreen();
}
