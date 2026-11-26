import { createProfileHeader } from "./header.js";
import { createAccountSection } from "./account.js";
import { createHelpSection } from "./help.js";
import { createSettingsSection } from "./settings.js";

export function renderProfile() {
  const content = document.getElementById("content");
  content.innerHTML = "";

  content.appendChild(createProfileHeader());
  content.appendChild(createAccountSection());
  content.appendChild(createHelpSection());
  content.appendChild(createSettingsSection(renderProfile));
}
