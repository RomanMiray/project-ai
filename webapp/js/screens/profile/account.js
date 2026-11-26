import { profileIcon } from "../../icons/profile-icons.js";
import { profileState } from "./state.js";
import { profileRow } from "./row.js";
import { openTopupModal } from "./topup-modal.js";

function createBalanceCard() {
  const card = document.createElement("div");
  card.className = "balance-card";
  card.innerHTML = `
    <span class="balance-icon">${profileIcon("coins")}</span>
    <span class="balance-text">
      <span class="balance-label">Мой баланс</span>
      <span class="balance-value">${profileState.balance} кредитов</span>
    </span>
  `;

  const topupBtn = document.createElement("button");
  topupBtn.type = "button";
  topupBtn.className = "topup-btn";
  topupBtn.textContent = "+ Пополнить";
  topupBtn.addEventListener("click", openTopupModal);
  card.appendChild(topupBtn);
  return card;
}

// Balance card plus account rows (generations, history, referral, promo)
export function createAccountSection() {
  const section = document.createElement("section");
  section.className = "section profile-list";

  section.appendChild(createBalanceCard());
  section.appendChild(profileRow({
    icon: "generations",
    title: "Мои генерации",
    subtitle: `${profileState.generations} генераций`,
    onClick: () => console.log("Open my generations"),
  }));
  section.appendChild(profileRow({
    icon: "history",
    title: "История расходов",
    onClick: () => console.log("Open spending history"),
  }));
  section.appendChild(profileRow({
    icon: "referral",
    title: "Реферальная программа",
    subtitle: "Приглашай друзей и получай бонусы",
    onClick: () => console.log("Open referral program"),
  }));
  section.appendChild(profileRow({
    icon: "promo",
    title: "Ввести промокод",
    subtitle: "и получите скидку!",
    onClick: () => console.log("Open promo code input"),
  }));
  return section;
}
