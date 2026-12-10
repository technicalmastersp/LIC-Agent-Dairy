import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Send, PlayCircle, ScrollText, UserPlus, RefreshCw } from "lucide-react";
import { formatISTDateTime as fmt } from "@/utils/dateFormat";
import { getEmailOverview } from "../../../../services/emailManagementService";
import type { EmailOverview } from "@/types/pages/admin/AdminEmails.types";
import { Spinner, StatusBadge } from "./emailUi";
import { RUN_TONE, prettyEvent } from "./emailHelpers";

interface Props { labels: Record<string, string>; goTo: (tab: string) => void }

const EmailOverviewTab = ({ labels, goTo }: Props) => {
  const [data, setData] = useState<EmailOverview | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try { setData(await getEmailOverview()); } catch { /* apiClient toasts */ } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  if (loading && !data) return <Spinner />;
  if (!data) return null;

  const cards = [
    { label: "Total email events", value: data.totalEvents, hint: `${data.enabledEvents} enabled`, tone: "" },
    { label: "Active jobs", value: data.activeJobs, hint: `of ${data.totalJobs} scheduled jobs`, tone: "text-green-600 dark:text-green-400" },
    { label: "Emails sent today", value: data.sentToday, hint: "Automatic + manual (IST day)", tone: "" },
    { label: "Failed emails", value: data.failedLast7Days, hint: "Last 7 days — need attention", tone: data.failedLast7Days ? "text-red-600 dark:text-red-400" : "" },
    { label: "Pending emails", value: data.pending, hint: "Being sent right now", tone: data.pending ? "text-blue-600 dark:text-blue-400" : "" },
    { label: "Follow-ups due", value: data.followUpsDue, hint: "Pitch leads without a reply", tone: data.followUpsDue ? "text-amber-600 dark:text-amber-400" : "" },
  ];

  return (
    <div className="space-y-4">
      {!data.globalEnabled && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-900 p-3 text-sm text-amber-800 dark:text-amber-300" role="alert">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" /> Email sending is switched off in Settings. No email event will send until it is turned back on.
        </div>
      )}
      {data.automationDisabledByEnv && (
        <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/50 p-3 text-sm" role="status">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" /> Scheduled jobs are disabled on this server (EMAIL_AUTOMATION_DISABLED). Manual sending still works.
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        {cards.map((c) => (
          <Card key={c.label}><CardContent className="p-4">
            <p className="text-xs text-muted-foreground">{c.label}</p>
            <p className={`text-2xl font-semibold mt-1 ${c.tone}`}>{c.value}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">{c.hint}</p>
          </CardContent></Card>
        ))}
      </div>

      <Card><CardContent className="p-4">
        <p className="text-sm font-medium mb-3">Quick actions</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Button variant="outline" className="h-auto py-3 flex-col gap-1" onClick={() => goTo("pitch")}><Send className="w-4 h-4" /><span className="text-xs">Send pitch</span></Button>
          <Button variant="outline" className="h-auto py-3 flex-col gap-1" onClick={() => goTo("manual")}><UserPlus className="w-4 h-4" /><span className="text-xs">Manual trigger</span></Button>
          <Button variant="outline" className="h-auto py-3 flex-col gap-1" onClick={() => goTo("jobs")}><PlayCircle className="w-4 h-4" /><span className="text-xs">Run a job</span></Button>
          <Button variant="outline" className="h-auto py-3 flex-col gap-1" onClick={() => goTo("logs")}><ScrollText className="w-4 h-4" /><span className="text-xs">View logs</span></Button>
        </div>
      </CardContent></Card>

      <Card><CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-medium">Recent executions</p>
          <Button variant="ghost" size="sm" onClick={load} aria-label="Refresh overview"><RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /></Button>
        </div>
        {data.recentRuns.length === 0 ? <p className="text-sm text-muted-foreground py-4 text-center">Nothing has run yet.</p> : (
          <ul className="divide-y divide-border">
            {data.recentRuns.map((r) => (
              <li key={r._id} className="py-2 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate">{prettyEvent(r.eventKey, labels)} <span className="text-xs text-muted-foreground">· {r.trigger}{r.triggeredByName ? ` by ${r.triggeredByName}` : ""}</span></p>
                  <p className="text-xs text-muted-foreground">{fmt(r.startedAt)} · {r.counts.sent} sent, {r.counts.failed} failed</p>
                </div>
                <StatusBadge tone={RUN_TONE[r.status]}>{r.dryRun ? "Dry run" : r.status}</StatusBadge>
              </li>
            ))}
          </ul>
        )}
      </CardContent></Card>
    </div>
  );
};
export default EmailOverviewTab;
