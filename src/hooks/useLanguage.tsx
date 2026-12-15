import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, ReactNode } from "react";
import { useInRouterContext, useLocation as useRouterLocation, useNavigate as useRouterNavigate } from "react-router-dom";
import PageLoader from "@/components/PageLoader";
import {
  DEFAULT_LANGUAGE,
  getLanguageConfig,
  isSupportedLanguage,
  type Language,
} from "@/i18n/languages";
import { isLanguageLoaded, loadLanguage } from "@/i18n/resources";
import { getStoredLanguage, setStoredLanguage } from "@/i18n/storage";
import { setActiveLanguage } from "@/i18n/format";
import { getLanguageFromPath, localizePath, switchLanguagePath } from "@/i18n/routing";
import { translate, translateOr } from "@/i18n/translate";
import type { LanguageContextType, TranslateParams, TranslationKey } from "@/types/i18n.types";

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const identity = (to: string) => to;

/** Builds the context value (t / tOr / setLanguage / localizePath) — shared by both providers. */
const useLanguageValue = (
  language: Language,
  setLanguage: LanguageContextType["setLanguage"],
  localize: LanguageContextType["localizePath"],
): LanguageContextType => {
  const t = useCallback(
    (key: TranslationKey, params?: TranslateParams) => translate(language, key, params),
    [language],
  );
  const tOr = useCallback(
    (key: string, fallback: string, params?: TranslateParams) => translateOr(language, key, fallback, params),
    [language],
  );
  return useMemo(
    () => ({ language, setLanguage, t, tOr, localizePath: localize }),
    [language, setLanguage, t, tOr, localize],
  );
};

// Keep <html lang/dir> in sync: screen readers pick the right voice, browsers
// don't offer to "translate" content that is already in the page language,
// and RTL languages added later flip direction without further code.
const useHtmlLangSync = (language: Language) => {
  useEffect(() => {
    const cfg = getLanguageConfig(language);
    document.documentElement.lang = cfg.code;
    document.documentElement.dir = cfg.dir;
  }, [language]);
};

/**
 * Used when NO router sits above the provider (isolated component tests, tooling): the
 * language is the saved preference and switching it just swaps the dictionary. This is the
 * original behaviour, unchanged — links are not language-prefixed in this mode.
 */
const StandaloneLanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLang] = useState<Language>(getStoredLanguage);
  // English is bundled, so the default path is ready on the very first render
  // (no flash, synchronous for tests). A stored non-English preference waits
  // for its pack — a few ms for a same-origin chunk — rather than flashing
  // English first.
  const [ready, setReady] = useState<boolean>(() => isLanguageLoaded(language));
  const requestId = useRef(0);

  // Plain-module formatters (utils/dateFormat.ts) read this during render, so
  // it must be current *before* children render — not in an effect.
  setActiveLanguage(language);

  useEffect(() => {
    if (ready) return;
    let cancelled = false;
    loadLanguage(language)
      .catch((err) => {
        // Offline / chunk 404: degrade to English instead of a blank app.
        console.error("[i18n] Could not load language pack, falling back to English", err);
        if (!cancelled) {
          setActiveLanguage(DEFAULT_LANGUAGE);
          setLang(DEFAULT_LANGUAGE);
        }
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [language, ready]);

  useHtmlLangSync(language);

  const setLanguage = useCallback(async (next: Language) => {
    if (!isSupportedLanguage(next)) return;
    const id = ++requestId.current;
    try {
      await loadLanguage(next);
    } catch (err) {
      console.error("[i18n] Could not load language pack", err);
      return; // stay on the current language
    }
    if (id !== requestId.current) return; // a newer switch superseded this one
    setActiveLanguage(next);
    setLang(next);
    setReady(true);
    setStoredLanguage(next);
  }, []);

  const value = useLanguageValue(language, setLanguage, identity);

  if (!ready) return <PageLoader />;

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

/**
 * Used in the real app (a router sits above the provider). The URL decides the language:
 * "/hi/…" is Hindi, anything else is English (src/i18n/routing.ts). Switching language is
 * a navigation to the same page under the other language's URL, so every language has its
 * own crawlable, shareable, back-button-friendly address.
 *
 * The switch happens inside the SPA (no reload), and the routed page is NOT remounted —
 * <LocalizedRoutes> matches on the prefix-less path, which is identical in both languages —
 * so a half-filled form survives a language change exactly as it did before.
 */
const RoutedLanguageProvider = ({ children }: { children: ReactNode }) => {
  const location = useRouterLocation();
  const navigate = useRouterNavigate();
  const language: Language = getLanguageFromPath(location.pathname) ?? DEFAULT_LANGUAGE;

  // Plain-module formatters read this during render (see the standalone provider).
  setActiveLanguage(language);

  // react-router's navigate() changes identity on every navigation; refs keep setLanguage
  // (and therefore the context value) stable so consumers don't re-render for nothing.
  const locationRef = useRef(location);
  locationRef.current = location;
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;

  const [, setPackVersion] = useState(0);
  const ready = isLanguageLoaded(language);
  const requestId = useRef(0);

  // A direct hit on /hi/… (or back/forward into it) before the pack has loaded.
  useEffect(() => {
    if (ready) return;
    let cancelled = false;
    loadLanguage(language)
      .then(() => {
        if (!cancelled) setPackVersion((v) => v + 1);
      })
      .catch((err) => {
        // Offline / chunk 404: degrade to the English version of the same page instead of a blank app.
        console.error("[i18n] Could not load language pack, falling back to English", err);
        if (!cancelled) navigateRef.current(switchLanguagePath(locationRef.current, DEFAULT_LANGUAGE), { replace: true });
      });
    return () => {
      cancelled = true;
    };
  }, [language, ready]);

  useHtmlLangSync(language);

  const setLanguage = useCallback(async (next: Language) => {
    if (!isSupportedLanguage(next)) return;
    const id = ++requestId.current;
    try {
      await loadLanguage(next); // load first: the switch is then instant, with no loader flash
    } catch (err) {
      console.error("[i18n] Could not load language pack", err);
      return; // stay on the current language
    }
    if (id !== requestId.current) return; // a newer switch superseded this one
    setStoredLanguage(next); // the explicit choice is what returning visitors are sent to
    const here = locationRef.current;
    if ((getLanguageFromPath(here.pathname) ?? DEFAULT_LANGUAGE) !== next) {
      navigateRef.current(switchLanguagePath(here, next));
    }
  }, []);

  const localize = useCallback((to: string) => localizePath(to, language), [language]);
  const value = useLanguageValue(language, setLanguage, localize);

  if (!ready) return <PageLoader />;

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const LanguageProvider = ({ children }: { children: ReactNode }) =>
  useInRouterContext() ? (
    <RoutedLanguageProvider>{children}</RoutedLanguageProvider>
  ) : (
    <StandaloneLanguageProvider>{children}</StandaloneLanguageProvider>
  );

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
};

/** Like useLanguage(), but returns undefined outside a LanguageProvider instead of throwing.
 *  For passive consumers (metadata, build-time rendering) that must degrade to the default language. */
export const useOptionalLanguage = () => useContext(LanguageContext);
