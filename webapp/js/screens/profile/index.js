import { profileState } from "./state.js";
import { renderAdmin } from "../admin.js";
import { createProfileHeader } from "./header.js";
import { createAccountSection } from "./account.js";
import { createHelpSection } from "./help.js";
import { createSettingsSection } from "./settings.js";

export function renderProfile() {
  const content = document.getElementById("content");
  content.innerHTML = "";

  content.appendChild(createProfileHeader());
  if (profileState.user?.is_admin) {
    const admin = document.createElement("button");
    admin.className = "catalog-button admin-entry";
    admin.textContent = "Управление сценариями";
    admin.onclick = renderAdmin;
    content.appendChild(admin);
  }
  content.appendChild(createAccountSection());
  content.appendChild(createHelpSection());
  content.appendChild(createSettingsSection(renderProfile));
}
