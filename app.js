const form = document.querySelector("#donation-form");
const dialog = document.querySelector("#checkout-dialog");
const summary = document.querySelector("#dialog-summary");
const amountButtons = [...document.querySelectorAll(".amount-button")];
const customAmount = document.querySelector("#custom-amount");
const causeSelect = document.querySelector("#cause-select");
const currencySelect = document.querySelector("#donation-currency");
let selectedAmount = 2500;

function chooseAmount(amount) {
  selectedAmount = amount;
  amountButtons.forEach((button) => {
    const selected = Number(button.dataset.amount) === amount;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  customAmount.value = "";
}

amountButtons.forEach((button) => {
  button.addEventListener("click", () => chooseAmount(Number(button.dataset.amount)));
});

customAmount.addEventListener("input", () => {
  amountButtons.forEach((button) => {
    button.classList.remove("is-selected");
    button.setAttribute("aria-pressed", "false");
  });
});

document.querySelectorAll("[data-cause]").forEach((button) => {
  button.addEventListener("click", () => {
    const option = [...causeSelect.options].find((item) => item.text === button.dataset.cause);
    if (option) causeSelect.value = option.value;
    document.querySelector("#give").scrollIntoView({ behavior: "smooth" });
    document.querySelector("#custom-amount").focus({ preventScroll: true });
  });
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const amount = customAmount.value ? Number(customAmount.value) : selectedAmount;
  if (!Number.isFinite(amount) || amount < 100) {
    customAmount.setCustomValidity("Enter at least PKR 100.");
    customAmount.reportValidity();
    customAmount.addEventListener("input", () => customAmount.setCustomValidity(""), { once: true });
    return;
  }
  const currency = currencySelect.value;
  summary.textContent = `You selected ${currency} ${new Intl.NumberFormat("en-PK").format(amount)} for ${causeSelect.value.toLowerCase()}.`;
  dialog.showModal();
});

document.querySelector("#close-preview").addEventListener("click", () => dialog.close());
document.querySelector("#copy-iban").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  try {
    await navigator.clipboard.writeText(document.querySelector("#transfer-iban").textContent);
    button.textContent = "Copied";
  } catch {
    button.textContent = "Copy unavailable — select the IBAN";
  }
});
document.querySelector("#current-year").textContent = String(new Date().getFullYear());

const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-nav");
menuToggle.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
  navigation.classList.toggle("is-open", !isOpen);
});
navigation.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    menuToggle.setAttribute("aria-expanded", "false");
    navigation.classList.remove("is-open");
  }
});

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});
