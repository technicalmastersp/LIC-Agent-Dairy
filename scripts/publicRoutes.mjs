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
export const PUBLIC_ROUTES = [
  { path: "/",                                    lastmod: "2026-10-20", changefreq: "weekly",  priority: 1.0 },
  { path: "/about",                               lastmod: "2026-10-20", changefreq: "monthly", priority: 0.7 },
  { path: "/our-plans",                           lastmod: "2026-10-20", changefreq: "monthly", priority: 0.8 },
  { path: "/policy-niketan-info-hub",             lastmod: "2026-10-20", changefreq: "weekly",  priority: 0.8 },
  { path: "/help-support",                        lastmod: "2026-10-20", changefreq: "monthly", priority: 0.6 },
  { path: "/tools",                               lastmod: "2026-10-20", changefreq: "monthly", priority: 0.7 },
  { path: "/tools/age-calculator",                lastmod: "2026-10-20", changefreq: "monthly", priority: 0.6 },
  { path: "/tools/sip-calculator",                lastmod: "2026-10-20", changefreq: "monthly", priority: 0.6 },
  { path: "/tools/lumpsum-calculator",            lastmod: "2026-10-20", changefreq: "monthly", priority: 0.6 },
  { path: "/tools/rd-calculator",                 lastmod: "2026-10-20", changefreq: "monthly", priority: 0.6 },
  { path: "/tools/fd-calculator",                 lastmod: "2026-10-20", changefreq: "monthly", priority: 0.6 },
  { path: "/tools/income-tax-calculator",         lastmod: "2026-10-20", changefreq: "monthly", priority: 0.6 },
  { path: "/tools/home-loan-emi-calculator",      lastmod: "2026-10-20", changefreq: "monthly", priority: 0.6 },
  { path: "/tools/term-insurance-calculator",     lastmod: "2026-10-20", changefreq: "monthly", priority: 0.6 },
  { path: "/tools/inflation-calculator",          lastmod: "2026-10-20", changefreq: "monthly", priority: 0.6 },
  { path: "/privacy-policy",                      lastmod: "2026-10-20", changefreq: "yearly",  priority: 0.3 },
  { path: "/terms-of-service",                    lastmod: "2026-10-20", changefreq: "yearly",  priority: 0.3 },
  { path: "/refund-policy",                       lastmod: "2026-10-20", changefreq: "yearly",  priority: 0.3 },
  { path: "/contact",                             lastmod: "2026-10-20", changefreq: "yearly",  priority: 0.5 },
  { path: "/login",                               lastmod: "2026-10-20", changefreq: "yearly",  priority: 0.4 },
  { path: "/signup",                              lastmod: "2026-10-20", changefreq: "yearly",  priority: 0.5 },
];
