import { profileIcon } from "../../icons/profile-icons.js";
import { profileState } from "./state.js";
import { profileRow } from "./row.js";

// rerender: re-draws the whole profile screen after state changes
export function createSettingsSection(rerender) {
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
    control: `<button type="button" class="switch${profileState.fullscreenOn ? " active" : ""}" aria-label="Полный экран"><span class="switch-thumb"></span></button>`,
    onClick: (e) => {
      e.stopPropagation();
      profileState.fullscreenOn = !profileState.fullscreenOn;
      // TODO: tg.requestFullscreen() / tg.exitFullscreen()
      console.log("Fullscreen:", profileState.fullscreenOn);
      rerender();
    },
  });

  list.appendChild(fullscreenRow);
  section.appendChild(list);
  return section;
}
