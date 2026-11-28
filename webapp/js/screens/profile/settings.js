import { profileIcon } from "../../icons/profile-icons.js";
import { THEME_OPTIONS } from "./config.js";
import { profileState } from "./state.js";
import { profileRow } from "./row.js";
import { applyTheme } from "./theme.js";

function createThemeOptions(rerender) {
  const list = document.createElement("div");
  list.className = "theme-options";
  THEME_OPTIONS.forEach(opt => {
    const option = document.createElement("div");
    option.className = "theme-option" + (opt.id === profileState.theme ? " active" : "");
    option.textContent = opt.title;
    option.addEventListener("click", () => {
      profileState.theme = opt.id;
      profileState.themeMenuOpen = false;
      applyTheme();
      rerender();
    });
    list.appendChild(option);
  });
  return list;
}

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

  const currentTheme = THEME_OPTIONS.find(o => o.id === profileState.theme).title;
  const themeRow = profileRow({
    icon: "theme",
    title: "Тема",
    subtitle: currentTheme,
    control: `<span class="chevron${profileState.themeMenuOpen ? " is-open" : ""}">${profileIcon("chevron")}</span>`,
    onClick: () => {
      profileState.themeMenuOpen = !profileState.themeMenuOpen;
      rerender();
    },
  });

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

  list.appendChild(themeRow);
  if (profileState.themeMenuOpen) list.appendChild(createThemeOptions(rerender));
  list.appendChild(fullscreenRow);
  section.appendChild(list);
  return section;
}
