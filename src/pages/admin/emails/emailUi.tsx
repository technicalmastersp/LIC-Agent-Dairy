import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";
import { RUN_TONE, fmtDuration } from "./emailHelpers";
import type { EmailRun, EmailStatus } from "@/types/pages/admin/AdminEmails.types";

// Shared bits for the Emails Management tabs. Badge colours reuse the palette the other admin
// pages already use (green/amber/blue/red + gray, each with a dark-mode variant). Status is always
// shown as TEXT as well as colour.

const TONE: Record<string, string> = {
  green: "bg-green-100 text-green-700 border border-green-200 dark:bg-green-950/40 dark:text-green-400 dark:border-green-900",
  blue:  "bg-blue-100 text-blue-700 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900",
  amber: "bg-amber-100 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900",
  red:   "bg-red-100 text-red-700 border border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900",
  gray:  "bg-gray-100 text-gray-600 border border-gray-200 dark:bg-muted dark:text-muted-foreground dark:border-border",
};

export const StatusBadge = ({ tone, children }: { tone: keyof typeof TONE; children: React.ReactNode }) => (
  <Badge variant="outline" className={`font-medium text-[11px] whitespace-nowrap ${TONE[tone]}`}>{children}</Badge>
);

const EMAIL_STATUS_TONE: Record<EmailStatus, keyof typeof TONE> = { sent: "green", delivered: "green", pending: "blue", failed: "red", bounced: "red", skipped: "gray" };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const EmailStatusBadge = ({ status }: { status: EmailStatus }) => <StatusBadge tone={EMAIL_STATUS_TONE[status] ?? "gray"}>{cap(status)}</StatusBadge>;

export const Spinner = ({ label = "Loading…" }: { label?: string }) => (
  <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground" role="status"><Loader2 className="w-4 h-4 animate-spin" />{label}</div>
);
export const EmptyState = ({ children }: { children: React.ReactNode }) => (
  <p className="text-center text-sm text-muted-foreground py-10">{children}</p>
);

export const RunSummary = ({ run }: { run: EmailRun }) => (
  <div className="rounded-lg border border-border bg-background p-3 text-xs space-y-2" aria-live="polite">
    <div className="flex items-center gap-2 flex-wrap">
      <StatusBadge tone={RUN_TONE[run.status]}>{run.status === "running" ? "Sending…" : cap(run.status)}</StatusBadge>
      {run.dryRun && <StatusBadge tone="gray">Dry run</StatusBadge>}
      {run.status === "running" && <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />}
      <span className="text-muted-foreground">Duration {fmtDuration(run.durationMs)}</span>
    </div>
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
      {([["Eligible", run.counts.eligible], ["Processed", run.counts.processed], ["Sent", run.counts.sent], ["Failed", run.counts.failed], ["Skipped", run.counts.skipped]] as const).map(([l, n]) => (
        <div key={l} className="rounded-md bg-muted/50 px-2 py-1.5"><p className="text-muted-foreground">{l}</p><p className="text-sm font-medium">{n}</p></div>
      ))}
    </div>
    {run.fatalError && <p className="text-red-600 dark:text-red-400">{run.fatalError}</p>}
    {!!run.failures?.length && (
      <details><summary className="cursor-pointer text-muted-foreground">Errors ({run.failures.length})</summary>
        <ul className="mt-1 space-y-0.5 max-h-32 overflow-auto">{run.failures.map((f, i) => <li key={i} className="text-red-600 dark:text-red-400 break-all">{f.email}: {f.message}</li>)}</ul>
      </details>
    )}
  </div>
);
