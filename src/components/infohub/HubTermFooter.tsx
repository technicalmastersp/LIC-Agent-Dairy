import React from "react";
import { useLanguage } from "@/hooks/useLanguage";
import { HUB_SOURCES } from "@/config/infoHubSources";
import { formatISTDate } from "@/utils/dateFormat";
import type { AbbreviationItem } from "@/types/pages/LicInfoHub.types";

interface Props {
  item: AbbreviationItem;
  nameById: Record<string, string>;
  onJump: (id: string) => void;
}

/** Source line + related-term links under a glossary card. Renders nothing for entries without either. */
const HubTermFooter: React.FC<Props> = ({ item, nameById, onJump }) => {
  const { t } = useLanguage();
  const sources = item.sources ?? [];
  const related = (item.related ?? []).filter((id) => nameById[id]);
  if (sources.length === 0 && related.length === 0) return null;

  return (
    <div className="mt-3 pt-3 border-t border-border space-y-1.5">
      {sources.length > 0 && (
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          <span className="font-medium text-form-header">{t("hub.sourcesLabel")}:</span>{" "}
          {sources.map((id, i) => (
            <React.Fragment key={id}>
              {i > 0 && " · "}
              <a
                href={HUB_SOURCES[id].url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-primary"
              >
                {HUB_SOURCES[id].short}
                <span className="sr-only"> ({t("hub.opensInNewTab")})</span>
              </a>
            </React.Fragment>
          ))}
          {item.reviewed && (
            <>
              {" · "}
              <time dateTime={item.reviewed}>{t("hub.lastReviewedOn", { date: formatISTDate(item.reviewed) })}</time>
            </>
          )}
        </p>
      )}
      {related.length > 0 && (
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          <span className="font-medium text-form-header">{t("hub.relatedTerms")}:</span>{" "}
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
    </div>
  );
};

export default HubTermFooter;
