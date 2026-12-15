// Sources behind the Info Hub's verified entries. Each one was opened or retrieved when the content was reviewed
// (review date 2026-12-12). `short` is the label on a term card; `label` is shown in an article's References list.
export interface HubSource { short: string; label: string; url: string }

export const HUB_SOURCES = {
  "lic-glossary": { short: "LIC Glossary", label: "LIC of India — Glossary (licindia.in)", url: "https://licindia.in/en/web/guest/glossary" },
  "lic-plans": { short: "LIC Insurance Plans", label: "LIC of India — Insurance Plans: plan numbers and UINs (licindia.in)", url: "https://licindia.in/en/web/guest/insurance-plan" },
  "irdai-life-mc": { short: "IRDAI Life Products Master Circular, 12 Jun 2024", label: "IRDAI Master Circular on Life Insurance Products, Ref. IRDAI/ACTL/MSTCIR/MISC/89/6/2024, 12 June 2024", url: "https://irdai.gov.in/document-detail?documentId=5032913" },
  "irdai-health-mc": { short: "IRDAI Health Master Circular, 29 May 2024", label: "IRDAI Master Circular on Health Insurance Business, Ref. IRDAI/HLT/CIR/PRO/84/5/2024, 29 May 2024", url: "https://irdai.gov.in/document-detail?documentId=4942918" },
  "irdai-ppi-mc": { short: "IRDAI Policyholders' Interests Master Circular, 5 Sep 2024", label: "IRDAI Master Circular on Protection of Policyholders' Interests, 2024, Ref. IRDAI/PP&GR/CIR/MISC/117/9/2024, 5 September 2024 (copy hosted by CAalley; the circular was issued by IRDAI)", url: "https://www.caalley.com/irdai_mc/MC_Protection_of_Policyholders_interests_2024.pdf" },
  "irdai-health-faq": { short: "IRDAI consumer site — Health FAQs", label: "IRDAI consumer education site (policyholder.gov.in) — Health insurance FAQs", url: "https://policyholder.gov.in/web/guest/health-dept" },
  "irdai-products-regs": { short: "IRDAI (Insurance Products) Regulations, 2024", label: "IRDAI (Insurance Products) Regulations, 2024 — consolidated and gazette-notified regulations (irdai.gov.in)", url: "https://irdai.gov.in/consolidated-gazette-notified-regulations" },
  "irdai-life-insurers": { short: "IRDAI list of life insurers", label: "IRDAI — List of Life Insurers (names and registration numbers)", url: "https://irdai.gov.in/list-of-life-insurers1" },
  "irdai-life-products": { short: "IRDAI list of life products", label: "IRDAI consumer site — List of Life Products (policyholder.gov.in)", url: "https://policyholder.gov.in/web/guest/list-of-life-products" },
  "motor-wording": { short: "IRDAI-hosted private car package wording", label: "Private car package policy wording hosted by IRDAI (Navi General Insurance, UIN IRDAN155RP0002V02201819)", url: "https://irdai.gov.in/documents/37343/993134/IRDAN155RP0002V02201819.pdf/06cda88a-4a8a-500a-6a18-8e9cba83f660?version=1.1&t=1668842813630" },
  "mv-act": { short: "Motor Vehicles Act, 1988, s.146", label: "Motor Vehicles Act, 1988 — Chapter XI, sections 146 and 147 (Indian Kanoon text of section 146)", url: "https://indiankanoon.org/doc/42762185/" },
  "bima-bharosa": { short: "IRDAI Bima Bharosa", label: "IRDAI Bima Bharosa grievance portal", url: "https://bimabharosa.irdai.gov.in/" },
  "ombudsman": { short: "Council for Insurance Ombudsmen", label: "Council for Insurance Ombudsmen — online complaint", url: "https://cioins.co.in/Complaint/Online" },
  "icici-life-plans": { short: "ICICI Life product list", label: "ICICI Life Insurance — list of products and UINs (icicilife.com)", url: "https://www.icicilife.com/insurance-plans/view-all-insurance-plans.html" },
  "icici-iprotect": { short: "ICICI Life iProtect Smart brochure", label: "ICICI Life iProtect Smart — product brochure (icicilife.com)", url: "https://www.icicilife.com/content/dam/icicipru/brochures/ICICI_IPru_iProtect_Smart.pdf" },
  "icici-asip": { short: "ICICI Pru Assured Savings policy document", label: "ICICI Pru Assured Savings Insurance Plan — policy document, UIN 105N144V10 (icicilife.com)", url: "https://www.icicilife.com/content/dam/icicipru/download-centre/specimenpolicy/ASIP/ICICI_Pru_Assured_Savings_Insurance_Plan_08-02-2024_to_till_date_105N144V10.pdf" },
  "hdfc-c2pl": { short: "HDFC Life Click 2 Protect Life page", label: "HDFC Life Click 2 Protect Life — product page (hdfclife.com)", url: "https://www.hdfclife.com/term-insurance-plans/click-2-protect-life" },
} as const satisfies Record<string, HubSource>;

export type HubSourceId = keyof typeof HUB_SOURCES;
