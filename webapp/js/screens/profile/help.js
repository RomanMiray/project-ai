import { profileRow } from "./row.js";

export function createHelpSection() {
  const section = document.createElement("section");
  section.className = "section";

  const title = document.createElement("h2");
  title.className = "section-title section-title--label profile-section-title";
  title.textContent = "Помощь";
  section.appendChild(title);

  const list = document.createElement("div");
  list.className = "profile-group";
  list.appendChild(profileRow({
    icon: "help",
    title: "Помощь и часто задаваемые вопросы",
    onClick: () => console.log("Open help and FAQ"),
  }));
  list.appendChild(profileRow({
    icon: "support",
    title: "Обратиться в поддержку",
    onClick: () => console.log("Open support request"),
  }));
  section.appendChild(list);
  return section;
}
