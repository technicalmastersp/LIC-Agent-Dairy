// src/i18n/publishedLanguages.ts
//
// Which languages a public page is PUBLISHED in. Reads the same registry the sitemap and
// the prerender step use (scripts/publicRoutes.mjs), so canonical/hreflang tags, sitemap.xml
// and prerendered files can never disagree about whether /hi/<page> exists.
import { PUBLIC_ROUTES } from "../../scripts/publicRoutes.mjs";
import { LANGUAGES, type Language } from "./languages";

interface RouteEntry {
  path: string;
  languages?: readonly string[];
}

const ALL_LANGUAGES: readonly Language[] = LANGUAGES.map((l) => l.code);

/**
 * Languages `path` ("/about", language-agnostic) is published in. A public route may restrict
 * itself with `languages: ["en"]` while its body is untranslated. Any other path (private,
 * noindex, 404) is not restricted — those pages never enter the sitemap anyway.
 */
export function getPublishedLanguages(path: string): readonly Language[] {
  const entry = (PUBLIC_ROUTES as RouteEntry[]).find((r) => r.path === path);
  return entry?.languages ? ALL_LANGUAGES.filter((l) => entry.languages!.includes(l)) : ALL_LANGUAGES;
}
