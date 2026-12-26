import { isFullscreen, toggleFullscreen } from "../../core/telegram.js";
import { profileRow } from "./row.js";

window.addEventListener("lumina:fullscreen", event => {
  const button = document.getElementById("fullscreen-switch");
  if (!button) return;
  button.setAttribute("aria-checked", String(isFullscreen()));
  document.getElementById("fullscreen-status").textContent = event.detail;
});

export function createSettingsSection() {
  const section = document.createElement("section");
  section.className = "section";

  const title = document.createElement("h2");
  title.className = "section-title section-title--label profile-section-title";
  title.textContent = "Настройки";
  section.appendChild(title);

  const list = document.createElement("div");
  list.className = "profile-group";

  const fullscreenRow = profileRow({
    icon: "fullscreen",
    title: "Полный экран",
    control: `<button type="button" id="fullscreen-switch" class="switch" role="switch"
      aria-label="Полный экран" aria-checked="${isFullscreen()}" aria-describedby="fullscreen-status"
      ><span class="switch-thumb"></span></button>`,
    onClick: toggleFullscreen,
  });

  list.appendChild(fullscreenRow);
  section.appendChild(list);
  const status = document.createElement("p");
  status.id = "fullscreen-status";
  status.className = "empty-state fullscreen-status";
  status.setAttribute("role", "status");
  section.appendChild(status);
  return section;
}
