const form = document.querySelector("#donation-form");
const dialog = document.querySelector("#checkout-dialog");
const summary = document.querySelector("#dialog-summary");
const amountButtons = [...document.querySelectorAll(".amount-button")];
const customAmount = document.querySelector("#custom-amount");
const causeSelect = document.querySelector("#cause-select");
const currencySelect = document.querySelector("#donation-currency");
const campaignGrid = document.querySelector("#campaign-grid");
const paymentMethodsContainer = document.querySelector("#public-payment-methods");
const siteDataStatus = document.querySelector("#site-data-status");
let selectedAmount = 2500;
let selectedCurrency = "PKR";
let liveConfigurationEnabled = false;
let configuredPaymentMethods = [];

function chooseAmount(amount) {
  selectedAmount = amount;
  amountButtons.forEach((button) => {
    const selected = Number(button.dataset.amount) === amount;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  customAmount.value = "";
}

function publicConfiguration() {
  const rawUrl = window.AMANAH_SUPABASE_URL;
  const anonKey = window.AMANAH_SUPABASE_ANON_KEY;
  if (!rawUrl && !anonKey) return null;
  if (!rawUrl || !anonKey) throw new Error("Live donation settings are incomplete.");
  const url = new URL(rawUrl);
  if (url.protocol !== "https:" || !/^[a-z0-9-]+\.supabase\.co$/i.test(url.hostname) || url.pathname !== "/") {
    throw new Error("The live donation settings URL is invalid.");
  }
  return { url: url.origin, anonKey };
}

async function publicRequest(path, config) {
  const response = await fetch(`${config.url}${path}`, {
    headers: { apikey: config.anonKey },
  });
  if (!response.ok) throw new Error(`Live settings request failed (${response.status}).`);
  return response.json();
}

function addCauseOption(campaign) {
  const option = document.createElement("option");
  option.value = campaign.slug;
  option.textContent = campaign.title;
  causeSelect.append(option);
}

function makeCampaignCard(campaign) {
  const article = document.createElement("article");
  const category = campaign.category.toLowerCase();
  const visualVariant = ["essentials", "learning", "wellbeing", "ramadan"].includes(category)
    ? category
    : "essentials";
  article.className = `campaign-card campaign-${visualVariant}`;

  const visual = document.createElement("div");
  visual.className = `campaign-visual managed-visual managed-${visualVariant}`;
  visual.setAttribute("aria-hidden", "true");
  const visualMark = document.createElement("span");
  visualMark.textContent = category === "learning" ? "✳" : category === "wellbeing" ? "♡" : "✦";
  visual.append(visualMark);

  const content = document.createElement("div");
  content.className = "campaign-content";
  const tag = document.createElement("span");
  tag.className = "tag";
  tag.textContent = campaign.category;
  const heading = document.createElement("h3");
  heading.textContent = campaign.title;
  const description = document.createElement("p");
  description.textContent = campaign.summary;
  const impact = document.createElement("div");
  impact.className = "impact-line";
  const impactLabel = document.createElement("span");
  impactLabel.textContent = campaign.impact_label || "Suggested contribution";
  const impactAmount = document.createElement("strong");
  impactAmount.textContent = campaign.suggested_amount > 0
    ? `${new Intl.NumberFormat("en-PK").format(campaign.suggested_amount)} PKR`
    : "Choose any amount";
  const giveButton = document.createElement("button");
  giveButton.type = "button";
  giveButton.className = "give-link";
  giveButton.dataset.campaignSlug = campaign.slug;
  giveButton.dataset.amount = String(campaign.suggested_amount);
  giveButton.textContent = "Support this cause →";

  impact.append(impactLabel, impactAmount);
  content.append(tag, heading, description, impact, giveButton);
  article.append(visual, content);
  return article;
}

function renderCampaigns(campaigns) {
  document.querySelector("#campaign-intro").textContent = "Choose a cause close to your heart. Review each published campaign’s details and intended use before giving.";
  document.querySelector("#campaign-disclaimer").textContent = "Campaign details are provided by the organisation. Suggested amounts are not audited outcomes; contact the charity for current programme information.";
  campaignGrid.replaceChildren();
  causeSelect.replaceChildren();
  const generalOption = document.createElement("option");
  generalOption.value = "";
  generalOption.textContent = "Where the need is greatest";
  causeSelect.append(generalOption);

  campaigns.forEach((campaign) => {
    campaignGrid.append(makeCampaignCard(campaign));
    addCauseOption(campaign);
  });

  if (campaigns.length === 0) {
    const empty = document.createElement("p");
    empty.className = "admin-empty";
    empty.textContent = "There are no active campaigns at this time.";
    campaignGrid.append(empty);
  }

  const ramadanCampaign = campaigns.find((campaign) => campaign.category.toLowerCase() === "ramadan");
  const ramadanFeature = document.querySelector("#ramadan-feature");
  if (!ramadanCampaign) {
    ramadanFeature.hidden = true;
    return;
  }
  ramadanFeature.hidden = false;
  ramadanFeature.querySelector(".ramadan-copy .eyebrow").textContent = `A season of sharing · ${ramadanCampaign.category}`;
  ramadanFeature.querySelector(".ramadan-copy h3").textContent = ramadanCampaign.title;
  ramadanFeature.querySelector(".ramadan-copy > p:not(.eyebrow)").textContent = ramadanCampaign.summary;
  ramadanFeature.querySelector(".ramadan-meta strong").textContent = ramadanCampaign.suggested_amount > 0
    ? `${new Intl.NumberFormat("en-PK").format(ramadanCampaign.suggested_amount)} PKR · ${ramadanCampaign.impact_label}`
    : ramadanCampaign.impact_label;
  ramadanFeature.querySelector(".ramadan-disclaimer").textContent = "Review this published campaign’s details and intended use before giving.";
  const supportButton = ramadanFeature.querySelector("[data-cause]");
  supportButton.dataset.campaignSlug = ramadanCampaign.slug;
  supportButton.dataset.amount = String(ramadanCampaign.suggested_amount);
  supportButton.removeAttribute("data-cause");
}

function makePaymentMethod(method) {
  const article = document.createElement("article");
  article.className = "public-payment-method";
  const title = document.createElement("strong");
  title.textContent = `${method.name} · ${method.currency}`;
  article.append(title);
  if (method.kind === "bank_transfer") {
    const destinationLabel = document.createElement("span");
    destinationLabel.className = "transfer-label";
    destinationLabel.textContent = "Charity donation destination";
    const destination = document.createElement("strong");
    destination.className = "payment-destination";
    destination.textContent = method.destination;
    const details = document.createElement("div");
    details.className = "transfer-details";
    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.className = "copy-iban";
    copyButton.textContent = "Copy details";
    copyButton.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(method.destination);
        copyButton.textContent = "Copied";
      } catch {
        copyButton.textContent = "Copy unavailable — select details";
      }
    });
    details.append(destinationLabel, destination, copyButton);
    article.append(details);
    if (method.instructions) {
      const instructions = document.createElement("p");
      instructions.className = "payment-instructions";
      instructions.textContent = method.instructions;
      article.append(instructions);
    }
    const note = document.createElement("p");
    note.className = "payment-instructions";
    note.textContent = "Manual transfer only. This website cannot verify that a payment was received.";
    article.append(note);
  } else {
    const link = document.createElement("a");
    link.className = "button button-dark hosted-payment-link";
    link.href = method.checkout_url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = `Continue to ${method.name}`;
    article.append(link);
    const note = document.createElement("p");
    note.className = "payment-instructions";
    note.textContent = "Confirm the amount and currency on the provider’s secure checkout page.";
    article.append(note);
  }
  return article;
}

function renderPaymentMethods(methods) {
  configuredPaymentMethods = methods;
  const currencies = [...new Set(methods.map((method) => method.currency))];
  currencySelect.replaceChildren();
  currencies.forEach((currency) => {
    const option = document.createElement("option");
    option.value = currency;
    option.textContent = currency;
    currencySelect.append(option);
  });
  if (!currencies.length) {
    const unavailable = document.createElement("option");
    unavailable.textContent = "Unavailable";
    unavailable.value = "";
    currencySelect.append(unavailable);
    currencySelect.disabled = true;
    document.querySelector("#donation-form button[type=submit]").disabled = true;
    document.querySelector("#donation-form button[type=submit]").textContent = "Donations unavailable";
    renderPaymentMethodDetails();
    return;
  }
  currencySelect.disabled = false;
  document.querySelector("#donation-form button[type=submit]").disabled = false;
  selectedCurrency = currencies.includes(selectedCurrency)
    ? selectedCurrency
    : currencies.includes("PKR") ? "PKR" : currencies[0];
  currencySelect.value = selectedCurrency;
  updateAmountCurrency();
  renderPaymentMethodDetails();
}

function renderPaymentMethodDetails() {
  const heading = document.createElement("span");
  heading.textContent = "Available donation options";
  paymentMethodsContainer.replaceChildren(heading);
  const methods = configuredPaymentMethods.filter((method) => method.currency === selectedCurrency);
  if (!methods.length) {
    const unavailable = document.createElement("p");
    unavailable.className = "payment-instructions";
    unavailable.textContent = "No payment options are enabled for this currency.";
    paymentMethodsContainer.append(unavailable);
  } else {
    methods.forEach((method) => paymentMethodsContainer.append(makePaymentMethod(method)));
  }
}

function updateAmountCurrency() {
  amountButtons.forEach((button) => {
    button.textContent = new Intl.NumberFormat("en-PK").format(Number(button.dataset.amount));
  });
  customAmount.placeholder = selectedCurrency;
  customAmount.setAttribute("aria-label", `Custom amount in ${selectedCurrency}`);
  document.querySelector("#currency-note").hidden = selectedCurrency === "PKR";
}

async function loadLiveDonationSettings() {
  let config;
  try {
    if (!window.AMANAH_SUPABASE_URL && !window.AMANAH_SUPABASE_ANON_KEY) {
      siteDataStatus.hidden = false;
      siteDataStatus.textContent = "Live payment settings are not connected. Donations are unavailable until an administrator configures and enables a verified payment option.";
      return;
    }
    liveConfigurationEnabled = true;
    siteDataStatus.hidden = false;
    siteDataStatus.textContent = "Loading published campaigns and verified payment options…";
    campaignGrid.setAttribute("aria-busy", "true");
    paymentMethodsContainer.replaceChildren();
    const loadingMessage = document.createElement("p");
    loadingMessage.className = "payment-instructions";
    loadingMessage.textContent = "Loading available donation options…";
    paymentMethodsContainer.append(loadingMessage);
    document.querySelector("#donation-form button[type=submit]").disabled = true;
    config = publicConfiguration();
    const [campaigns, methods] = await Promise.all([
      publicRequest("/rest/v1/campaigns?select=slug,title,category,summary,suggested_amount,impact_label,sort_order&is_published=eq.true&order=sort_order.asc,title.asc", config),
      publicRequest("/rest/v1/payment_methods?select=name,kind,currency,destination,instructions,checkout_url,sort_order&is_enabled=eq.true&order=sort_order.asc,name.asc", config),
    ]);
    renderCampaigns(campaigns);
    renderPaymentMethods(methods);
    campaignGrid.removeAttribute("aria-busy");
    siteDataStatus.hidden = true;
  } catch (error) {
    if (!liveConfigurationEnabled) return;
    campaignGrid.removeAttribute("aria-busy");
    siteDataStatus.hidden = false;
    siteDataStatus.textContent = `${error.message} Live campaign and payment settings could not be loaded. Do not rely on the fallback examples or payment details.`;
    paymentMethodsContainer.replaceChildren();
    const unavailable = document.createElement("p");
    unavailable.className = "payment-instructions";
    unavailable.textContent = "Donation options are unavailable while live payment settings cannot be verified.";
    paymentMethodsContainer.append(unavailable);
    document.querySelector("#donation-form button[type=submit]").disabled = true;
    document.querySelector("#donation-form button[type=submit]").textContent = "Donations unavailable";
  }
}

amountButtons.forEach((button) => {
  button.addEventListener("click", () => chooseAmount(Number(button.dataset.amount)));
});

currencySelect.addEventListener("change", () => {
  selectedCurrency = currencySelect.value;
  updateAmountCurrency();
  if (liveConfigurationEnabled) renderPaymentMethodDetails();
});

customAmount.addEventListener("input", () => {
  amountButtons.forEach((button) => {
    button.classList.remove("is-selected");
    button.setAttribute("aria-pressed", "false");
  });
});

document.body.addEventListener("click", (event) => {
  const button = event.target.closest("[data-cause], [data-campaign-slug]");
  if (!button || !causeSelect) return;
  const option = button.dataset.campaignSlug
    ? [...causeSelect.options].find((item) => item.value === button.dataset.campaignSlug)
    : [...causeSelect.options].find((item) => item.text === button.dataset.cause);
  if (option) causeSelect.value = option.value;
  if (Number(button.dataset.amount) > 0 && selectedCurrency === "PKR") chooseAmount(Number(button.dataset.amount));
  document.querySelector("#give").scrollIntoView({ behavior: "smooth" });
  customAmount.focus({ preventScroll: true });
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const amount = customAmount.value ? Number(customAmount.value) : selectedAmount;
  if (!Number.isFinite(amount) || amount < 100) {
    customAmount.setCustomValidity("Enter at least 100 in the selected currency.");
    customAmount.reportValidity();
    customAmount.addEventListener("input", () => customAmount.setCustomValidity(""), { once: true });
    return;
  }
  const cause = causeSelect.selectedOptions[0]?.textContent || "Where the need is greatest";
  summary.textContent = `You selected ${selectedCurrency} ${new Intl.NumberFormat("en-PK").format(amount)} for ${cause.toLowerCase()}.`;
  dialog.showModal();
});

document.querySelector("#close-preview").addEventListener("click", () => dialog.close());
document.querySelector("#copy-iban")?.addEventListener("click", async (event) => {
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

loadLiveDonationSettings();
