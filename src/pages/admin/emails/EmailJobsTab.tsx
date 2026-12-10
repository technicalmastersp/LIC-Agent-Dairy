import { useCallback, useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Pause, Play, PlayCircle, RefreshCw, CalendarClock, Loader2 } from "lucide-react";
import { formatISTDateTime as fmt } from "@/utils/dateFormat";
import { getEmailJobs, updateEmailJob, runEmailJobNow, previewEmailExecution } from "../../../../services/emailManagementService";
import type { EmailJobRow, PlanPreview } from "@/types/pages/admin/AdminEmails.types";
import { Spinner, StatusBadge, RunSummary } from "./emailUi";
import { apiMessage, apiCode, fmtDuration, newRequestId, useRunProgress } from "./emailHelpers";

const PRESETS = [
  { label: "Every hour", cron: "0 * * * *" }, { label: "Every 6 hours", cron: "0 */6 * * *" },
  { label: "Daily at 9:00 AM", cron: "0 9 * * *" }, { label: "Daily at 6:00 PM", cron: "0 18 * * *" },
  { label: "Every Monday 9:00 AM", cron: "0 9 * * 1" },
];

const EmailJobsTab = ({ isSuper, onChanged }: { isSuper: boolean; onChanged: () => void }) => {
  const { toast } = useToast();
  const [jobs, setJobs] = useState<EmailJobRow[] | null>(null);
  const [envOff, setEnvOff] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [runFor, setRunFor] = useState<{ job: EmailJobRow; plan: PlanPreview | null; loading: boolean; requestId: string } | null>(null);
  const [runId, setRunId] = useState<string | null>(null);
  const [schedFor, setSchedFor] = useState<EmailJobRow | null>(null);
  const [cron, setCron] = useState("");
  const run = useRunProgress(runId);

  const load = useCallback(async () => {
    try { const d = await getEmailJobs(); setJobs(d.jobs); setEnvOff(d.automationDisabledByEnv); } catch { /* toasted */ }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (run && run.status !== "running") load(); }, [run?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!jobs) return <Spinner />;

  const setStatus = async (j: EmailJobRow, status: "active" | "paused") => {
    setBusy(j.key);
    try { await updateEmailJob(j.key, { status }); toast({ title: `${j.label} ${status === "active" ? "resumed" : "paused"}` }); await load(); onChanged(); }
    catch (e) { toast({ title: "Couldn't update job", description: apiMessage(e), variant: "destructive" }); }
    finally { setBusy(null); }
  };

  // "Run now" for event jobs previews the recipients first; system jobs have nothing to preview.
  const askRun = async (j: EmailJobRow) => {
    const requestId = newRequestId();
    if (j.system || !j.eventKey || j.key === "pitch_followup") { setRunFor({ job: j, plan: null, loading: false, requestId }); return; }
    setRunFor({ job: j, plan: null, loading: true, requestId });
    try { setRunFor({ job: j, plan: await previewEmailExecution({ eventKey: j.eventKey, scope: "all" }), loading: false, requestId }); }
    catch (e) { setRunFor(null); toast({ title: "Couldn't preview", description: apiMessage(e), variant: "destructive" }); }
  };

  const confirmRun = async () => {
    if (!runFor) return;
    const { job, plan, requestId } = runFor; setRunFor(null); setBusy(job.key);
    try {
      const res = await runEmailJobNow(job.key, { confirm: true, expectedCount: plan?.eligibleCount, requestId });
      toast({ title: "Job started", description: job.label });
      if (res.data?.result?.runId) setRunId(res.data.result.runId); else await load();
    } catch (e) {
      const code = apiCode(e);
      toast({ title: code === "CONFIRMATION_REQUIRED" ? "Recipient list changed" : "Couldn't run job", description: code === "CONFIRMATION_REQUIRED" ? "The eligible count changed since the preview. Try again to see the new count." : apiMessage(e), variant: "destructive" });
    } finally { setBusy(null); await load(); }
  };

  const saveCron = async () => {
    if (!schedFor) return;
    setBusy(schedFor.key);
    try { await updateEmailJob(schedFor.key, { cron }); toast({ title: "Schedule updated" }); setSchedFor(null); await load(); }
    catch (e) { toast({ title: "Invalid schedule", description: apiMessage(e), variant: "destructive" }); }
    finally { setBusy(null); }
  };

  return (
    <div className="space-y-3">
      {envOff && <div className="rounded-lg border border-border bg-muted/50 p-3 text-sm" role="status">Scheduling is disabled on this server (EMAIL_AUTOMATION_DISABLED). Jobs below will not run automatically; “Run now” still works.</div>}
      {run && <RunSummary run={run} />}
      <div className="flex justify-end"><Button variant="ghost" size="sm" onClick={load} aria-label="Refresh jobs"><RefreshCw className="w-3.5 h-3.5" /></Button></div>

      {jobs.map((j) => (
        <Card key={j.key}><CardContent className="p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium text-sm">{j.label}</p>
              <p className="text-xs text-muted-foreground">{j.eventLabel} · {j.frequency}{j.cron !== j.defaultCron && <> · <code className="text-[11px]">{j.cron}</code></>}</p>
            </div>
            <div className="flex items-center gap-1.5">
              {j.running && <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" aria-label="Running" />}
              <StatusBadge tone={j.status === "active" ? "green" : "amber"}>{j.status === "active" ? "Active" : "Paused"}</StatusBadge>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div><p className="text-muted-foreground">Last run</p><p>{j.lastRunAt ? fmt(j.lastRunAt) : "Never"}</p></div>
            <div><p className="text-muted-foreground">Next run</p><p>{j.nextRunAt ? fmt(j.nextRunAt) : "—"}</p></div>
            <div><p className="text-muted-foreground">Last result</p><p>{j.lastResult ? `${j.lastResult.processed ?? 0} processed · ${j.lastResult.sent ?? 0} sent · ${j.lastResult.failed ?? 0} failed` : "—"}</p></div>
            <div><p className="text-muted-foreground">Duration</p><p>{fmtDuration(j.lastDurationMs)}</p></div>
          </div>
          <p className="text-[11px] text-muted-foreground">All-time: {j.totals.processed} processed · {j.totals.sent} sent · {j.totals.failed} failed</p>
          {j.lastError && <p className="text-xs text-red-600 dark:text-red-400 break-words">Last error: {j.lastError}</p>}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" disabled={busy === j.key || j.running} onClick={() => askRun(j)}><PlayCircle className="w-3.5 h-3.5 mr-1.5" />Run now</Button>
            {j.status === "active"
              ? <Button size="sm" variant="outline" disabled={busy === j.key} onClick={() => setStatus(j, "paused")}><Pause className="w-3.5 h-3.5 mr-1.5" />Pause</Button>
              : <Button size="sm" variant="outline" disabled={busy === j.key} onClick={() => setStatus(j, "active")}><Play className="w-3.5 h-3.5 mr-1.5" />Resume</Button>}
            {isSuper && <Button size="sm" variant="ghost" onClick={() => { setSchedFor(j); setCron(j.cron); }}><CalendarClock className="w-3.5 h-3.5 mr-1.5" />Schedule</Button>}
          </div>
        </CardContent></Card>
      ))}

      <AlertDialog open={!!runFor} onOpenChange={(o) => !o && setRunFor(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Run “{runFor?.job.label}” now?</AlertDialogTitle>
            <AlertDialogDescription>
              {runFor?.loading ? "Checking who is eligible…"
                : runFor?.plan ? (runFor.plan.eligibleCount === 0 ? "Nobody is eligible right now, so nothing would be sent."
                  : `This will email ${runFor.plan.eligibleCount} eligible recipient${runFor.plan.eligibleCount === 1 ? "" : "s"}${runFor.plan.alreadySentCount ? ` (${runFor.plan.alreadySentCount} already emailed will be skipped)` : ""}. The same rules as the scheduled run apply.`)
                : "This runs the job immediately, using the same rules as its schedule."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={!!runFor?.loading || runFor?.plan?.eligibleCount === 0} onClick={confirmRun}>Run now</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!schedFor} onOpenChange={(o) => !o && setSchedFor(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Schedule — {schedFor?.label}</DialogTitle><DialogDescription>Times are in IST (Asia/Kolkata).</DialogDescription></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5"><Label>Preset</Label>
              <Select onValueChange={setCron}><SelectTrigger><SelectValue placeholder="Choose a preset…" /></SelectTrigger>
                <SelectContent>{PRESETS.map((p) => <SelectItem key={p.cron} value={p.cron}>{p.label}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-1.5"><Label htmlFor="cron">Cron expression</Label>
              <Input id="cron" value={cron} onChange={(e) => setCron(e.target.value)} className="font-mono" placeholder="0 9 * * 1" />
              <p className="text-[11px] text-muted-foreground">minute hour day-of-month month day-of-week</p></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setSchedFor(null)}>Cancel</Button><Button onClick={saveCron} disabled={!cron.trim() || busy === schedFor?.key}>Save schedule</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
export default EmailJobsTab;
