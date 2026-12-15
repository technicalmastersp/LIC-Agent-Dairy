// Guards the "every language has its own URL" system: the pure URL rules, the Node-script mirror of
// them, the URL-driven LanguageProvider, the localized router wrappers, <SEO> canonical/hreflang tags,
// and that sitemap.xml / robots.txt / prerendered snapshots agree with all of it.
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, waitFor, act, cleanup, configure  } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import fs from "node:fs";
import path from "node:path";
import { MemoryRouter, Route, useSearchParams } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { LanguageProvider, useLanguage } from "@/hooks/useLanguage";
import { Link, LocalizedRoutes, Navigate, useLocation, useNavigate } from "@/i18n/router";
import {
  PREFIXED_LANGUAGES,
  absoluteUrl,
  getLanguageFromPath,
  getStoredLanguageRedirect,
  localizePath,
  stripLanguagePrefix,
  switchLanguagePath,
} from "@/i18n/routing";
import { LANGUAGES, DEFAULT_LANGUAGE } from "@/i18n/languages";
import { setActiveLanguage } from "@/i18n/format";
import SEO from "@/components/SEO";
import * as nodeRouting from "../../scripts/i18nRouting.mjs";
import { PUBLIC_ROUTES } from "../../scripts/publicRoutes.mjs";

// The Hindi pack is a lazy chunk; on a busy machine the default 1s async wait is too tight.
configure({ asyncUtilTimeout: 10_000 });
const ROOT = path.resolve(__dirname, "../..");
const BASE = "https://policyniketan.com";

beforeEach(() => {
  localStorage.clear();
  setActiveLanguage("en");
  document.head.innerHTML = "";
});

describe("URL rules (src/i18n/routing.ts)", () => {
  it("English is never prefixed; every other language is", () => {
    expect(PREFIXED_LANGUAGES).toEqual(LANGUAGES.map((l) => l.code).filter((c) => c !== DEFAULT_LANGUAGE));
    expect(localizePath("/about", "en")).toBe("/about");
    expect(localizePath("/", "en")).toBe("/");
    expect(localizePath("/about", "hi")).toBe("/hi/about");
    expect(localizePath("/", "hi")).toBe("/hi/");
    expect(localizePath("/tools/sip-calculator?x=1#r", "hi")).toBe("/hi/tools/sip-calculator?x=1#r");
    expect(localizePath("/?ref=ABC", "hi")).toBe("/hi/?ref=ABC");
  });
  it("leaves non-app and relative targets alone and is idempotent", () => {
    for (const to of ["#top", "?tab=2", "mailto:a@b.c", "tel:100", "https://example.com/x", "//cdn.example.com/x", "relative", "../up", ""]) {
      expect(localizePath(to, "hi"), to).toBe(to);
    }
    expect(localizePath("/hi/about", "hi")).toBe("/hi/about");
    expect(localizePath(localizePath("/about", "hi"), "hi")).toBe("/hi/about");
  });
  it("detects the language by whole path segment only", () => {
    expect(getLanguageFromPath("/hi")).toBe("hi");
    expect(getLanguageFromPath("/hi/")).toBe("hi");
    expect(getLanguageFromPath("/hi/about")).toBe("hi");
    for (const p of ["/", "/about", "/hindi", "/history", "/HI/about", "/en/about", "/x/hi/about"]) expect(getLanguageFromPath(p), p).toBeNull();
    expect(getLanguageFromPath(undefined as unknown as string)).toBeNull();
  });
  it("strips the prefix and switches a page between languages keeping query and hash", () => {
    expect(stripLanguagePrefix("/hi")).toBe("/");
    expect(stripLanguagePrefix("/hi/")).toBe("/");
    expect(stripLanguagePrefix("/hi/about")).toBe("/about");
    expect(stripLanguagePrefix("/about")).toBe("/about");
    expect(switchLanguagePath({ pathname: "/hi/about", search: "?a=1", hash: "#h" }, "en")).toBe("/about?a=1#h");
    expect(switchLanguagePath({ pathname: "/about", search: "?a=1" }, "hi")).toBe("/hi/about?a=1");
    expect(switchLanguagePath({ pathname: "/hi/" }, "en")).toBe("/");
    expect(switchLanguagePath({ pathname: "/" }, "hi")).toBe("/hi/");
  });
  it("builds absolute URLs: English unchanged, Hindi under /hi/", () => {
    expect(absoluteUrl("/", "en", BASE)).toBe(`${BASE}/`);
    expect(absoluteUrl("/about", "en", BASE)).toBe(`${BASE}/about`);
    expect(absoluteUrl("/", "hi", BASE)).toBe(`${BASE}/hi/`);
    expect(absoluteUrl("/about", "hi", BASE)).toBe(`${BASE}/hi/about`);
  });
  it("sends a visitor with a SAVED non-default language to it, and nobody else", () => {
    expect(getStoredLanguageRedirect({ pathname: "/", search: "?ref=X", hash: "" }, "hi")).toBe("/hi/?ref=X");
    expect(getStoredLanguageRedirect({ pathname: "/verify-email", search: "?token=t", hash: "#a" }, "hi")).toBe("/hi/verify-email?token=t#a");
    expect(getStoredLanguageRedirect({ pathname: "/about", search: "", hash: "" }, "en")).toBeNull();
    expect(getStoredLanguageRedirect({ pathname: "/hi/about", search: "", hash: "" }, "hi")).toBeNull();
    expect(getStoredLanguageRedirect({ pathname: "/hi/about", search: "", hash: "" }, "en")).toBeNull();
  });
});

describe("Node build-script mirror (scripts/i18nRouting.mjs) agrees with the app", () => {
  it("reads the same language registry", () => {
    expect(nodeRouting.LANGUAGE_CODES).toEqual(LANGUAGES.map((l) => l.code));
    expect(nodeRouting.DEFAULT_LANGUAGE).toBe(DEFAULT_LANGUAGE);
  });
  it("localizes every sample path identically", () => {
    const samples = ["/", "/about", "/tools/sip-calculator", "/x?y=1#z", "/hi/about", "#h", "?q", "mailto:a@b.c", "https://e.com", "//e.com", "rel"];
    for (const lang of LANGUAGES.map((l) => l.code)) {
      for (const s of samples) expect(nodeRouting.localizePath(s, lang), `${lang} ${s}`).toBe(localizePath(s, lang));
    }
    for (const p of ["/", "/hi", "/hi/", "/hi/about", "/about", "/hindi"]) {
      expect(nodeRouting.languageOfPath(p)).toBe(getLanguageFromPath(p) ?? DEFAULT_LANGUAGE);
    }
  });
});

const Where = () => {
  const { pathname, search } = useLocation();
  const { language } = useLanguage();
  return <div data-testid="where">{`${language}|${pathname}${search}`}</div>;
};

const Nav = () => {
  const navigate = useNavigate();
  return (
    <div>
      <Link to="/about">about-link</Link>
      <Link to={{ pathname: "/tools", search: "?a=1" }}>tools-link</Link>
      <Link to="https://example.com/x">external-link</Link>
      <button onClick={() => navigate("/our-plans?reason=expired")}>go-plans</button>
      <button onClick={() => navigate(-1)}>go-back</button>
    </div>
  );
};

const Form = () => {
  const [v, setV] = useState("");
  const { setLanguage } = useLanguage();
  return (
    <div>
      <input aria-label="draft" value={v} onChange={(e) => setV(e.target.value)} />
      <button onClick={() => setLanguage("hi")}>to-hi</button>
      <button onClick={() => setLanguage("en")}>to-en</button>
    </div>
  );
};

const Q = () => <div data-testid="q">{useSearchParams()[0].get("reason") ?? "none"}</div>;

const renderAt = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <LanguageProvider>
        <Where />
        <Nav />
        <LocalizedRoutes>
          <Route path="/" element={<Form />} />
          <Route path="/about" element={<Form />} />
          <Route path="/our-plans" element={<Q />} />
          <Route path="/old" element={<Navigate to="/about" replace />} />
          <Route path="*" element={<div>not found</div>} />
        </LocalizedRoutes>
      </LanguageProvider>
    </MemoryRouter>,
  );

describe("URL-driven LanguageProvider + localized router wrappers", () => {
  it("English URLs are untouched", () => {
    renderAt("/about");
    expect(screen.getByTestId("where").textContent).toBe("en|/about");
    expect(screen.getByText("about-link").getAttribute("href")).toBe("/about");
    expect(screen.getByText("tools-link").getAttribute("href")).toBe("/tools?a=1");
    expect(document.documentElement.lang).toBe("en");
  });
  it("/hi/… is Hindi: language from the URL, links prefixed, location is prefix-less, same route table", async () => {
    renderAt("/hi/about");
    await waitFor(() => expect(screen.getByTestId("where").textContent).toBe("hi|/about"));
    expect(screen.getByText("about-link").getAttribute("href")).toBe("/hi/about");
    expect(screen.getByText("tools-link").getAttribute("href")).toBe("/hi/tools?a=1");
    expect(screen.getByText("external-link").getAttribute("href")).toBe("https://example.com/x");
    expect(screen.getByLabelText("draft")).toBeTruthy(); // /hi/about matched the /about route
    expect(document.documentElement.lang).toBe("hi");
    expect(localStorage.getItem("language")).toBeNull(); // visiting a URL does not overwrite the saved choice
  });
  it("/hi/ is the Hindi home; unknown prefixes are a 404, not a language", async () => {
    renderAt("/hi/");
    await waitFor(() => expect(screen.getByTestId("where").textContent).toBe("hi|/"));
    expect(screen.getByLabelText("draft")).toBeTruthy();
    cleanup();
    renderAt("/fr/about");
    expect(screen.getByText("not found")).toBeTruthy();
  });
  it("navigate() and <Navigate> stay inside the current language; numeric navigate passes through", async () => {
    const user = userEvent.setup();
    renderAt("/hi/about");
    await waitFor(() => expect(screen.getByTestId("where").textContent).toBe("hi|/about"));
    await user.click(screen.getByText("go-plans"));
    expect(screen.getByTestId("where").textContent).toBe("hi|/our-plans?reason=expired");
    expect(screen.getByTestId("q").textContent).toBe("expired");
    await user.click(screen.getByText("go-back"));
    expect(screen.getByTestId("where").textContent).toBe("hi|/about");
    cleanup();
    renderAt("/hi/old");
    await waitFor(() => expect(screen.getByTestId("where").textContent).toBe("hi|/about"));
  });
  it("switching language navigates to the other language's URL, saves the choice, and does NOT remount the page", async () => {
    const user = userEvent.setup();
    renderAt("/about");
    await user.type(screen.getByLabelText("draft"), "half-filled form");
    await user.click(screen.getByText("to-hi"));
    await waitFor(() => expect(screen.getByTestId("where").textContent).toBe("hi|/about"));
    expect(screen.getByText("about-link").getAttribute("href")).toBe("/hi/about");
    expect(localStorage.getItem("language")).toBe("hi");
    expect((screen.getByLabelText("draft") as HTMLInputElement).value).toBe("half-filled form");
    await user.click(screen.getByText("to-en"));
    await waitFor(() => expect(screen.getByTestId("where").textContent).toBe("en|/about"));
    expect(screen.getByText("about-link").getAttribute("href")).toBe("/about");
    expect(localStorage.getItem("language")).toBe("en");
    expect((screen.getByLabelText("draft") as HTMLInputElement).value).toBe("half-filled form");
    await act(async () => {});
  });
});

const headOf = (url: string, props: { path: string; noindex?: boolean }) => {
  const helmetContext = {};
  render(
    <HelmetProvider context={helmetContext}>
      <MemoryRouter initialEntries={[url]}>
        <LanguageProvider>
          <SEO title="T" description="D" {...props} />
        </LanguageProvider>
      </MemoryRouter>
    </HelmetProvider>,
  );
  return helmetContext as { helmet?: unknown };
};

const tags = (sel: string) => Array.from(document.head.querySelectorAll(sel));
const hreflangs = () => Object.fromEntries(tags('link[rel="alternate"][hreflang]').map((l) => [l.getAttribute("hreflang"), l.getAttribute("href")]));

describe("<SEO> canonical, og and hreflang per language", () => {
  it("English page: canonical unchanged (no prefix) + en/hi/x-default cluster", async () => {
    headOf("/about", { path: "/about" });
    await waitFor(() => expect(tags('link[rel="canonical"]').length).toBe(1));
    expect(tags('link[rel="canonical"]')[0].getAttribute("href")).toBe(`${BASE}/about`);
    expect(hreflangs()).toEqual({ en: `${BASE}/about`, hi: `${BASE}/hi/about`, "x-default": `${BASE}/about` });
    expect(tags('meta[property="og:url"]')[0].getAttribute("content")).toBe(`${BASE}/about`);
    expect(tags('meta[property="og:locale"]')[0].getAttribute("content")).toBe("en_IN");
  });
  it("Hindi page is canonical to ITSELF and lists the same cluster", async () => {
    // The standalone provider keeps the language off the URL, so drive Hindi through a routed provider.
    const helmetContext = {};
    render(
      <HelmetProvider context={helmetContext}>
        <MemoryRouter initialEntries={["/hi/about"]}>
          <LanguageProvider>
            <SEO title="T" description="D" path="/about" />
          </LanguageProvider>
        </MemoryRouter>
      </HelmetProvider>,
    );
    await waitFor(() => expect(tags('link[rel="canonical"]').length).toBe(1));
    expect(tags('link[rel="canonical"]')[0].getAttribute("href")).toBe(`${BASE}/hi/about`);
    expect(hreflangs()).toEqual({ en: `${BASE}/about`, hi: `${BASE}/hi/about`, "x-default": `${BASE}/about` });
    expect(tags('meta[property="og:locale"]')[0].getAttribute("content")).toBe("hi_IN");
    expect(tags('meta[property="og:locale:alternate"]').map((m) => m.getAttribute("content"))).toEqual(["en_IN"]);
  });
  it("Hindi home canonical is /hi/ (trailing slash), English home stays /", async () => {
    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/hi/"]}>
          <LanguageProvider>
            <SEO title="T" description="D" path="/" />
          </LanguageProvider>
        </MemoryRouter>
      </HelmetProvider>,
    );
    await waitFor(() => expect(tags('link[rel="canonical"]').length).toBe(1));
    expect(tags('link[rel="canonical"]')[0].getAttribute("href")).toBe(`${BASE}/hi/`);
    expect(hreflangs()).toEqual({ en: `${BASE}/`, hi: `${BASE}/hi/`, "x-default": `${BASE}/` });
  });
  it("English-only page (legal) viewed under /hi/: canonical = the English original, no hreflang cluster", async () => {
    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/hi/privacy-policy"]}>
          <LanguageProvider>
            <SEO title="T" description="D" path="/privacy-policy" />
          </LanguageProvider>
        </MemoryRouter>
      </HelmetProvider>,
    );
    await waitFor(() => expect(tags('link[rel="canonical"]').length).toBe(1));
    expect(tags('link[rel="canonical"]')[0].getAttribute("href")).toBe(`${BASE}/privacy-policy`);
    expect(tags('link[rel="alternate"][hreflang]')).toHaveLength(0);
    expect(tags('meta[property="og:locale"]')[0].getAttribute("content")).toBe("en_IN");
    expect(tags('meta[property="og:locale:alternate"]')).toHaveLength(0);
  });
  it("noindex pages carry no hreflang", async () => {
    headOf("/forgot-password", { path: "/forgot-password", noindex: true });
    await waitFor(() => expect(tags('meta[name="robots"]').length).toBe(1));
    expect(tags('meta[name="robots"]')[0].getAttribute("content")).toBe("noindex, nofollow");
    expect(tags('link[rel="alternate"][hreflang]')).toHaveLength(0);
  });
});

describe("static SEO assets agree with the language URLs", () => {
  const sitemap = fs.readFileSync(path.join(ROOT, "public/sitemap.xml"), "utf8");
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

  it("sitemap.xml lists every route in every language it is published in — and only those", () => {
    const expected = new Set<string>();
    for (const r of PUBLIC_ROUTES as { path: string; languages?: string[] }[]) {
      for (const lang of nodeRouting.routeLanguages(r)) expected.add(`${BASE}${localizePath(r.path, lang as "en" | "hi")}`);
    }
    expect(new Set(locs)).toEqual(expected);
    expect(locs.length).toBe(new Set(locs).size);
    expect(locs).toContain(`${BASE}/hi/`);
    expect(locs).not.toContain(`${BASE}/hi/privacy-policy`);
    expect(locs).toContain(`${BASE}/privacy-policy`);
  });
  it("every sitemap URL carries the complete, reciprocal hreflang cluster", () => {
    const blocks = sitemap.split("<url>").slice(1);
    for (const b of blocks) {
      const loc = /<loc>([^<]+)<\/loc>/.exec(b)![1];
      const alts = [...b.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]]);
      if (/\/(privacy-policy|terms-of-service|refund-policy)$/.test(loc)) {
        expect(alts, loc).toEqual([]);
      } else {
        expect(alts.map((a) => a[0]).sort(), loc).toEqual(["en", "hi", "x-default"]);
        expect(alts.map((a) => a[1]), loc).toContain(loc); // lists itself
      }
    }
  });
  it("robots.txt blocks every private route under every language prefix too", () => {
    const robots = fs.readFileSync(path.join(ROOT, "public/robots.txt"), "utf8");
    const disallows = robots.split("\n").filter((l) => l.startsWith("Disallow: ")).map((l) => l.slice(10));
    const english = disallows.filter((d) => !d.startsWith("/api") && !PREFIXED_LANGUAGES.some((l) => d.startsWith(`/${l}/`)));
    expect(english.length).toBeGreaterThan(10);
    for (const lang of PREFIXED_LANGUAGES) {
      for (const d of english) expect(disallows, `/${lang}${d}`).toContain(`/${lang}${d}`);
    }
    // …and no public route is accidentally blocked
    for (const l of ["", ...PREFIXED_LANGUAGES.map((x) => `/${x}`)]) {
      for (const r of PUBLIC_ROUTES as { path: string }[]) {
        const p = `${l}${r.path === "/" && l ? "/" : r.path}`;
        expect(disallows.some((d) => !d.endsWith("*") && p.startsWith(d) && d !== "/"), p).toBe(false);
      }
    }
  });
  it("every published Hindi page has a committed, valid prerendered snapshot", () => {
    for (const r of PUBLIC_ROUTES as { path: string; languages?: string[] }[]) {
      for (const lang of nodeRouting.routeLanguages(r)) {
        const route = nodeRouting.routePathFor(r, lang);
        const file = path.join(ROOT, "prerendered", `${nodeRouting.snapshotFileName(route)}.json`);
        expect(fs.existsSync(file), `missing ${file}`).toBe(true);
        const snap = JSON.parse(fs.readFileSync(file, "utf8"));
        expect(snap.route).toBe(route);
        expect(snap.canonical).toBe(`${BASE}${route}`);
        const og = Object.fromEntries(snap.ogAndTwitterMeta.map((m: { key: string; value: string }) => [m.key, m.value]));
        expect(og["og:url"]).toBe(`${BASE}${route}`);
        expect(og["og:locale"]).toBe(LANGUAGES.find((l) => l.code === lang)!.ogLocale);
        if (lang !== DEFAULT_LANGUAGE) {
          // no un-prefixed in-app link may leak into a Hindi snapshot
          const leaked = [...snap.rootHtml.matchAll(/href="(\/[^"]*)"/g)].map((m) => m[1]).filter((h) => !getLanguageFromPath(h) && !/\.[a-z0-9]+(\?|$)/i.test(h));
          expect(leaked, route).toEqual([]);
        }
      }
    }
  });
});
