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

function phoneMiniApp(telegram) {
  const mobileClient = ["ios", "android", "android_x"].includes(telegram.platform);
  return mobileClient && Math.min(window.screen.width, window.screen.height) <= 720;
}

function requestTelegramFullscreen(telegram, requested, automatic = false) {
  if (!telegram.isVersionAtLeast?.("8.0") ||
      typeof telegram.requestFullscreen !== "function" ||
      typeof telegram.exitFullscreen !== "function") {
    if (!automatic) syncFullscreen("Обновите Telegram, чтобы включить полный экран.");
    return;
  }
  if (fullscreenRequest !== undefined || requested === isFullscreen()) return;

  fullscreenRequest = window.setTimeout(() => {
    const changed = isFullscreen() === requested;
    finishFullscreen(changed || automatic ? "" : "Telegram не подтвердил смену режима.");
  }, 4000);
  if (!automatic) syncFullscreen("Переключаем режим…");
  try {
    if (requested) telegram.requestFullscreen();
    else telegram.exitFullscreen();
  } catch {
    finishFullscreen(automatic ? "" : "Не удалось изменить полноэкранный режим.");
  }
}

export async function toggleFullscreen() {
  const telegram = miniApp();
  try {
    if (telegram) {
      requestTelegramFullscreen(telegram, !isFullscreen());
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
    const root = document.documentElement;
    const phone = phoneMiniApp(telegram);
    root.classList.add("telegram-app");
    root.classList.toggle("telegram-phone", phone);
    telegram.onEvent("fullscreenChanged", () => finishFullscreen());
    telegram.onEvent("fullscreenFailed", () => finishFullscreen("Полный экран недоступен в этом клиенте Telegram."));
    if (telegram.isVersionAtLeast?.("8.0")) telegram.setHeaderColor?.("#000000");
    telegram.ready();
    telegram.expand();
    const restoreDefault = () => requestTelegramFullscreen(telegram, phone, true);
    restoreDefault();
    window.addEventListener("pageshow", event => {
      if (event.persisted) restoreDefault();
    });
  }
  syncFullscreen();
}
