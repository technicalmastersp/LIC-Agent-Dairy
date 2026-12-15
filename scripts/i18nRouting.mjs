// Language-URL rules for the Node build scripts (sitemap, prerender, copy-prerendered).
// Plain .mjs on purpose: those scripts run with bare `node` and cannot import TypeScript.
//
// This mirrors src/i18n/routing.ts (the typed version the app uses) —
// src/test/languageRouting.test.ts runs both over the same inputs so they can't drift.
//
// The language list is NOT repeated here: it is read from src/i18n/languages.ts, so
// `npm run i18n:add` for a new language automatically extends the sitemap, hreflang
// and prerender output too.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REGISTRY = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src/i18n/languages.ts");
const registrySource = fs.readFileSync(REGISTRY, "utf8");

/** Every registered language code, in registry order ("en", "hi", …). */
export const LANGUAGE_CODES = [...registrySource.matchAll(/\bcode:\s*"([^"]+)"\s*,\s*name:/g)].map((m) => m[1]);

/** The unprefixed language (English). */
export const DEFAULT_LANGUAGE = (registrySource.match(/DEFAULT_LANGUAGE:\s*Language\s*=\s*"([^"]+)"/) || [])[1];

if (!LANGUAGE_CODES.length || !DEFAULT_LANGUAGE || !LANGUAGE_CODES.includes(DEFAULT_LANGUAGE)) {
  throw new Error(`[i18nRouting] Could not read the language registry from ${REGISTRY}`);
}

/** Languages served under "/<code>" (all but the default). */
export const PREFIXED_LANGUAGES = LANGUAGE_CODES.filter((c) => c !== DEFAULT_LANGUAGE);

/** "hi" for "/hi" or "/hi/…", DEFAULT_LANGUAGE for everything else. */
export function languageOfPath(pathname) {
  for (const lang of PREFIXED_LANGUAGES) {
    if (pathname === `/${lang}` || pathname.startsWith(`/${lang}/`)) return lang;
  }
  return DEFAULT_LANGUAGE;
}

/** Same contract as localizePath() in src/i18n/routing.ts. */
export function localizePath(to, lang) {
  if (lang === DEFAULT_LANGUAGE) return to;
  const i = to.search(/[?#]/);
  const pathPart = i === -1 ? to : to.slice(0, i);
  const suffix = i === -1 ? "" : to.slice(i);
  if (!pathPart.startsWith("/") || pathPart.startsWith("//")) return to;
  if (languageOfPath(pathPart) !== DEFAULT_LANGUAGE) return to;
  return `${pathPart === "/" ? `/${lang}/` : `/${lang}${pathPart}`}${suffix}`;
}

/**
 * The languages a PUBLIC_ROUTES entry is published in. An entry may restrict itself with
 * `languages: ["en"]` (used for pages whose body is not translated — publishing them under
 * /hi/ would only create duplicate English content).
 */
export function routeLanguages(route) {
  return route.languages ? LANGUAGE_CODES.filter((c) => route.languages.includes(c)) : LANGUAGE_CODES;
}

/** Path of `route` in `lang`: ("/about","hi") -> "/hi/about", ("/","hi") -> "/hi/". */
export const routePathFor = (route, lang) => localizePath(route.path, lang);

/**
 * The hreflang cluster for a route: one entry per published language plus x-default (the
 * default language). Empty when the page exists in a single language — hreflang only makes
 * sense between real alternatives. Every page in a cluster must list the SAME cluster
 * (including itself), which is why this is computed from the route, never per page.
 */
export function hreflangAlternates(route, baseUrl) {
  const langs = routeLanguages(route);
  if (langs.length < 2) return [];
  const url = (lang) => `${baseUrl}${routePathFor(route, lang)}`;
  const alternates = langs.map((lang) => ({ hreflang: lang, href: url(lang) }));
  if (langs.includes(DEFAULT_LANGUAGE)) alternates.push({ hreflang: "x-default", href: url(DEFAULT_LANGUAGE) });
  return alternates;
}

/** prerendered/<name>.json for a snapshot route: "/" -> "home", "/hi/" -> "hi", "/hi/tools/x" -> "hi__tools__x". */
export function snapshotFileName(route) {
  if (route === "/") return "home";
  return route.replace(/^\//, "").replace(/\/$/, "").replace(/\//g, "__");
}
