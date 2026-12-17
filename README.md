# Amanah Foundation

A Pakistan-focused charity website design preview, built as a responsive static site.

## Run locally

Open `index.html` in a browser, or start a local server from this directory:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Important: payments are not live

This repository does not receive donations, store donor details, hold funds, authenticate administrators, or transfer money. The donation form is a checkout preview only. The admin screen is a non-functional design preview, not an access-controlled dashboard. Neither page should be represented as a live payment or fund-management service.

Before accepting donations, the operating organisation must be verified and the service completed with, at minimum:

- A compliant backend, database, administrator authentication, role checks, audit logs, backups, and monitoring.
- A payment provider account approved for the organisation and configured with its current Pakistan payment methods (for example, bank transfer, JazzCash, and Easypaisa where available). Merchant credentials and webhooks must be set as deployment secrets, never committed to this repository.
- Server-side payment verification, idempotent callbacks, reconciliation, refund handling, and clear donor receipts.
- A verified organisation-owned payout account, maker-checker approval for disbursements, and provider-supported bank or mobile-wallet transfer APIs. Do not expose a public form that can trigger unrestricted transfers.
- Confirmed programme budgets, consent for any beneficiary stories or images, and legal, tax, privacy, and fundraising disclosures for the relevant jurisdictions.

Campaign descriptions and impact amounts currently shown are illustrative examples. Replace them with verified programme information and approved costs before publication.

## Publishing

The static preview can be hosted on any static-site host after the organisation has approved the content. Publishing this preview does **not** make donation collection, administrator access, or disbursements operational. A live payment service must not be announced until the backend, provider, security controls, and organisation accounts have been configured and tested.
