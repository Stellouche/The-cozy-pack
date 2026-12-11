# The Cozy Pack

The Cozy Pack is a multilingual portfolio project for a home-based dog-care service in Sânpetru, near Brașov, Romania. It demonstrates a complete booking journey in English, French and Romanian, from choosing a service to reviewing a price estimate and seeing the request confirmation.

## Features

- A responsive, mobile-first site with localized content and legal pages.
- A five-step booking form with a calendar, service-specific questions and live price estimates.
- Server-side validation and optional delivery of two emails: a detailed request for Stella and a localized acknowledgement for the owner.
- A demo mode enabled by default, with no email delivery or persistent booking storage.

## Stack and structure

Built with Next.js App Router, React, TypeScript, CSS Modules, next-intl, React DayPicker, Zod and Nodemailer. Localized routes live in `src/app/[locale]`, the reusable interface in `src/components`, translations in `messages`, and the shared booking rules and server-only delivery code in `src/lib`.

## Run locally

Next.js requires Node.js 20.9 or later. This release was tested with Node.js **26.13.1**.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). A copy of `.env.example` is optional for the portfolio demo. Leave both booking live flags unset or at `0`. Use fictional details in the form. It keeps entries in memory only while the page is open, clears them at completion, and makes no booking API call in demo mode. A direct call to the disabled booking API returns `503`. No SMTP credentials or Turnstile account are required.

```sh
npm test
npm run typecheck
npm run lint
npm run build
npm start
```

The automated tests use simulated email delivery. For a public portfolio, keep real booking disabled. Set `SITE_URL` to the final HTTPS origin and `SITE_INDEXABLE=1` at build and runtime only if you want the production site indexed. The booking page remains excluded from the sitemap and marked `noindex`.

## Optional live email

For a private local test, use `.env.example` as a reference and set the Gmail SMTP variables and recipient in an untracked `.env.local`. Use a Gmail app password, implicit TLS on port 465 or required STARTTLS on port 587. To activate local mail, set `BOOKING_LOCAL_LIVE=1` with the exact loopback `BOOKING_ORIGIN`, and bind the server to the loopback address. Only submit data you control during a real test.

Public live booking also requires explicit activation, an HTTPS origin and valid Turnstile configuration. Before commercial use, complete the legal pages, verify SMTP access on the chosen host and apply rate limiting at the edge. In-process rate limits and deduplication do not persist across workers or restarts.

## Code and media rights

No open-source licence has been granted for the code. The personal portrait and dog footage are separate from the code. Their inclusion does not grant permission to reuse them. Third-party photography remains subject to its own terms. See [PHOTO-CREDITS.md](PHOTO-CREDITS.md). Original recordings and superseded exports are kept outside the project.

**Author:** Stella Petrescu
