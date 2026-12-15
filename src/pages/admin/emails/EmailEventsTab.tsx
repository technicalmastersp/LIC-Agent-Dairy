import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Send, RefreshCw } from "lucide-react";
import { formatISTDateTime as fmt } from "@/utils/dateFormat";
import { setEmailEventEnabled } from "../../../../services/emailManagementService";
import type { EmailEventRow } from "@/types/pages/admin/AdminEmails.types";
import { Spinner, StatusBadge } from "./emailUi";
import { apiMessage } from "./emailHelpers";

interface Props { events: EmailEventRow[] | null; reload: () => void; openManual: (eventKey: string) => void; openPitch: () => void }

const AUDIENCE: Record<string, string> = { user: "Users", admin: "Admins", lead: "Customers / leads", any: "Users or admins" };

const EmailEventsTab = ({ events, reload, openManual, openPitch }: Props) => {
  const { toast } = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  if (!events) return <Spinner />;

  const toggle = async (e: EmailEventRow, enabled: boolean) => {
    setBusy(e.key);
    try { await setEmailEventEnabled(e.key, enabled); toast({ title: `${e.label} ${enabled ? "enabled" : "disabled"}` }); reload(); }
    catch (err) { toast({ title: "Couldn't update", description: apiMessage(err), variant: "destructive" }); }
    finally { setBusy(null); }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">Turning an event off stops both its automatic and manual sending. Scheduled jobs are paused separately under “Scheduled jobs”.</p>
        <Button variant="ghost" size="sm" onClick={reload} aria-label="Refresh events"><RefreshCw className="w-3.5 h-3.5" /></Button>
      </div>
      {events.map((e) => (
        <Card key={e.key} className={e.enabled ? "" : "opacity-70"}>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-sm">{e.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{e.description}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs text-muted-foreground hidden sm:inline">{e.enabled ? "Enabled" : "Disabled"}</span>
                <Switch checked={e.enabled} disabled={busy === e.key} onCheckedChange={(v) => toggle(e, v)} aria-label={`${e.enabled ? "Disable" : "Enable"} ${e.label}`} />
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 items-center">
              <StatusBadge tone="gray">{AUDIENCE[e.audience]}</StatusBadge>
              <StatusBadge tone={e.supportsAutomatic ? "blue" : "gray"}>{e.supportsAutomatic ? "Automatic + manual" : "Manual only"}</StatusBadge>
              {e.jobKey && <StatusBadge tone={e.jobStatus === "active" ? "green" : "amber"}>Job {e.jobStatus === "active" ? "active" : "paused"}</StatusBadge>}
              {e.builtInTemplate && <StatusBadge tone="gray">Built-in design</StatusBadge>}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div><p className="text-muted-foreground">Trigger</p><p>{e.condition}</p></div>
              <div><p className="text-muted-foreground">Last run</p><p>{e.lastRunAt ? fmt(e.lastRunAt) : "—"}</p></div>
              <div><p className="text-muted-foreground">Sent (30 days)</p><p>{e.sent30d}</p></div>
              <div><p className="text-muted-foreground">Failed (30 days)</p><p className={e.failed30d ? "text-red-600 dark:text-red-400" : ""}>{e.failed30d}</p></div>
            </div>
            <Button size="sm" variant="outline" disabled={!e.enabled} onClick={() => (e.audience === "lead" ? openPitch() : openManual(e.key))}>
              <Send className="w-3.5 h-3.5 mr-1.5" /> {e.audience === "lead" ? "Go to pitching" : "Run manually"}
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
export default EmailEventsTab;
