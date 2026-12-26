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

let fullscreenRequest;

function finishFullscreen(message = "") {
  clearTimeout(fullscreenRequest);
  fullscreenRequest = undefined;
  syncFullscreen(message);
}

export async function toggleFullscreen() {
  const telegram = miniApp();
  try {
    if (telegram) {
      if (!telegram.isVersionAtLeast?.("8.0") || typeof telegram.requestFullscreen !== "function") {
        syncFullscreen("Обновите Telegram, чтобы включить полный экран.");
        return;
      }
      if (fullscreenRequest !== undefined) return;
      const requested = !isFullscreen();
      fullscreenRequest = window.setTimeout(() => {
        finishFullscreen(isFullscreen() === requested ? "" : "Telegram не подтвердил смену режима. Попробуйте обновить приложение Telegram.");
      }, 4000);
      syncFullscreen("Переключаем режим…");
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
    finishFullscreen("Не удалось изменить полноэкранный режим.");
  }
}

export function initTelegram() {
  document.addEventListener("fullscreenchange", () => syncFullscreen());
  const telegram = miniApp();
  if (telegram) {
    document.documentElement.classList.add("telegram-app");
    telegram.onEvent("fullscreenChanged", () => finishFullscreen());
    telegram.onEvent("fullscreenFailed", () => finishFullscreen("Полный экран недоступен в этом клиенте Telegram."));
    if (telegram.isVersionAtLeast?.("8.0")) telegram.setHeaderColor?.("#000000");
    telegram.ready();
    telegram.expand();
  }
  syncFullscreen();
}
