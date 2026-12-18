const loginView = document.querySelector("#login-view");
const dashboardView = document.querySelector("#dashboard-view");
const loginForm = document.querySelector("#login-form");
const loginMessage = document.querySelector("#login-message");
const dashboardMessage = document.querySelector("#dashboard-message");
const campaignList = document.querySelector("#campaign-list");
const paymentList = document.querySelector("#payment-list");
let accessToken = "";
let campaigns = [];
let paymentMethods = [];

function configuration() {
  const rawUrl = window.AMANAH_SUPABASE_URL;
  const anonKey = window.AMANAH_SUPABASE_ANON_KEY;
  if (!rawUrl || !anonKey) throw new Error("Admin setup is incomplete. Add the Supabase project URL and publishable anon key to supabase-config.js.");
  const url = new URL(rawUrl);
  if (url.protocol !== "https:" || !/^[a-z0-9-]+\.supabase\.co$/i.test(url.hostname) || url.pathname !== "/") {
    throw new Error("The Supabase URL must be the HTTPS project URL ending in .supabase.co.");
  }
  return { url: url.origin, anonKey };
}

function setMessage(element, message, isError = false) {
  element.textContent = message;
  element.dataset.error = String(isError);
}

async function request(path, options = {}) {
  const { url, anonKey } = configuration();
  const headers = new Headers(options.headers || {});
  headers.set("apikey", anonKey);
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  if (options.body) headers.set("Content-Type", "application/json");
  const response = await fetch(`${url}${path}`, { ...options, headers });
  if (!response.ok) {
    let message = `Request failed (${response.status}).`;
    try {
      const body = await response.json();
      message = body.msg || body.message || body.error_description || body.error || message;
    } catch {
      // Use the HTTP status when the server does not return JSON.
    }
    throw new Error(message);
  }
  if (response.status === 204) return null;
  return response.json();
}

async function verifyAdmin(token) {
  accessToken = token;
  const user = await request("/auth/v1/user");
  if (user.app_metadata?.role !== "admin") {
    accessToken = "";
    throw new Error("This account is not authorized as an Amanah administrator.");
  }
}

function makeRecord(title, detail, actions) {
  const row = document.createElement("article");
  row.className = "admin-record";
  const copy = document.createElement("div");
  copy.className = "record-copy";
  const heading = document.createElement("strong");
  heading.textContent = title;
  const subheading = document.createElement("span");
  subheading.textContent = detail;
  copy.append(heading, subheading);
  const actionGroup = document.createElement("div");
  actionGroup.className = "record-actions";
  for (const action of actions) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = action.label;
    button.addEventListener("click", action.onClick);
    if (action.danger) button.classList.add("delete-record");
    actionGroup.append(button);
  }
  row.append(copy, actionGroup);
  return row;
}

function showEmpty(list, message) {
  const empty = document.createElement("p");
  empty.className = "admin-empty";
  empty.textContent = message;
  list.replaceChildren(empty);
}

function renderCampaigns() {
  if (!campaigns.length) return showEmpty(campaignList, "No campaigns yet. Create one to get started.");
  campaignList.replaceChildren(...campaigns.map((campaign) => makeRecord(
    campaign.title,
    `${campaign.is_published ? "Published" : "Draft"} · ${campaign.category} · ${campaign.slug}`,
    [
      { label: "Edit", onClick: () => editCampaign(campaign) },
      {
        label: campaign.is_published ? "Unpublish" : "Publish",
        onClick: () => saveCampaign({ ...campaign, is_published: !campaign.is_published }),
      },
      {
        label: "Delete",
        danger: true,
        onClick: () => deleteRecord("campaigns", campaign.id, "campaign", loadCampaigns),
      },
    ],
  )));
}

function renderPaymentMethods() {
  if (!paymentMethods.length) return showEmpty(paymentList, "No payment options configured.");
  paymentList.replaceChildren(...paymentMethods.map((method) => makeRecord(
    method.name,
    `${method.is_enabled ? "Public" : "Disabled"} · ${method.currency} · ${method.kind === "bank_transfer" ? "Manual transfer" : "Hosted checkout"}`,
    [
      { label: "Edit", onClick: () => editPaymentMethod(method) },
      {
        label: method.is_enabled ? "Disable" : "Enable",
        onClick: () => savePaymentMethod({ ...method, is_enabled: !method.is_enabled }),
      },
      {
        label: "Delete",
        danger: true,
        onClick: () => deleteRecord("payment_methods", method.id, "payment option", loadPaymentMethods),
      },
    ],
  )));
}

async function loadCampaigns() {
  campaigns = await request("/rest/v1/campaigns?select=*&order=sort_order.asc,title.asc");
  renderCampaigns();
}

async function loadPaymentMethods() {
  paymentMethods = await request("/rest/v1/payment_methods?select=*&order=sort_order.asc,name.asc");
  renderPaymentMethods();
}

async function loadDashboard() {
  setMessage(dashboardMessage, "Loading saved settings…");
  await Promise.all([loadCampaigns(), loadPaymentMethods()]);
  setMessage(dashboardMessage, "Settings loaded.");
}

function campaignValues() {
  return {
    slug: document.querySelector("#campaign-slug").value.trim(),
    title: document.querySelector("#campaign-title").value.trim(),
    category: document.querySelector("#campaign-category").value.trim(),
    summary: document.querySelector("#campaign-summary").value.trim(),
    suggested_amount: Number(document.querySelector("#campaign-amount").value),
    impact_label: document.querySelector("#campaign-impact").value.trim(),
    is_published: document.querySelector("#campaign-published").checked,
  };
}

async function saveCampaign(campaign) {
  try {
    const id = campaign.id;
    const fields = ["slug", "title", "category", "summary", "suggested_amount", "impact_label", "is_published", "sort_order"];
    const path = id
      ? `/rest/v1/campaigns?id=eq.${encodeURIComponent(id)}`
      : "/rest/v1/campaigns";
    await request(path, {
      method: id ? "PATCH" : "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify(Object.fromEntries(
        fields.filter((field) => field in campaign).map((field) => [field, campaign[field]]),
      )),
    });
    await loadCampaigns();
    document.querySelector("#campaign-form").hidden = true;
    setMessage(dashboardMessage, "Campaign saved.");
  } catch (error) {
    setMessage(dashboardMessage, error.message, true);
  }
}

function editCampaign(campaign) {
  document.querySelector("#campaign-form-title").textContent = "Edit campaign";
  document.querySelector("#campaign-id").value = campaign.id;
  document.querySelector("#campaign-slug").value = campaign.slug;
  document.querySelector("#campaign-title").value = campaign.title;
  document.querySelector("#campaign-category").value = campaign.category;
  document.querySelector("#campaign-summary").value = campaign.summary;
  document.querySelector("#campaign-amount").value = campaign.suggested_amount;
  document.querySelector("#campaign-impact").value = campaign.impact_label;
  document.querySelector("#campaign-published").checked = campaign.is_published;
  document.querySelector("#campaign-form").hidden = false;
  document.querySelector("#campaign-form").scrollIntoView({ behavior: "smooth", block: "center" });
}

function paymentValues() {
  const kind = document.querySelector("#payment-kind").value;
  const currency = document.querySelector("#payment-currency").value.trim().toUpperCase();
  const checkoutUrl = document.querySelector("#payment-url").value.trim();
  if (!/^[A-Z]{3}$/.test(currency)) throw new Error("Enter a three-letter currency code, such as PKR, USD, or GBP.");
  if (kind === "hosted_link") {
    const parsedUrl = new URL(checkoutUrl);
    if (parsedUrl.protocol !== "https:" || parsedUrl.username || parsedUrl.password || checkoutUrl.length > 2000) {
      throw new Error("Enter a valid HTTPS hosted checkout URL without embedded credentials.");
    }
  }
  return {
    name: document.querySelector("#payment-name").value.trim(),
    kind,
    currency,
    destination: kind === "bank_transfer" ? document.querySelector("#payment-destination").value.trim() : "",
    instructions: kind === "bank_transfer" ? document.querySelector("#payment-instructions").value.trim() : "",
    checkout_url: kind === "hosted_link" ? checkoutUrl : "",
    is_enabled: document.querySelector("#payment-enabled").checked,
  };
}

async function savePaymentMethod(method) {
  try {
    const id = method.id;
    const fields = ["name", "kind", "currency", "destination", "instructions", "checkout_url", "is_enabled", "sort_order"];
    const path = id
      ? `/rest/v1/payment_methods?id=eq.${encodeURIComponent(id)}`
      : "/rest/v1/payment_methods";
    await request(path, {
      method: id ? "PATCH" : "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify(Object.fromEntries(
        fields.filter((field) => field in method).map((field) => [field, method[field]]),
      )),
    });
    await loadPaymentMethods();
    document.querySelector("#payment-form").hidden = true;
    setMessage(dashboardMessage, "Payment option saved.");
  } catch (error) {
    setMessage(dashboardMessage, error.message, true);
  }
}

function editPaymentMethod(method) {
  document.querySelector("#payment-form-title").textContent = "Edit payment option";
  document.querySelector("#payment-id").value = method.id;
  document.querySelector("#payment-name").value = method.name;
  document.querySelector("#payment-kind").value = method.kind;
  document.querySelector("#payment-currency").value = method.currency;
  document.querySelector("#payment-destination").value = method.destination;
  document.querySelector("#payment-instructions").value = method.instructions;
  document.querySelector("#payment-url").value = method.checkout_url;
  document.querySelector("#payment-enabled").checked = method.is_enabled;
  updatePaymentFields();
  document.querySelector("#payment-form").hidden = false;
  document.querySelector("#payment-form").scrollIntoView({ behavior: "smooth", block: "center" });
}

async function deleteRecord(table, id, label, reload) {
  if (!window.confirm(`Permanently delete this ${label}?`)) return;
  try {
    await request(`/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
    await reload();
    setMessage(dashboardMessage, `${label[0].toUpperCase()}${label.slice(1)} deleted.`);
  } catch (error) {
    setMessage(dashboardMessage, error.message, true);
  }
}

function resetCampaignForm() {
  document.querySelector("#campaign-form").reset();
  document.querySelector("#campaign-id").value = "";
  document.querySelector("#campaign-amount").value = "0";
  document.querySelector("#campaign-impact").value = "Suggested contribution";
  document.querySelector("#campaign-form-title").textContent = "New campaign";
  document.querySelector("#campaign-form").hidden = true;
}

function resetPaymentForm() {
  document.querySelector("#payment-form").reset();
  document.querySelector("#payment-id").value = "";
  document.querySelector("#payment-currency").value = "PKR";
  document.querySelector("#payment-form-title").textContent = "Add payment option";
  document.querySelector("#payment-form").hidden = true;
  updatePaymentFields();
}

function updatePaymentFields() {
  const isHosted = document.querySelector("#payment-kind").value === "hosted_link";
  document.querySelector("#bank-fields").hidden = isHosted;
  document.querySelector("#hosted-fields").hidden = !isHosted;
  document.querySelector("#payment-destination").required = !isHosted;
  document.querySelector("#payment-url").required = isHosted;
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  setMessage(loginMessage, "Signing in…");
  const email = document.querySelector("#admin-email").value.trim();
  const password = document.querySelector("#admin-password").value;
  try {
    const { url } = configuration();
    const { anonKey } = configuration();
    const response = await fetch(`${url}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: anonKey },
      body: JSON.stringify({ email, password }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.msg || result.message || "Sign-in failed.");
    if (!result.access_token) throw new Error("Sign-in did not return a valid session.");
    await verifyAdmin(result.access_token);
    document.querySelector("#admin-password").value = "";
    loginView.hidden = true;
    dashboardView.hidden = false;
    try {
      await loadDashboard();
    } catch (error) {
      setMessage(dashboardMessage, error.message, true);
    }
  } catch (error) {
    accessToken = "";
    setMessage(loginMessage, error.message, true);
  }
});

document.querySelector("#sign-out").addEventListener("click", async () => {
  let revocationError = "";
  try {
    await request("/auth/v1/logout", { method: "POST" });
  } catch (error) {
    revocationError = error.message;
  } finally {
    accessToken = "";
    campaigns = [];
    paymentMethods = [];
    dashboardView.hidden = true;
    loginView.hidden = false;
    loginForm.reset();
    setMessage(
      loginMessage,
      revocationError ? `Signed out locally; server session revocation failed: ${revocationError}` : "Signed out.",
      Boolean(revocationError),
    );
  }
});

document.querySelector("#new-campaign").addEventListener("click", () => {
  resetCampaignForm();
  document.querySelector("#campaign-form").hidden = false;
  document.querySelector("#campaign-form").scrollIntoView({ behavior: "smooth", block: "center" });
});
document.querySelector("#new-payment").addEventListener("click", () => {
  resetPaymentForm();
  document.querySelector("#payment-form").hidden = false;
  document.querySelector("#payment-form").scrollIntoView({ behavior: "smooth", block: "center" });
});
document.querySelector("#campaign-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const id = document.querySelector("#campaign-id").value;
  saveCampaign({ ...(id ? { id } : {}), ...campaignValues() });
});
document.querySelector("#payment-form").addEventListener("submit", (event) => {
  event.preventDefault();
  try {
    const id = document.querySelector("#payment-id").value;
    savePaymentMethod({ ...(id ? { id } : {}), ...paymentValues() });
  } catch (error) {
    setMessage(dashboardMessage, error.message, true);
  }
});
document.querySelector("#payment-kind").addEventListener("change", updatePaymentFields);
document.querySelectorAll("[data-cancel]").forEach((button) => {
  button.addEventListener("click", () => {
    if (button.dataset.cancel === "campaign") resetCampaignForm();
    if (button.dataset.cancel === "payment") resetPaymentForm();
  });
});
