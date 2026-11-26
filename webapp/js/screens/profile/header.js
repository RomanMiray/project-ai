import { profileIcon } from "../../icons/profile-icons.js";
import { profileState } from "./state.js";

export function createProfileHeader() {
  const header = document.createElement("section");
  header.className = "section profile-header";
  header.innerHTML = `
    <div class="profile-avatar-wrap">
      <span class="profile-avatar-glow" aria-hidden="true"></span>
      <span class="profile-avatar">${profileIcon("person")}</span>
    </div>
    <div class="profile-header-text">
      <span class="profile-name">${profileState.name}</span>
      <span class="profile-username">${profileState.username}</span>
    </div>
  `;
  return header;
}
