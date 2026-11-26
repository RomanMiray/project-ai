import { profileIcon } from "../../icons/profile-icons.js";
import { TOPUP_PACKAGES } from "./config.js";

export function closeModal() {
  const overlay = document.querySelector(".modal-overlay");
  if (overlay) overlay.remove();
}

export function openTopupModal() {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeModal();
  });

  const sheet = document.createElement("div");
  sheet.className = "modal-sheet";

  const header = document.createElement("div");
  header.className = "modal-header";
  header.innerHTML = `
    <span class="modal-title">Пополнить баланс</span>
    <button type="button" class="modal-close" aria-label="Закрыть">${profileIcon("close")}</button>
  `;
  header.querySelector(".modal-close").addEventListener("click", closeModal);

  const list = document.createElement("div");
  list.className = "topup-list";

  TOPUP_PACKAGES.forEach(pkg => {
    const item = document.createElement("div");
    item.className = "topup-item" + (pkg.popular ? " is-popular" : "");
    if (pkg.popular) {
      const badge = document.createElement("span");
      badge.className = "topup-badge";
      badge.textContent = "Популярно";
      item.appendChild(badge);
    }
    item.innerHTML += `
      <span class="topup-icon">${profileIcon("coins")}</span>
      <span class="topup-info">
        <span class="topup-credits">${pkg.credits} кредитов</span>
        ${pkg.bonus ? `<span class="topup-bonus">${pkg.bonus}</span>` : ""}
      </span>
      <span class="topup-price">${pkg.price}</span>
    `;
    item.addEventListener("click", () => {
      console.log("Buy package:", pkg.id, pkg.credits, pkg.price);
      // TODO: start payment (Telegram Stars / provider)
    });
    list.appendChild(item);
  });

  sheet.appendChild(header);
  sheet.appendChild(list);
  overlay.appendChild(sheet);
  document.body.appendChild(overlay);
}
