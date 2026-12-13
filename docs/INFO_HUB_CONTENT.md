# Info Hub content (`/policy-niketan-info-hub`)

The Info Hub is a searchable insurance glossary. It has two kinds of entries:

* **Verified entries** — the sections *Insurer-Specific Policy Terms*, *LIC & Private Insurer Product Terms*, *Health Insurance Terms*, *Motor Insurance Terms*, *Claim-Related Terms* and the *In-Depth Articles*. Each names the documents it was checked against and the date it was last reviewed.
* **Quick-reference entries** — the original four sections (abbreviations, internal codes, private insurers, common policy terms). They have no source line, and the page says so ("How to read this page").

## Rules for verified entries

1. A definition, number or code is added **only** after it has been read in an authoritative document: an IRDAI regulation or circular, LIC's own website, or the named insurer's own site. Aggregator and news sites are not sources.
2. Paraphrase; do not paste long passages from the source.
3. Every entry lists its source ids (`src/config/infoHubSources.ts`) and `reviewed` (the date it was last checked).
4. Plan numbers, UIN versions and insurer names change. Quote them with the version/date seen, and say where to confirm.
5. If a source and an older entry disagree, the source wins; do not edit the older entry silently — record it below.

## Where things live

| What | File |
|---|---|
| Terms and articles (structure, sources, related links) | `src/config/infoHubContent.ts` |
| Source registry (label, URL) | `src/config/infoHubSources.ts` |
| Text (English; Hindi interface labels only) | `src/i18n/locales/en/hub.json`, `hi/hub.json` |
| Page, card extras, article component | `src/pages/LicInfoHub.tsx`, `src/components/infohub/` |
| Tests | `src/test/infoHub.test.tsx` |

**To add a term:** add its text to `en/hub.json` (camelCase key), add a `term(...)` line in the right section of `infoHubContent.ts` with its sources and related ids, update `HUB_REVIEWED` if you re-checked the other entries too. `npm test` checks that ids are unique, related links and sources exist, review dates are valid, UINs are in IRDAI's format, and the worked-example arithmetic is right.

**Hindi:** interface labels are translated. The regulatory definitions and articles show in English until a qualified reviewer translates them (same rule as the legal pages in `docs/I18N.md`).

## After changing content

1. `npm run prerender:generate` and commit `prerendered/policy-niketan-info-hub.json` — crawlers read this snapshot, not the live page. It needs a local Chromium (Playwright); it cannot run in a restricted CI sandbox.
2. Update the page's `lastmod` in `scripts/publicRoutes.mjs` and run `node scripts/generate-sitemap.mjs` (done automatically by `npm run build`).

## Sources used (all opened or retrieved on the review date)

See `src/config/infoHubSources.ts`. Main documents: IRDAI Master Circulars on Life Insurance Products (12 Jun 2024), Health Insurance Business (29 May 2024) and Protection of Policyholders' Interests (5 Sep 2024); IRDAI (Insurance Products) Regulations, 2024; IRDAI's consumer site health FAQs and list of life insurers; LIC's glossary and plan list; insurer product pages for the UIN examples.

## Existing entries to review (not changed; found while verifying)

| Entry | What the page says | What the sources say |
|---|---|---|
| ICICI Pru Life, Max Life, Bajaj Allianz (Private Insurers) | ICICI Prudential Life Insurance, Max Life Insurance, Bajaj Allianz Life Insurance | IRDAI's list of life insurers now shows ICICI Life Insurance Company Ltd (Regn 105), Axis Max Life Insurance Ltd (104) and Bajaj Life Insurance Ltd (116). The new *Insurer-Specific* section records the current names; the old entries still use the earlier ones. HDFC Life, SBI Life and Tata AIA: no change found. |
| Free Look Period | "commonly 15 or 30 days" | IRDAI's 2024 circulars: 30 days (health: policies of one year or more). See *Free-Look Period (30 days)*. |
| SSV | "a discretionary surrender value … based on accrued bonuses" | IRDAI sets a minimum formula for SSV (expected present value of paid-up benefits, with a capped discount rate, reviewed yearly), so it is not purely discretionary. |
| IDV | "Insured Declared Value … current market value of the vehicle" | IRDAI's wording is *Insured's Declared Value*: deemed to be the sum insured, fixed at the start of each policy period under the insurer's published criteria. |
| NCB | "discount on motor or health premium … resets if a claim is made" | Motor NCB applies to the own-damage premium; in health it is a cumulative bonus (higher sum insured) or a renewal discount at the policyholder's choice. How a claim affects it depends on the policy wording. |
| Nomination | "the nominee acts as a trustee for the legal heirs unless also a beneficial owner" | Not checked against Section 39 of the Insurance Act, 1938 as currently amended. Needs a legal check before it is treated as an official statement. |
| Internal codes (PWB, AB, DAB, CIB, GT, SV, FV, Loan A/V, RPR, BRN, AGT, DO) | abbreviation only, no definition | Not found in IRDAI documents or LIC's glossary during this review. Treated as agent-practice shorthand. |
| SRB, FAB, FUP, DLP and the other abbreviations | various | Not individually checked in this review. |
