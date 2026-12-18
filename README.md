# Amanah Foundation

A Pakistan-focused charity website design preview, built as a responsive static site.

## Run locally

Open `index.html` in a browser, or start a local server from this directory:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Payment status

The checkout displays a charity donation IBAN supplied and authorised by the project owner. Donors can copy it and follow manual bank/Easypaisa transfer instructions. This is **not** an integrated payment gateway: the site cannot initiate or verify transfers, receive payment notifications, issue receipts, or reconcile donations. It does not collect donor details or hold funds. PKR is the only available donation currency; USD, GBP, and EUR are shown as unavailable until suitable providers and backend processing are configured.

The admin screen includes a non-functional preview of hosted gateway link and international currency setup for providers such as Stripe and PayPal. It cannot save links or settings and is not an access-controlled dashboard. No international gateway account has been connected. Do not enter credentials there or use it to manage funds. Before adding live payment processing or fund management, the operating organisation needs:

- A compliant backend, database, administrator authentication, role checks, audit logs, backups, and monitoring.
- A payment provider account approved for the organisation and configured with its supported Pakistan payment methods and currencies. Merchant credentials and webhooks must be set as deployment secrets, never committed to this repository.
- Server-side payment verification, idempotent callbacks, reconciliation, refund handling, and clear donor receipts.
- A verified organisation-owned payout account, maker-checker approval for disbursements, and provider-supported bank or mobile-wallet transfer APIs. Do not expose a public form that can trigger unrestricted transfers.
- Confirmed programme budgets, consent for any beneficiary stories or images, and legal, tax, privacy, and fundraising disclosures for the relevant jurisdictions.

Campaign descriptions and impact amounts currently shown are illustrative examples. Replace them with verified programme information and approved costs before publication.
The Ramadan feature is a campaign concept, not evidence that a Ramadan programme is operating or funded. The story vignettes are fictional examples, not beneficiary accounts. Replace them only with consented, fact-checked stories and approved programme details.

## Publishing

The Netlify build publishes only `index.html`, `styles.css`, and `app.js` from the generated `dist/` folder. It deliberately excludes `admin-preview.html` so the non-authenticated admin mockup is not exposed as a public admin page. Security response headers are configured in `netlify.toml`.

To publish, connect this private repository to a Netlify site in an authorised Netlify account and deploy the default branch. The repository and build configuration alone cannot create or authorize the Netlify site. Publishing this static site does **not** make payment processing, administrator access, or disbursements operational. A live payment gateway must not be announced until the backend, provider, security controls, and organisation accounts have been configured and tested.
