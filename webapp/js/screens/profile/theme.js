import { profileState } from "./state.js";

export function resolveTheme(themeId) {
  if (themeId === "system") {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return themeId;
}

// Sets data-theme on <html>; called at startup and on every theme change
export function applyTheme() {
  document.documentElement.dataset.theme = resolveTheme(profileState.theme);
}
