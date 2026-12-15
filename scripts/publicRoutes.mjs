// Single source of truth for PUBLIC, non-authenticated routes — the same
// list scripts/prerender.mjs renders and scripts/generate-sitemap.mjs
// writes into public/sitemap.xml. Keeping both fed from one array means
// they can't quietly drift apart the way two hand-maintained lists would.
//
// Only add routes here that render something meaningful without a login
// session — see the big warning in prerender.mjs for why that matters
// there too. changefreq/priority follow the standard sitemap.xml protocol
// (https://www.sitemaps.org/protocol.html) — priority is relative to your
// own other pages, not an absolute global ranking signal.
//
// LANGUAGES: every route is published in every registered language
// (English at the root, others under /<code>/ — see src/i18n/routing.ts) unless it
// lists `languages: ["en"]`. Restrict a route ONLY while its body text is not
// translated: a /hi/ URL that renders English text is duplicate content. The
// sitemap, the prerender step AND <SEO> (canonical + hreflang) all read this
// field, so flipping it in one place keeps them consistent. Remove the
// restriction once the page is translated.
export const PUBLIC_ROUTES = [
  { path: "/",                                    lastmod: "2026-10-20", changefreq: "weekly",  priority: 1.0 },
  { path: "/about",                               lastmod: "2026-10-20", changefreq: "monthly", priority: 0.7 },
  { path: "/our-plans",                           lastmod: "2026-10-20", changefreq: "monthly", priority: 0.8 },
  { path: "/policy-niketan-info-hub",             lastmod: "2026-12-12", changefreq: "weekly",  priority: 0.8 },
  { path: "/help-support",                        lastmod: "2026-10-20", changefreq: "monthly", priority: 0.6 },
  { path: "/tools",                               lastmod: "2026-10-20", changefreq: "monthly", priority: 0.7 },
  { path: "/tools/age-calculator",                lastmod: "2026-10-20", changefreq: "monthly", priority: 0.6 },
  { path: "/tools/sip-calculator",                lastmod: "2026-10-20", changefreq: "monthly", priority: 0.6 },
  { path: "/tools/lumpsum-calculator",            lastmod: "2026-10-20", changefreq: "monthly", priority: 0.6 },
  { path: "/tools/rd-calculator",                 lastmod: "2026-12-09", changefreq: "monthly", priority: 0.6 },
  { path: "/tools/fd-calculator",                 lastmod: "2026-12-09", changefreq: "monthly", priority: 0.6 },
  { path: "/tools/income-tax-calculator",         lastmod: "2026-10-20", changefreq: "monthly", priority: 0.6 },
  { path: "/tools/home-loan-emi-calculator",      lastmod: "2026-10-20", changefreq: "monthly", priority: 0.6 },
  { path: "/tools/term-insurance-calculator",     lastmod: "2026-10-20", changefreq: "monthly", priority: 0.6 },
  { path: "/tools/inflation-calculator",          lastmod: "2026-10-20", changefreq: "monthly", priority: 0.6 },
  { path: "/privacy-policy",                      lastmod: "2026-10-20", changefreq: "yearly",  priority: 0.3, languages: ["en"] },
  { path: "/terms-of-service",                    lastmod: "2026-10-20", changefreq: "yearly",  priority: 0.3, languages: ["en"] },
  { path: "/refund-policy",                       lastmod: "2026-10-20", changefreq: "yearly",  priority: 0.3, languages: ["en"] },
  { path: "/contact",                             lastmod: "2026-10-20", changefreq: "yearly",  priority: 0.5 },
  { path: "/login",                               lastmod: "2026-10-20", changefreq: "yearly",  priority: 0.4 },
  { path: "/signup",                              lastmod: "2026-10-20", changefreq: "yearly",  priority: 0.5 },
];
