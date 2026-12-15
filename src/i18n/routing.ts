// src/i18n/routing.ts
//
// URL <-> language rules. Pure functions (no React, no router) so they can be
// used by components, the API client, main.tsx and tests alike.
//
// THE RULE
//   • English (DEFAULT_LANGUAGE) lives at the root and is NEVER prefixed:
//       /            /about            /tools/sip-calculator
//   • Every other language lives under "/<code>":
//       /hi/         /hi/about         /hi/tools/sip-calculator
//   • The URL is the source of truth for the language of a page. localStorage
//     only remembers the user's explicit choice so a returning visitor is sent
//     to their language (see getStoredLanguageRedirect) — crawlers carry no
//     storage, so they always get exactly the URL they asked for.
//
// A language added to src/i18n/languages.ts gets its prefix automatically.
//
// scripts/i18nRouting.mjs mirrors localizePath() for the Node build scripts
// (sitemap, prerender); src/test/languageRouting.test.ts keeps the two in
// lock-step.
import { DEFAULT_LANGUAGE, LANGUAGES, LANGUAGE_STORAGE_KEY, isSupportedLanguage, type Language } from "./languages";

/** Every language that is served under a URL prefix (all but the default). */
export const PREFIXED_LANGUAGES: readonly Language[] = LANGUAGES.map((l) => l.code).filter(
  (code) => code !== DEFAULT_LANGUAGE,
);

/** "" for the default language, "/hi" for Hindi. */
export const languagePathPrefix = (lang: Language): string => (lang === DEFAULT_LANGUAGE ? "" : `/${lang}`);

/**
 * The language a pathname is prefixed with, or null when it has no language prefix
 * (which means "the default language"). Matches whole segments only:
 * "/hi" and "/hi/about" are Hindi; "/hindi" and "/history" are not.
 */
export function getLanguageFromPath(pathname: string): Language | null {
  if (typeof pathname !== "string") return null;
  for (const lang of PREFIXED_LANGUAGES) {
    const prefix = `/${lang}`;
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) return lang;
  }
  return null;
}

/** "/hi/about" -> "/about", "/hi" or "/hi/" -> "/", anything unprefixed is returned unchanged. */
export function stripLanguagePrefix(pathname: string): string {
  const lang = getLanguageFromPath(pathname);
  if (!lang) return pathname;
  const rest = pathname.slice(lang.length + 1);
  return rest === "" || rest === "/" ? "/" : rest;
}

const splitSuffix = (to: string): [string, string] => {
  const i = to.search(/[?#]/);
  return i === -1 ? [to, ""] : [to.slice(0, i), to.slice(i)];
};

/**
 * Puts an in-app absolute path ("/about", "/tools?x=1#y") into `lang`.
 *   • default language -> returned untouched (English URLs never change)
 *   • "/" -> "/hi/"  (the Hindi home keeps a trailing slash)
 *   • already-prefixed paths, relative paths ("x", "../x"), "#hash", "?query",
 *     "mailto:", "https://…" and protocol-relative "//host" -> returned untouched
 * Idempotent: localizePath(localizePath(p, l), l) === localizePath(p, l).
 */
export function localizePath(to: string, lang: Language): string {
  if (lang === DEFAULT_LANGUAGE) return to;
  const [path, suffix] = splitSuffix(to);
  if (!path.startsWith("/") || path.startsWith("//")) return to;
  if (getLanguageFromPath(path)) return to;
  return `${path === "/" ? `/${lang}/` : `/${lang}${path}`}${suffix}`;
}

interface PathParts {
  pathname: string;
  search?: string;
  hash?: string;
}

/** The same page in another language: "/hi/about?x=1#y" + "en" -> "/about?x=1#y". */
export function switchLanguagePath({ pathname, search = "", hash = "" }: PathParts, target: Language): string {
  return localizePath(`${stripLanguagePrefix(pathname)}${search}${hash}`, target);
}

/** Absolute URL of `path` (language-agnostic, e.g. "/about") in `lang`. */
export function absoluteUrl(path: string, lang: Language, baseUrl: string): string {
  return `${baseUrl}${localizePath(path, lang)}`;
}

/**
 * Where to send a visitor whose SAVED preference is a non-default language but who
 * landed on an unprefixed (English) URL; null = stay. Query string and hash are kept.
 * Never redirects away from an explicitly prefixed URL.
 */
export function getStoredLanguageRedirect(location: PathParts, stored: Language): string | null {
  if (stored === DEFAULT_LANGUAGE || getLanguageFromPath(location.pathname)) return null;
  return localizePath(`${location.pathname}${location.search ?? ""}${location.hash ?? ""}`, stored);
}

/**
 * The language the page the browser is on right now is in: URL prefix first, then the saved
 * preference, then the default. For non-React code (apiClient). Never throws.
 */
export function getCurrentLanguage(): Language {
  try {
    const fromUrl = getLanguageFromPath(window.location.pathname);
    if (fromUrl) return fromUrl;
  } catch {
    /* no window / no location */
  }
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isSupportedLanguage(stored)) return stored;
  } catch {
    /* storage unavailable */
  }
  return DEFAULT_LANGUAGE;
}
