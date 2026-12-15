/* eslint-disable react-refresh/only-export-components -- deliberately one drop-in module that mirrors react-router-dom's mixed exports (components + hooks), like hooks/useLanguage.tsx */
// src/i18n/router.tsx
//
// Drop-in, language-aware replacements for the react-router-dom pieces that create or read
// in-app URLs. Pages and components import these instead of the originals:
//
//     import { Link, useNavigate } from "@/i18n/router";
//
// and then keep writing language-agnostic code — <Link to="/about"> renders href="/hi/about"
// while the page is Hindi and "/about" while it is English; navigate("/home") does the same.
// Nothing else about how the components are used changes.
//
//   Link / Navigate / useNavigate   add the current language's URL prefix to absolute in-app paths
//   useLocation                     returns the location WITHOUT the language prefix, so
//                                   `location.pathname === "/profile"` checks keep working in every language
//   LocalizedRoutes                 <Routes> that matches on the prefix-less path, so the route table
//                                   (App.tsx) is written once and serves every language
//
// Outside a URL-routed LanguageProvider (isolated tests) the language context's localizePath is the
// identity, so every wrapper behaves exactly like the react-router original.
import { forwardRef, useCallback, useMemo, type ComponentProps, type ReactNode } from "react";
import {
  Link as RouterLink,
  Navigate as RouterNavigate,
  Routes,
  useLocation as useRouterLocation,
  useNavigate as useRouterNavigate,
  type Location,
  type NavigateFunction,
  type NavigateOptions,
  type To,
} from "react-router-dom";
import { useOptionalLanguage } from "@/hooks/useLanguage";
import { stripLanguagePrefix } from "@/i18n/routing";

const identity = (to: string) => to;

/** The current language's path localizer (identity when the app is not URL-routed). */
const useLocalize = (): ((to: string) => string) => useOptionalLanguage()?.localizePath ?? identity;

/** Localizes a react-router `To` (string or { pathname, search, hash }). */
const localizeTo = (to: To, localize: (p: string) => string): To => {
  if (typeof to === "string") return localize(to);
  return to.pathname ? { ...to, pathname: localize(to.pathname) } : to;
};

export const Link = forwardRef<HTMLAnchorElement, ComponentProps<typeof RouterLink>>(function Link({ to, ...rest }, ref) {
  const localize = useLocalize();
  return <RouterLink ref={ref} to={localizeTo(to, localize)} {...rest} />;
});

export const Navigate = ({ to, ...rest }: ComponentProps<typeof RouterNavigate>) => {
  const localize = useLocalize();
  return <RouterNavigate to={localizeTo(to, localize)} {...rest} />;
};

export const useNavigate = (): NavigateFunction => {
  const navigate = useRouterNavigate();
  const localize = useLocalize();
  return useCallback(
    (to: To | number, options?: NavigateOptions) => {
      if (typeof to === "number") navigate(to); // history delta: back/forward keep their own URL
      else navigate(localizeTo(to, localize), options);
    },
    [navigate, localize],
  ) as NavigateFunction;
};

export const useLocation = (): Location => {
  const location = useRouterLocation();
  return useMemo(() => {
    const pathname = stripLanguagePrefix(location.pathname);
    return pathname === location.pathname ? location : { ...location, pathname };
  }, [location]);
};

export const LocalizedRoutes = ({ children }: { children?: ReactNode }) => (
  <Routes location={useLocation()}>{children}</Routes>
);
