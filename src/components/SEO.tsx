import { Helmet } from "react-helmet-async";
import siteConfig from "@/config/siteConfig";
import { useOptionalLanguage } from "@/hooks/useLanguage";
import { DEFAULT_LANGUAGE, getLanguageConfig, type Language } from "@/i18n/languages";
import { absoluteUrl } from "@/i18n/routing";
import { getPublishedLanguages } from "@/i18n/publishedLanguages";
import type { SEOProps } from "@/types/components/SEO.types";
// Social/crawler images need a real raster size (not the 128px UI icon), and
// the large-image cards want a 1.91:1 shape, so this points at the dedicated
// 1200x630 share image.
const DEFAULT_IMAGE = `${siteConfig.productionUrl}${siteConfig.og_image}`;

/**
 * Sets the browser-tab title, canonical URL, and social/search meta tags
 * for a single page. Drop one <SEO .../> near the top of any page
 * component's JSX. `path` and either `title`+`description` are required
 * for every public page — see SEO.types.ts for what each prop controls.
 *
 * `path` is language-AGNOSTIC ("/about"). Each language has its own URL
 * (English "/about", Hindi "/hi/about" — src/i18n/routing.ts), so this component
 * derives the page's canonical URL, og:url and its hreflang alternates from the
 * language being rendered. Hindi pages are canonical to themselves and list the
 * English page (and x-default) as alternates, and vice-versa.
 */
const SEO = ({ title, description, image, jsonLd, path, noindex, ogType = "website" }: SEOProps) => {
  const language = useOptionalLanguage()?.language ?? DEFAULT_LANGUAGE;
  // Languages this page really exists in (scripts/publicRoutes.mjs). A page whose body is not
  // translated yet (the legal pages) is published in English only: under /hi/ it is a duplicate,
  // so its canonical points at the English original and no hreflang cluster is emitted.
  const published = getPublishedLanguages(path);
  const contentLanguage: Language = published.includes(language) ? language : DEFAULT_LANGUAGE;
  const ogLocale = getLanguageConfig(contentLanguage).ogLocale;
  const alternateLocales = published
    .filter((l) => l !== contentLanguage)
    .map((l) => getLanguageConfig(l).ogLocale);
  const fullTitle = `${title} | ${siteConfig.title}`;
  const resolvedImage = image ?? DEFAULT_IMAGE;
  const urlFor = (lang: Language) => absoluteUrl(path, lang, siteConfig.productionUrl);
  const canonicalUrl = urlFor(contentLanguage);
  // hreflang only between real alternatives, and never on noindex pages (nothing to rank).
  const hreflangLanguages = !noindex && published.length > 1 ? published : [];

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonicalUrl} />
      <meta name="robots" content={noindex ? "noindex, nofollow" : "index, follow"} />
      {hreflangLanguages.map((l) => (
        <link key={`hreflang-${l}`} rel="alternate" hrefLang={l} href={urlFor(l)} />
      ))}
      {hreflangLanguages.includes(DEFAULT_LANGUAGE) && (
        <link rel="alternate" hrefLang="x-default" href={urlFor(DEFAULT_LANGUAGE)} />
      )}

      <meta property="og:type" content={ogType} />
      {/* og:locale = the language of this URL's content; the alternates are the other published ones. */}
      <meta property="og:locale" content={ogLocale} />
      {alternateLocales.map((l) => (
        <meta key={l} property="og:locale:alternate" content={l} />
      ))}
      <meta property="og:site_name" content={siteConfig.companyName} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={resolvedImage} />
      {!image && <meta property="og:image:width" content="1200" />}
      {!image && <meta property="og:image:height" content="630" />}
      <meta property="og:image:alt" content={`${siteConfig.companyName} — ${siteConfig.description}`} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={resolvedImage} />

      {jsonLd && (
        <script type="application/ld+json">
          {JSON.stringify(jsonLd)}
        </script>
      )}
    </Helmet>
  );
};

export default SEO;
