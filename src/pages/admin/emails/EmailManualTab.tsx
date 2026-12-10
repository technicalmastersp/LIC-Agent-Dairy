import { useEffect, useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { SensitiveValue } from "@/components/SensitiveValue";
import { Search, X, Eye, Send, Loader2 } from "lucide-react";
import { searchEmailRecipients, previewEmailExecution, executeEmailEvent, getEmailTemplates } from "../../../../services/emailManagementService";
import type { EmailEventRow, ExecutionScope, PlanPreview, RecipientHit, EmailTemplateRow } from "@/types/pages/admin/AdminEmails.types";
import { StatusBadge, RunSummary } from "./emailUi";
import { apiMessage, apiCode, apiCount, newRequestId, useRunProgress } from "./emailHelpers";

interface Props { events: EmailEventRow[] | null; presetEvent: string | null; isSuper: boolean; onDone: () => void }

const SCOPE_LABEL: Record<ExecutionScope, (a: string) => string> = {
  one: (a) => `One specific ${a}`,
  selected: (a) => `Selected ${a}s`,
  all: (a) => `All eligible ${a}s`,
};

const EmailManualTab = ({ events, presetEvent, isSuper, onDone }: Props) => {
  const { toast } = useToast();
  const manualEvents = useMemo(() => (events || []).filter((e) => e.audience !== "lead"), [events]);
  const [eventKey, setEventKey] = useState<string>("");
  const [customAudience, setCustomAudience] = useState<"user" | "admin">("user");
  const [scope, setScope] = useState<ExecutionScope>("all");
  const [q, setQ] = useState(""); const dq = useDebouncedValue(q, 300);
  const [hits, setHits] = useState<RecipientHit[]>([]); const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState<RecipientHit[]>([]);
  const [plan, setPlan] = useState<PlanPreview | null>(null); const [previewing, setPreviewing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false); const [sending, setSending] = useState(false);
  const [override, setOverride] = useState(false); const [reason, setReason] = useState("");
  const [subject, setSubject] = useState(""); const [body, setBody] = useState(""); const [tplKey, setTplKey] = useState("");
  const [customTpls, setCustomTpls] = useState<EmailTemplateRow[]>([]);
  const [requestId, setRequestId] = useState(newRequestId());
  const [runId, setRunId] = useState<string | null>(null);
  const run = useRunProgress(runId);

  const ev = manualEvents.find((e) => e.key === eventKey);
  const isCustom = eventKey === "custom_email";
  const audience: "user" | "admin" = ev?.audience === "admin" ? "admin" : ev?.audience === "any" ? customAudience : "user";

  useEffect(() => { if (presetEvent && manualEvents.some((e) => e.key === presetEvent)) setEventKey(presetEvent); }, [presetEvent, manualEvents]);
  useEffect(() => { if (!eventKey && manualEvents.length) setEventKey(manualEvents[0].key); }, [manualEvents, eventKey]);
  useEffect(() => { if (isCustom) getEmailTemplates().then((t: EmailTemplateRow[]) => setCustomTpls(t.filter((x) => x.eventKey === "custom_email" && x.key !== "custom_email"))).catch(() => undefined); }, [isCustom]);

  // any change to what would be sent invalidates the previous preview
  useEffect(() => { setPlan(null); setRequestId(newRequestId()); }, [eventKey, scope, picked, customAudience, override, subject, body, tplKey]);
  useEffect(() => { setPicked([]); setHits([]); setQ(""); }, [eventKey, customAudience]);
  useEffect(() => { if (scope === "one" && picked.length > 1) setPicked(picked.slice(0, 1)); }, [scope]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (scope === "all" || !ev) return;
    if (dq.trim().length === 1) { setHits([]); return; }
    let live = true; setSearching(true);
    searchEmailRecipients(audience, dq.trim()).then((r: RecipientHit[]) => live && setHits(r)).catch(() => undefined).finally(() => live && setSearching(false));
    return () => { live = false; };
  }, [dq, scope, audience, ev]);

  const toggleHit = (h: RecipientHit) => setPicked((p) => (p.some((x) => x.id === h.id) ? p.filter((x) => x.id !== h.id) : scope === "one" ? [h] : [...p, h].slice(0, 500)));

  const customPayload = isCustom ? { custom: tplKey && !subject ? { templateKey: tplKey } : { subject, body } } : {};
  const canPreview = !!ev && (scope === "all" || picked.length > 0) && (!isCustom || !!tplKey || (subject.trim() && body.trim()));

  const doPreview = async () => {
    if (!ev) return; setPreviewing(true);
    try { setPlan(await previewEmailExecution({ eventKey, scope, ids: picked.map((p) => p.id), audience, override: override && isSuper })); }
    catch (e) { toast({ title: "Couldn't preview", description: apiMessage(e), variant: "destructive" }); }
    finally { setPreviewing(false); }
  };

  const send = async () => {
    if (!plan || !ev) return; setConfirmOpen(false); setSending(true);
    try {
      const res = await executeEmailEvent({ eventKey, scope, ids: picked.map((p) => p.id), audience, confirm: true, expectedCount: plan.eligibleCount, requestId,
        override: override && isSuper, overrideReason: reason, ...customPayload });
      setRunId(res.data.run._id); toast({ title: "Sending started", description: `${plan.eligibleCount} recipient${plan.eligibleCount === 1 ? "" : "s"}` });
      setPlan(null); setRequestId(newRequestId()); onDone();
    } catch (e) {
      if (apiCode(e) === "CONFIRMATION_REQUIRED") { toast({ title: "Recipient list changed", description: `Now ${apiCount(e) ?? "a different number of"} eligible. Review and confirm again.`, variant: "destructive" }); doPreview(); }
      else toast({ title: "Couldn't send", description: apiMessage(e), variant: "destructive" });
    } finally { setSending(false); }
  };

  const onSendClick = () => { if (plan && plan.eligibleCount > 1) setConfirmOpen(true); else send(); };

  if (!events) return null;
  const aud = audience;

  return (
    <div className="space-y-4">
      <Card><CardContent className="p-4 space-y-5">
        <div className="space-y-1.5">
          <Label>Email event</Label>
          <Select value={eventKey} onValueChange={setEventKey}>
            <SelectTrigger aria-label="Email event"><SelectValue placeholder="Select email event" /></SelectTrigger>
            <SelectContent>{manualEvents.map((e) => <SelectItem key={e.key} value={e.key} disabled={!e.enabled}>{e.label}{!e.enabled ? " (disabled)" : ""}</SelectItem>)}</SelectContent>
          </Select>
          {ev && <p className="text-xs text-muted-foreground">{ev.description}</p>}
        </div>

        {ev?.audience === "any" && (
          <div className="space-y-1.5"><Label>Send to</Label>
            <RadioGroup value={customAudience} onValueChange={(v) => setCustomAudience(v as "user" | "admin")} className="flex gap-4">
              <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="user" />Users</label>
              <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="admin" />Admins</label>
            </RadioGroup></div>
        )}

        <div className="space-y-2">
          <Label>Target audience</Label>
          <RadioGroup value={scope} onValueChange={(v) => setScope(v as ExecutionScope)} className="space-y-1.5">
            {(Object.keys(SCOPE_LABEL) as ExecutionScope[]).map((s) => (
              <label key={s} className="flex items-center gap-2 text-sm"><RadioGroupItem value={s} />{SCOPE_LABEL[s](aud)}</label>
            ))}
          </RadioGroup>
        </div>

        {scope !== "all" && (
          <div className="space-y-2">
            <Label htmlFor="rcpt-search">{scope === "one" ? `Find the ${aud}` : `Find ${aud}s to add`}</Label>
            <div className="relative"><Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input id="rcpt-search" className="pl-9" placeholder="Name, email or ID — type 2+ characters" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            {picked.length > 0 && (
              <div className="flex flex-wrap gap-1.5">{picked.map((p) => (
                <span key={p.id} className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary text-xs pl-2.5 pr-1 py-1">
                  {p.name}<button type="button" onClick={() => toggleHit(p)} className="rounded-full p-0.5 hover:bg-primary/20" aria-label={`Remove ${p.name}`}><X className="w-3 h-3" /></button></span>))}</div>
            )}
            <div className="rounded-lg border border-border max-h-56 overflow-auto divide-y divide-border" role="listbox" aria-label="Search results">
              {searching && <p className="p-3 text-xs text-muted-foreground flex items-center gap-2"><Loader2 className="w-3 h-3 animate-spin" />Searching…</p>}
              {!searching && hits.length === 0 && <p className="p-3 text-xs text-muted-foreground">{dq.trim().length === 1 ? "Type at least 2 characters." : "No matching active accounts."}</p>}
              {hits.map((h) => {
                const on = picked.some((p) => p.id === h.id);
                return (
                  <button type="button" key={h.id} role="option" aria-selected={on} onClick={() => toggleHit(h)} className="w-full flex items-center gap-3 p-2.5 text-left hover:bg-muted/50">
                    <Checkbox checked={on} tabIndex={-1} aria-hidden />
                    <span className="min-w-0"><span className="block text-sm truncate">{h.name}</span><span className="block text-xs text-muted-foreground truncate"><SensitiveValue field="email" value={h.email} /></span></span>
                  </button>);
              })}
            </div>
          </div>
        )}

        {isCustom && (
          <div className="space-y-3 border-t border-border pt-4">
            <div className="space-y-1.5"><Label>Saved template (optional)</Label>
              <Select value={tplKey} onValueChange={(v) => { setTplKey(v); const t = customTpls.find((x) => x.key === v); if (t) { setSubject(""); setBody(""); } }}>
                <SelectTrigger><SelectValue placeholder="Write a message below, or choose a template" /></SelectTrigger>
                <SelectContent>{customTpls.length === 0 ? <div className="p-2 text-xs text-muted-foreground">No saved custom templates yet</div> : customTpls.map((t) => <SelectItem key={t.key} value={t.key}>{t.name}</SelectItem>)}</SelectContent></Select></div>
            {!tplKey && (<>
              <div className="space-y-1.5"><Label htmlFor="c-sub">Subject</Label><Input id="c-sub" value={subject} maxLength={200} onChange={(e) => setSubject(e.target.value)} /></div>
              <div className="space-y-1.5"><Label htmlFor="c-body">Message</Label><Textarea id="c-body" rows={7} value={body} maxLength={10000} onChange={(e) => setBody(e.target.value)} placeholder={"Hello {{name}},\n\n…"} />
                <p className="text-[11px] text-muted-foreground">Plain text. Variables: {"{{name}} {{email}} {{companyName}} {{supportEmail}} {{dashboardUrl}}"}. Everything is escaped — no HTML.</p></div>
            </>)}
          </div>
        )}

        {isSuper && (
          <div className="rounded-lg border border-dashed border-border p-3 space-y-2">
            <label className="flex items-start gap-2 text-sm"><Checkbox checked={override} onCheckedChange={(v) => setOverride(v === true)} className="mt-0.5" />
              <span>Override duplicate protection <span className="block text-xs text-muted-foreground">Re-sends to people who already received this email. Eligibility rules still apply. Logged with your reason.</span></span></label>
            {override && <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (min 5 characters)" aria-label="Override reason" maxLength={200} />}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={doPreview} disabled={!canPreview || previewing}>{previewing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Eye className="w-4 h-4 mr-2" />}Preview recipients</Button>
        </div>
      </CardContent></Card>

      {plan && (
        <Card><CardContent className="p-4 space-y-3" aria-live="polite">
          <div className="flex items-baseline gap-2"><span className="text-2xl font-semibold">{plan.eligibleCount}</span><span className="text-sm text-muted-foreground">recipient{plan.eligibleCount === 1 ? "" : "s"} will receive this email</span></div>
          <div className="flex flex-wrap gap-1.5">
            {plan.alreadySentCount > 0 && <StatusBadge tone="gray">{plan.alreadySentCount} already emailed — skipped</StatusBadge>}
            {plan.ineligibleCount > 0 && <StatusBadge tone="amber">{plan.ineligibleCount} selected not eligible right now</StatusBadge>}
            {plan.suppressedCount > 0 && <StatusBadge tone="red">{plan.suppressedCount} address(es) bounced recently — skipped</StatusBadge>}
            {!plan.eventEnabled && <StatusBadge tone="red">Event or sending is disabled</StatusBadge>}
          </div>
          {plan.sample.length > 0 && (
            <ul className="text-xs text-muted-foreground space-y-0.5">{plan.sample.map((s) => <li key={s.id}>{s.name} · <SensitiveValue field="email" value={s.email} /></li>)}{plan.eligibleCount > plan.sample.length && <li>…and {plan.eligibleCount - plan.sample.length} more</li>}</ul>
          )}
          <Button onClick={onSendClick} disabled={sending || plan.eligibleCount === 0 || !plan.eventEnabled || (override && reason.trim().length < 5)}>
            {sending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}Send to {plan.eligibleCount} recipient{plan.eligibleCount === 1 ? "" : "s"}
          </Button>
          {plan.eligibleCount === 0 && <p className="text-xs text-muted-foreground">Nobody is eligible for this event right now, so there is nothing to send.</p>}
        </CardContent></Card>
      )}

      {run && <RunSummary run={run} />}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Send to {plan?.eligibleCount} recipients?</AlertDialogTitle>
            <AlertDialogDescription>“{ev?.label}” will be emailed to {plan?.eligibleCount} {aud}s. Emails cannot be recalled once sent.{override ? " Duplicate protection is overridden for this run." : ""}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={send}>Yes, send</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
export default EmailManualTab;
