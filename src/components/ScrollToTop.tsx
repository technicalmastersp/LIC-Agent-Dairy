// src/components/ScrollToTop.tsx
import { useEffect } from "react";
import { useLocation } from "@/i18n/router";

const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [pathname]);

  return null;
};

export default ScrollToTop;
