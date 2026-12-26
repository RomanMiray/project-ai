import { profileIcon } from "../../icons/profile-icons.js";
import { profileState } from "./state.js";
import { profileRow } from "./row.js";
import { openSpendingHistory } from "./spending-history.js";
import { openTopupModal } from "./topup-modal.js";

function createBalanceCard() {
  const card = document.createElement("div");
  card.className = "balance-card";
  card.innerHTML = `
    <span class="balance-icon">${profileIcon("coins")}</span>
    <span class="balance-text">
      <span class="balance-label">Мой баланс</span>
      <span class="balance-value">${profileState.balance}</span>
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

// Wraps children into one rounded card with dividers between them
function createGroup(...children) {
  const group = document.createElement("div");
  group.className = "profile-group";
  children.forEach(child => group.appendChild(child));
  return group;
}

// Two grouped cards: balance + generations + spending history, then referral + promo
export function createAccountSection() {
  const section = document.createElement("section");
  section.className = "section profile-stack";

  section.appendChild(createGroup(
    createBalanceCard(),
    profileRow({
      icon: "generations",
      title: "Мои генерации",
      subtitle: `${profileState.generations} генераций`,
      onClick: () => document.querySelector('#tabbar [data-label="Галерея"]')?.click(),
    }),
    profileRow({
      icon: "history",
      title: "История расходов",
      onClick: openSpendingHistory,
    }),
  ));

  section.appendChild(createGroup(
    profileRow({
      icon: "referral",
      title: "Реферальная программа",
      subtitle: "Приглашай друзей и получай бонусы",
      onClick: () => console.log("Open referral program"),
    }),
    profileRow({
      icon: "promo",
      title: "Ввести промокод",
      subtitle: "и получите скидку!",
      onClick: () => console.log("Open promo code input"),
    }),
  ));

  return section;
}