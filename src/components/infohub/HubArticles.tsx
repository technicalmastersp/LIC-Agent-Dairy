import React, { useEffect } from "react";
import { ChevronDown } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";
import { HUB_SOURCES } from "@/config/infoHubSources";
import { formatISTDate } from "@/utils/dateFormat";
import type { HubArticle } from "@/types/pages/LicInfoHub.types";
import { articleAnchor } from "./hubUtils";

interface Props {
  articles: HubArticle[];
  title: string;
  nameById: Record<string, string>;
  onJump: (id: string) => void;
  /** Article id to open and scroll to (from a #article-… link). */
  openId: string | null;
  /** Open every article (used while a search is active so matches are visible). */
  forceOpen: boolean;
}

/**
 * In-depth articles. Native <details> keeps the full text in the page for readers without script and
 * for crawlers, and needs no extra state or dependency.
 */
const HubArticles: React.FC<Props> = ({ articles, title, nameById, onJump, openId, forceOpen }) => {
  const { t } = useLanguage();

  useEffect(() => {
    if (!openId) return;
    const el = document.getElementById(articleAnchor(openId)) as HTMLDetailsElement | null;
    if (!el) return;
    el.open = true;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, [openId]);

  if (articles.length === 0) return null;
  return (
    <section id="Articles" className="mb-12 scroll-mt-20" aria-labelledby="hub-articles-heading">
      <h2 id="hub-articles-heading" className="text-xl font-semibold text-form-header mb-2 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-primary" />
        {title}
        <span className="text-xs font-normal text-muted-foreground">({articles.length})</span>
      </h2>
      <p className="text-sm text-muted-foreground mb-4">{t("hub.articlesIntro")}</p>

      <div className="space-y-3">
        {articles.map((a) => {
          const related = a.related.filter((id) => nameById[id]);
          return (
            <details
              key={a.id}
              id={articleAnchor(a.id)}
              open={forceOpen || undefined}
              className="group bg-background border border-border rounded-xl scroll-mt-24 hover:border-primary/30 transition-colors"
            >
              <summary className="relative block list-none cursor-pointer p-4 pr-11 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 [&::-webkit-details-marker]:hidden">
                <h3 className="font-semibold text-form-header">{a.title}</h3>
                <span className="block text-sm text-muted-foreground mt-1 leading-relaxed">{a.summary}</span>
                <ChevronDown className="absolute right-4 top-5 w-4 h-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>

              <div className="px-4 pb-4 border-t border-border pt-4 space-y-3">
                {a.blocks.map((b, i) => {
                  if (b.kind === "h") return <h4 key={i} className="text-sm font-semibold text-form-header pt-1">{b.text}</h4>;
                  if (b.kind === "p") return <p key={i} className="text-sm text-muted-foreground leading-relaxed">{b.text}</p>;
                  if (b.kind === "ul")
                    return (
                      <ul key={i} className="list-disc pl-5 space-y-1 text-sm text-muted-foreground leading-relaxed">
                        {b.items.map((it, j) => <li key={j}>{it}</li>)}
                      </ul>
                    );
                  return (
                    <div key={i} className="rounded-lg border border-border bg-muted/40 p-3 space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-form-header">{b.title}</p>
                      {b.paras.map((p, j) => <p key={j} className="text-sm text-muted-foreground leading-relaxed">{p}</p>)}
                    </div>
                  );
                })}

                {related.length > 0 && (
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    <span className="font-medium text-form-header">{t("hub.relatedGlossaryTerms")}:</span>{" "}
                    {related.map((id, i) => (
                      <React.Fragment key={id}>
                        {i > 0 && ", "}
                        <button
                          type="button"
                          onClick={() => onJump(id)}
                          className="underline underline-offset-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-sm"
                        >
                          {nameById[id]}
                        </button>
                      </React.Fragment>
                    ))}
                  </p>
                )}

                <div className="text-xs text-muted-foreground border-t border-border pt-3">
                  <p className="font-medium text-form-header mb-1">{t("hub.referencesTitle")}</p>
                  <ol className="list-decimal pl-5 space-y-0.5">
                    {a.sources.map((id) => (
                      <li key={id}>
                        <a href={HUB_SOURCES[id].url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-primary break-words">
                          {HUB_SOURCES[id].label}
                          <span className="sr-only"> ({t("hub.opensInNewTab")})</span>
                        </a>
                      </li>
                    ))}
                  </ol>
                  <p className="mt-2">
                    <time dateTime={a.reviewed}>{t("hub.lastReviewedOn", { date: formatISTDate(a.reviewed) })}</time>
                  </p>
                </div>
              </div>
            </details>
          );
        })}
      </div>
    </section>
  );
};

export default HubArticles;
