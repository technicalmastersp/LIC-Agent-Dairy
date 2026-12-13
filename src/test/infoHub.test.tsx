// Info Hub (/policy-niketan-info-hub): the verified glossary sections and articles added on top of
// the original four sections. Data checks guard the things a reader or crawler would trip over
// (dead anchors, unknown sources, malformed UINs, wrong example arithmetic); render checks prove
// the original sections are untouched and the new ones behave like them (search, anchors, links).
import { describe, it, expect, vi, beforeEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { render, screen, fireEvent, within, act } from "@testing-library/react";
import { LanguageProvider } from "@/hooks/useLanguage";
import en from "@/i18n/locales/en/hub.json";
import hi from "@/i18n/locales/hi/hub.json";
import { buildArticles, buildGlossarySections, HUB_REVIEWED } from "@/config/infoHubContent";
import { HUB_SOURCES } from "@/config/infoHubSources";
import { slugify } from "@/components/infohub/hubUtils";
import LicInfoHub from "@/pages/LicInfoHub";

const h = vi.hoisted(() => ({ seo: null as null | { jsonLd?: Record<string, unknown> } }));
vi.mock("@/components/SEO", () => ({ default: (p: { jsonLd?: Record<string, unknown> }) => { h.seo = p; return null; } }));
vi.mock("@/components/Navigation", () => ({ default: () => null }));
vi.mock("@/components/Footer", () => ({ default: () => null }));

// identity translator that reads the English file, like the real fallback
const t = ((key: string) => (en as Record<string, string>)[key.replace(/^hub\./, "")] ?? key) as Parameters<typeof buildGlossarySections>[0];
const sections = buildGlossarySections(t);
const newTerms = Object.values(sections).flat();
const articles = buildArticles(t);

const ORIGINAL_COUNTS = { Insurance_Abbreviations: 29, Insurance_Internal_Codes: 16, Private_Insurers: 6, Common_Policy_Terms: 13 };
const ORIGINAL_TOTAL = 64;

describe("content integrity", () => {
  it("has the five requested sections and six articles", () => {
    expect(Object.keys(sections)).toEqual(["Insurer_Terms", "Product_Terms", "Health_Terms", "Motor_Terms", "Claim_Terms"]);
    Object.values(sections).forEach((items) => expect(items.length).toBeGreaterThan(5));
    expect(articles).toHaveLength(6);
  });

  it("gives every term a unique anchor id that does not collide with an existing entry", async () => {
    const page = (await import("node:fs")).readFileSync("src/pages/LicInfoHub.tsx", "utf8");
    const existing = [...page.matchAll(/abbreviation: (['"])(.+?)\1/g)].map((m) => slugify(m[2]));
    expect(existing).toHaveLength(ORIGINAL_TOTAL);
    expect(new Set(existing).size).toBe(existing.length);
    const ids = newTerms.map((i) => i.id!);
    expect(new Set(ids).size).toBe(ids.length);
    ids.forEach((id) => expect(existing).not.toContain(id));
  });

  it("only links to related entries that exist", async () => {
    const page = (await import("node:fs")).readFileSync("src/pages/LicInfoHub.tsx", "utf8");
    const all = new Set([...[...page.matchAll(/abbreviation: (['"])(.+?)\1/g)].map((m) => slugify(m[2])), ...newTerms.map((i) => i.id!)]);
    newTerms.forEach((i) => i.related!.forEach((r) => expect(all.has(r), `${i.id} → ${r}`).toBe(true)));
    articles.forEach((a) => a.related.forEach((r) => expect(all.has(r), `${a.id} → ${r}`).toBe(true)));
  });

  it("cites a known source and a valid review date for every entry and article", () => {
    const isoOk = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && Date.parse(d) <= Date.now() + 86_400_000;
    newTerms.forEach((i) => {
      expect(i.sources!.length, i.id).toBeGreaterThan(0);
      i.sources!.forEach((s) => expect(HUB_SOURCES[s], `${i.id}: ${s}`).toBeTruthy());
      expect(isoOk(i.reviewed!), i.id).toBe(true);
      expect(i.description.length, i.id).toBeGreaterThan(40);
    });
    articles.forEach((a) => {
      expect(a.sources.length, a.id).toBeGreaterThan(0);
      expect(isoOk(a.reviewed), a.id).toBe(true);
      expect(a.blocks.some((b) => b.kind === "ex"), `${a.id} needs a worked example`).toBe(true);
    });
    expect(HUB_REVIEWED).toBe(articles[0].reviewed);
  });

  it("uses well-formed https source URLs", () => {
    Object.entries(HUB_SOURCES).forEach(([id, s]) => {
      expect(() => new URL(s.url), id).not.toThrow();
      expect(new URL(s.url).protocol, id).toBe("https:");
      expect(s.short.length).toBeGreaterThan(3);
    });
  });

  it("writes every UIN in IRDAI's format (3 digits, product letter, 3 digits, V, 2 digits)", () => {
    const text = Object.entries(en).filter(([k]) => /^(glossary|article)/.test(k)).map(([, v]) => v as string).join("\n")
      + newTerms.map((i) => i.full_form).join("\n");
    const uins = [...text.matchAll(/\b\d{3}[A-Z]\d{3}V\d{2}\b/g)].map((m) => m[0]);
    expect(uins.length).toBeGreaterThan(5);
    uins.forEach((u) => expect(u).toMatch(/^\d{3}[LNABGY]\d{3}V\d{2}$/));
  });

  it("keeps the worked-example arithmetic correct", () => {
    const body = (id: string) => articles.find((a) => a.id === id)!.blocks.flatMap((b) => (b.kind === "ex" ? b.paras : [])).join(" ");
    const inr = (n: number) => n.toLocaleString("en-IN");
    const life = body("missed-premium-grace-lapse-revival");
    expect(life).toContain(`₹${inr((10_00_000 * 5) / 20)}`);
    expect(new Date(Date.UTC(2026, 0, 10) + 30 * 864e5).toISOString().slice(0, 10)).toBe("2026-02-09");   // "up to 9 February"
    expect(new Date(Date.UTC(2026, 0, 10) + 15 * 864e5).toISOString().slice(0, 10)).toBe("2026-01-25");   // "ends on 25 January"
    const motor = body("reading-a-motor-insurance-policy");
    expect(motor).toContain(`₹${inr(14000 * 0.35)}`);
    expect(motor).toContain(`₹${inr(14000 - 14000 * 0.35)}`);
    const claims = body("claim-timelines-and-your-rights");
    expect(new Date(Date.UTC(2026, 2, 3) + 15 * 864e5).toISOString().slice(0, 10)).toBe("2026-03-18");
    expect(new Date(Date.UTC(2026, 2, 3) + 45 * 864e5).toISOString().slice(0, 10)).toBe("2026-04-17");
    expect(claims).toContain(`₹${inr(Math.round((10_00_000 * 0.0875 * 25) / 365))}`);
    expect(body("cashless-reimbursement-health-claims")).toContain("20 January");
  });

  it("translates the interface labels into Hindi with matching placeholders", () => {
    ["insurerSpecificPolicyTerms", "productTermsLicPrivate", "healthInsuranceTerms", "motorInsuranceTerms", "claimRelatedTerms", "inDepthArticles",
     "howToReadThisPage", "howToReadThisPageBody", "sourcesLabel", "lastReviewedOn", "relatedTerms", "referencesTitle", "articlesIntro", "relatedGlossaryTerms", "opensInNewTab",
    ].forEach((k) => expect((hi as Record<string, string>)[k], k).toBeTruthy());
    expect((hi as Record<string, string>).lastReviewedOn).toContain("{{date}}");
  });
});

const renderHub = () => render(<LanguageProvider><MemoryRouter><LicInfoHub /></MemoryRouter></LanguageProvider>);
beforeEach(() => { document.body.innerHTML = ""; localStorage.clear(); localStorage.setItem("language", "en"); h.seo = null; });

describe("Info Hub page", () => {
  it("keeps all original sections and entries and adds the new ones", async () => {
    renderHub();
    for (const id of Object.keys(ORIGINAL_COUNTS)) expect(document.getElementById(id), id).toBeTruthy();
    Object.entries(ORIGINAL_COUNTS).forEach(([id, n]) => expect(document.getElementById(id)!.querySelectorAll("[id^='term-']").length, id).toBe(n));
    for (const id of Object.keys(sections)) {
      expect(document.getElementById(id), id).toBeTruthy();
      expect(document.getElementById(id)!.querySelectorAll("[id^='term-']").length).toBe((sections as Record<string, unknown[]>)[id].length);
    }
    expect(document.getElementById("Articles")!.querySelectorAll("details")).toHaveLength(6);
    expect(screen.getByRole("note")).toHaveTextContent(/Source/);
  });

  it("shows article text in the page even while collapsed (crawlable) and cites its references", () => {
    renderHub();
    const art = document.getElementById("article-reading-a-motor-insurance-policy") as HTMLDetailsElement;
    expect(art.open).toBe(false);
    expect(art.textContent).toContain("Insured's Declared Value");
    expect(art.textContent).toContain("References");
    expect(art.querySelectorAll("a[href^='https://']").length).toBeGreaterThanOrEqual(3);
    art.querySelectorAll("a[href^='https://']").forEach((a) => expect(a.getAttribute("rel")).toContain("noopener"));
  });

  it("shows sources, review date and related links on a verified card", () => {
    renderHub();
    const card = document.getElementById("term-moratorium-period")!;
    expect(card.textContent).toMatch(/IRDAI Health Master Circular/);
    expect(within(card).getByText(/Last reviewed/)).toBeTruthy();
    expect(within(card).getByRole("button", { name: "Portability" })).toBeTruthy();
    // original entries carry no source line and are unchanged in structure
    expect(document.getElementById("term-grace-period")!.querySelector("time")).toBeNull();
  });

  it("searches across the new sections and articles, and the match count includes them", () => {
    renderHub();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "moratorium" } });
    expect(document.getElementById("term-moratorium-period")).toBeTruthy();
    expect(document.getElementById("article-health-waiting-periods-ped-moratorium")).toBeTruthy();
    expect(document.getElementById("article-reading-a-motor-insurance-policy")).toBeNull();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "zzzz-no-such-term" } });
    expect(document.getElementById("Articles")).toBeNull();
  });

  it("a related-term link clears the search, scrolls to the target and highlights it", () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    renderHub();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "no claim bonus" } });
    const card = document.getElementById("term-no-claim-bonus-motor")!;
    expect(document.getElementById("term-loyalty-additions")).toBeNull();   // filtered out by the search
    fireEvent.click(within(card).getByRole("button", { name: "NCB" }));
    expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe("");
    const target = document.getElementById("term-ncb")!;
    expect(target.className).toContain("ring-2");
    expect(scroll).toHaveBeenCalled();
  });

  it("publishes every term and article in the structured data without changing its root type", () => {
    renderHub();
    const ld = h.seo!.jsonLd as { "@type": string; hasDefinedTerm: { url: string }[]; hasPart: { "@type": string; dateModified: string; citation: unknown[] }[] };
    expect(ld["@type"]).toBe("DefinedTermSet");
    expect(ld.hasDefinedTerm).toHaveLength(ORIGINAL_TOTAL + newTerms.length);
    ld.hasDefinedTerm.forEach((d) => expect(d.url).toMatch(/^https:\/\/.+#term-/));
    expect(ld.hasPart).toHaveLength(6);
    ld.hasPart.forEach((a) => { expect(a["@type"]).toBe("Article"); expect(a.dateModified).toBe(HUB_REVIEWED); expect(a.citation.length).toBeGreaterThan(0); });
  });

  it("in Hindi the interface labels, glossary entries and articles are all in Hindi", async () => {
    localStorage.setItem("language", "hi");
    renderHub();
    await screen.findByText((hi as Record<string, string>).inDepthArticles, { selector: "h2" });
    const card = document.getElementById("term-moratorium-period")!;
    expect(card.textContent).toContain((hi as Record<string, string>).glossaryMoratoriumPeriod);
    expect(card.textContent).toContain((hi as Record<string, string>).ffMoratoriumPeriod);
    expect(card.textContent).not.toContain("60 continuous months");
    // the English headword stays, so anchors, related links and English search keep working
    expect(card.querySelector("h3")!.textContent).toBe("Moratorium Period");
    // acronym cards show the Hindi name with the official English expansion in brackets
    expect(document.getElementById("term-doc")!.textContent).toContain("(Date of Commencement)");
    await act(async () => {});
  });
});

describe("Hindi translation completeness", () => {
  const norm = (v: string) => [...v.matchAll(/\d[\d,.]*/g)].map((m) => m[0].replace(/[.,]+$/, "")).sort().join("|");
  const keys = Object.keys(en).filter((k) => /^(glossary|article|ff)/.test(k));

  it("translates every glossary, article and full-form key", () => {
    expect(keys.length).toBeGreaterThan(300);
    keys.forEach((k) => expect((hi as Record<string, string>)[k], k).toBeTruthy());
  });

  it("keeps every figure, rupee amount and percentage exactly as in English", () => {
    // "—" means the English card shows no sub-heading; the Hindi name is extra, so there is nothing to compare.
    keys.filter((k) => (en as Record<string, string>)[k] !== "—").forEach((k) => {
      const e = (en as Record<string, string>)[k];
      const h = (hi as Record<string, string>)[k];
      expect(norm(h), k).toBe(norm(e));
      expect((h.match(/[₹%]/g) ?? []).length, k).toBe((e.match(/[₹%]/g) ?? []).length);
    });
  });
});
