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
      <span class="profile-name"></span>
      <span class="profile-username"></span>
    </div>
  `;
  const user = profileState.user;
  header.querySelector(".profile-name").textContent = user.name;
  header.querySelector(".profile-username").textContent = user.username ? "@" + user.username : "";
  if (user.photo_url?.startsWith("https://")) {
    const image = new Image();
    image.alt = "";
    image.referrerPolicy = "no-referrer";
    image.onload = () => header.querySelector(".profile-avatar").replaceChildren(image);
    image.src = user.photo_url;
  }
  return header;
}
