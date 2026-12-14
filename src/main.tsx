import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import { Analytics } from "@vercel/analytics/react";
import * as Sentry from "@sentry/react";
import App from "./App.tsx";
import { getStoredLanguage } from "./i18n/storage";
import { getLanguageFromPath, getStoredLanguageRedirect, stripLanguagePrefix } from "./i18n/routing";
import "./index.css";

// Error monitoring — only active in production builds with a DSN configured.
// Skipping this in dev keeps local errors out of your Sentry quota, and
// skipping it when VITE_SENTRY_DSN is unset means an incomplete local
// .env never breaks the app; Sentry.init() with no DSN is a documented
// no-op, but gating explicitly here makes that intent visible rather than
// relying on it silently.
if (import.meta.env.PROD && import.meta.env.VITE_SENTRY_DSN) {
  Sentry.init({
    dsn: import.meta.env.VITE_SENTRY_DSN,
    environment: import.meta.env.MODE,
  });
}

// Dev-only automated accessibility audit. import.meta.env.DEV is statically
// replaced at build time, so this whole block (and the @axe-core/react +
// react-dom imports it pulls in) is dead-code-eliminated from production
// builds — it never ships to users.
if (import.meta.env.DEV) {
  Promise.all([import("react"), import("react-dom"), import("@axe-core/react")]).then(
    ([React, ReactDOM, axe]) => {
      axe.default(React.default, ReactDOM.default, 1000);
    }
  );
}

// Every language has its own URL ("/hi/…" is Hindi; English stays unprefixed). A visitor who has
// explicitly chosen Hindi before but opens an unprefixed URL (bookmark, typed address, an
// English link someone sent) is moved to the same page under /hi/ BEFORE React mounts — so
// there is no flash of English and the router starts on the right URL. Search-engine crawlers
// have no saved preference, so they are never redirected and always get the URL they asked for.
const languageRedirect = getStoredLanguageRedirect(window.location, getStoredLanguage());
if (languageRedirect) {
  window.history.replaceState(window.history.state, "", languageRedirect);
}

const container = document.getElementById("root")!;

// Prerendered public pages (see scripts/prerender.mjs) bake real, visible
// markup into #root so crawlers see actual content on the first HTML
// fetch. But createRoot() — unlike React 17's ReactDOM.render(), and
// unlike hydrateRoot() — does NOT clear a container's existing children
// before rendering; it only manages nodes it creates itself. Left as-is,
// that prerendered markup would stay in the DOM forever, with React's own
// tree rendered *alongside* it rather than replacing it — exactly the
// "stacked" duplicate content (leftover public navbar, an auth-redirect
// that looks like it never fired) seen after login. Clearing the
// container first restores plain client-side rendering for real visitors,
// while crawlers — which never run this JS — still see the prerendered
// content in the raw HTML.
container.innerHTML = "";

// The prerendered HTML ships static canonical + hreflang tags for crawlers that never run JS. Once the
// app runs, <SEO> (react-helmet) is the single owner of those tags. Leaving the static copies in <head>
// would put TWO canonicals (and doubled hreflang) in the document — and after an in-app language or
// page switch the stale first one would still point at the page the visitor originally landed on.
// Removing them is safe: Helmet re-adds the correct ones in the same render, and non-JS crawlers
// have already received the static ones in the raw HTML.
document.head
  .querySelectorAll('link[rel="canonical"]:not([data-rh]), link[rel="alternate"][hreflang]:not([data-rh])')
  .forEach((el) => el.remove());

createRoot(container).render(
  <HelmetProvider>
    <App />
    {/* Vercel Web Analytics — cookieless page-view tracking. SPA route
        changes are picked up automatically via the History API.
        beforeSend strips query strings/hashes (e.g. /verify-email?token=…)
        and masks admin user IDs (in every language's URL space) so tokens and IDs are never sent. */}
    <Analytics
      beforeSend={(event) => {
        const url = new URL(event.url);
        url.search = "";
        url.hash = "";
        // The language prefix ("/hi") is kept as-is; only the language-less part is masked.
        const lang = getLanguageFromPath(url.pathname);
        url.pathname =
          (lang ? `/${lang}` : "") +
          stripLanguagePrefix(url.pathname).replace(
            /^(\/admin\/(?:users|admins))\/[^/]+$/,
            "$1/:userId"
          );
        return { ...event, url: url.toString() };
      }}
    />
  </HelmetProvider>
);