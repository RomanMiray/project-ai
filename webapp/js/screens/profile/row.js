import { profileIcon } from "../../icons/profile-icons.js";

// List row: icon, title/subtitle, and a right-side control (chevron by default)
export function profileRow({ icon, title, subtitle, control, onClick }) {
  const row = document.createElement("div");
  row.className = "profile-row";
  row.innerHTML = `
    <span class="profile-row-icon">${profileIcon(icon)}</span>
    <span class="profile-row-text">
      <span class="profile-row-title">${title}</span>
      ${subtitle ? `<span class="profile-row-subtitle">${subtitle}</span>` : ""}
    </span>
    <span class="profile-row-right">${control || profileIcon("chevron")}</span>
  `;
  if (onClick) {
    row.classList.add("profile-row--clickable");
    row.addEventListener("click", onClick);
  }
  return row;
}
