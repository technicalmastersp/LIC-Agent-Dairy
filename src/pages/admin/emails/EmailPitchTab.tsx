import { useCallback, useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { SensitiveValue } from "@/components/SensitiveValue";
import { Loader2, Send, Save, History, Search } from "lucide-react";
import { formatISTDateTime as fmt } from "@/utils/dateFormat";
import { getEmailTemplates, getPitchLeads, savePitchLead, sendPitchEmail, updatePitchLead, getPitchLeadHistory } from "../../../../services/emailManagementService";
import type { EmailTemplateRow, PitchLead, LeadStatus, Pagination, EmailLogRow } from "@/types/pages/admin/AdminEmails.types";
import { Spinner, EmptyState, StatusBadge, EmailStatusBadge } from "./emailUi";
import { apiMessage, apiCode } from "./emailHelpers";

const LEAD_TONE: Record<LeadStatus, "gray" | "blue" | "green" | "amber" | "red"> = { new: "gray", pitched: "blue", replied: "green", converted: "green", unsubscribed: "red", bounced: "red" };
const isDue = (l: PitchLead) => l.status === "pitched" && !l.unsubscribed && !!l.followUpAt && new Date(l.followUpAt) <= new Date();

const EmailPitchTab = ({ isSuper, enabled, onSent }: { isSuper: boolean; enabled: boolean; onSent: () => void }) => {
  const { toast } = useToast();
  // composer
  const [type, setType] = useState<"existing_customer" | "unknown_lead">("unknown_lead");
  const [name, setName] = useState(""); const [email, setEmail] = useState("");
  const [tpls, setTpls] = useState<EmailTemplateRow[]>([]); const [tplKey, setTplKey] = useState("customer_pitch");
  const [subject, setSubject] = useState(""); const [body, setBody] = useState("");
  const [consent, setConsent] = useState(false); const [override, setOverride] = useState(false); const [reason, setReason] = useState("");
  const [busy, setBusy] = useState<"send" | "save" | null>(null); const [formError, setFormError] = useState<{ code?: string; message: string } | null>(null);
  // leads list
  const [leads, setLeads] = useState<PitchLead[] | null>(null); const [pg, setPg] = useState<Pagination>({ total: 0, page: 1, pages: 1 });
  const [status, setStatus] = useState("all"); const [due, setDue] = useState(false); const [q, setQ] = useState(""); const dq = useDebouncedValue(q, 300); const [page, setPage] = useState(1);
  const [hist, setHist] = useState<{ lead: PitchLead; history: EmailLogRow[] } | null>(null);
  const [noteFor, setNoteFor] = useState<PitchLead | null>(null); const [note, setNote] = useState("");

  useEffect(() => { getEmailTemplates().then((t: EmailTemplateRow[]) => {
    const list = t.filter((x) => x.eventKey === "customer_pitch" && x.key !== "pitch_followup_internal");
    setTpls(list); const d = list.find((x) => x.key === "customer_pitch") || list[0];
    if (d) { setTplKey(d.key); setSubject(d.subject); setBody(d.body); }
  }).catch(() => undefined); }, []);

  const loadLeads = useCallback(async () => {
    try {
      const d = await getPitchLeads({ page, status: status === "all" ? "" : status, followUp: due ? "due" : "", q: dq });
      setLeads(d.leads); setPg(d.pagination);
    } catch { setLeads([]); }
  }, [page, status, due, dq]);
  useEffect(() => { loadLeads(); }, [loadLeads]);
  useEffect(() => { setPage(1); }, [status, due, dq]);

  const pickTemplate = (k: string) => { setTplKey(k); const t = tpls.find((x) => x.key === k); if (t) { setSubject(t.subject); setBody(t.body); } };
  const valid = name.trim().length >= 2 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const save = async () => {
    setBusy("save"); setFormError(null);
    try { await savePitchLead({ name, email, type }); toast({ title: "Contact saved as a lead" }); loadLeads(); }
    catch (e) { setFormError({ code: apiCode(e), message: apiMessage(e) }); }
    finally { setBusy(null); }
  };
  const send = async () => {
    setBusy("send"); setFormError(null);
    try {
      await sendPitchEmail({ name, email, type, templateKey: tplKey, subject, body, consentConfirmed: consent, override: override && isSuper, overrideReason: reason });
      toast({ title: "Pitch email sent", description: email }); setName(""); setEmail(""); setConsent(false); setOverride(false); setReason(""); loadLeads(); onSent();
    } catch (e) { setFormError({ code: apiCode(e), message: apiMessage(e) }); loadLeads(); }
    finally { setBusy(null); }
  };

  const mark = async (l: PitchLead, s: "replied" | "converted") => {
    try { await updatePitchLead(l._id, { status: s }); toast({ title: `Marked ${s}` }); loadLeads(); } catch (e) { toast({ title: "Couldn't update", description: apiMessage(e), variant: "destructive" }); }
  };
  const saveNote = async () => { if (!noteFor) return; try { await updatePitchLead(noteFor._id, { notes: note }); setNoteFor(null); loadLeads(); } catch (e) { toast({ title: "Couldn't save", description: apiMessage(e), variant: "destructive" }); } };
  const openHistory = async (l: PitchLead) => { try { setHist(await getPitchLeadHistory(l._id)); } catch { /* toasted */ } };

  return (
    <div className="space-y-4">
      <Card><CardContent className="p-4 space-y-4">
        <div className="flex items-center justify-between"><p className="font-medium text-sm">New pitch email</p><StatusBadge tone="gray">Manual</StatusBadge></div>
        {!enabled && <p className="text-sm text-amber-700 dark:text-amber-400" role="alert">Customer pitching is disabled — enable it in Email events to send.</p>}
        <div className="space-y-1.5"><Label>Recipient type</Label>
          <RadioGroup value={type} onValueChange={(v) => setType(v as typeof type)} className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="existing_customer" />Existing customer</label>
            <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="unknown_lead" />Unknown contact / lead</label>
          </RadioGroup></div>
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="space-y-1.5"><Label htmlFor="p-name">Recipient name</Label><Input id="p-name" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} placeholder="Enter recipient's name" autoComplete="off" /></div>
          <div className="space-y-1.5"><Label htmlFor="p-email">Email address</Label><Input id="p-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="recipient@example.com" autoComplete="off" /></div>
        </div>
        <div className="space-y-1.5"><Label>Email template</Label>
          <Select value={tplKey} onValueChange={pickTemplate}><SelectTrigger><SelectValue placeholder="Select pitching template" /></SelectTrigger>
            <SelectContent>{tpls.map((t) => <SelectItem key={t.key} value={t.key}>{t.name}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1.5"><Label htmlFor="p-sub">Subject</Label><Input id="p-sub" value={subject} maxLength={200} onChange={(e) => setSubject(e.target.value)} /></div>
        <div className="space-y-1.5"><Label htmlFor="p-body">Email content</Label><Textarea id="p-body" rows={8} value={body} maxLength={10000} onChange={(e) => setBody(e.target.value)} />
          <p className="text-[11px] text-muted-foreground">Variables: {"{{name}} {{email}} {{companyName}} {{supportEmail}} {{siteUrl}}"}. An unsubscribe link is added automatically.</p></div>
        <label className="flex items-start gap-2 text-sm"><Checkbox checked={consent} onCheckedChange={(v) => setConsent(v === true)} className="mt-0.5" />
          <span>I confirm this contact may be emailed for business outreach (e.g. they enquired, are an existing customer, or shared their address for this purpose).</span></label>
        {isSuper && (
          <div className="rounded-lg border border-dashed border-border p-3 space-y-2">
            <label className="flex items-start gap-2 text-sm"><Checkbox checked={override} onCheckedChange={(v) => setOverride(v === true)} className="mt-0.5" /><span>Override duplicate-pitch protection</span></label>
            {override && <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (min 5 characters)" aria-label="Override reason" maxLength={200} />}
          </div>
        )}
        {formError && (
          <p className="text-sm text-red-600 dark:text-red-400" role="alert">{formError.message}{formError.code === "DUPLICATE_PITCH" && !isSuper ? "" : ""}</p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button onClick={send} disabled={!enabled || !valid || !consent || !subject.trim() || !body.trim() || busy !== null || (override && reason.trim().length < 5)}>
            {busy === "send" ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}Send pitch email</Button>
          <Button variant="outline" onClick={save} disabled={!valid || busy !== null}>{busy === "save" ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}Save as lead only</Button>
        </div>
      </CardContent></Card>

      <Card><CardContent className="p-4 space-y-3">
        <p className="font-medium text-sm">Pitch history &amp; leads</p>
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-[160px]"><Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search leads" /></div>
          <Select value={status} onValueChange={setStatus}><SelectTrigger className="w-[140px]" aria-label="Status filter"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">All statuses</SelectItem>{(["new", "pitched", "replied", "converted", "unsubscribed", "bounced"] as const).map((s) => <SelectItem key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</SelectItem>)}</SelectContent></Select>
          <label className="flex items-center gap-2 text-sm"><Checkbox checked={due} onCheckedChange={(v) => setDue(v === true)} />Follow-up due</label>
        </div>
        {!leads ? <Spinner /> : leads.length === 0 ? <EmptyState>No contacts yet.</EmptyState> : (
          <ul className="divide-y divide-border">
            {leads.map((l) => (
              <li key={l._id} className="py-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0"><p className="text-sm font-medium truncate">{l.name}</p><p className="text-xs text-muted-foreground truncate"><SensitiveValue field="email" value={l.email} /></p></div>
                  <div className="flex flex-wrap gap-1 justify-end">
                    <StatusBadge tone={LEAD_TONE[l.status]}>{l.status}</StatusBadge>
                    {isDue(l) && <StatusBadge tone="amber">Follow-up due</StatusBadge>}
                    <StatusBadge tone="gray">{l.type === "existing_customer" ? "Customer" : "Lead"}</StatusBadge>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">{l.pitchCount} pitch{l.pitchCount === 1 ? "" : "es"}{l.lastPitchedAt ? ` · last ${fmt(l.lastPitchedAt)}` : ""}{l.followUpAt && l.status === "pitched" ? ` · follow up ${fmt(l.followUpAt)}` : ""}</p>
                {l.notes && <p className="text-xs italic text-muted-foreground break-words">{l.notes}</p>}
                <div className="flex flex-wrap gap-1.5">
                  <Button size="sm" variant="outline" onClick={() => openHistory(l)}><History className="w-3.5 h-3.5 mr-1.5" />History</Button>
                  {!l.unsubscribed && l.status === "pitched" && <Button size="sm" variant="outline" onClick={() => mark(l, "replied")}>Mark replied</Button>}
                  {!l.unsubscribed && l.status !== "converted" && <Button size="sm" variant="outline" onClick={() => mark(l, "converted")}>Mark converted</Button>}
                  {!l.unsubscribed && <Button size="sm" variant="ghost" onClick={() => { setNoteFor(l); setNote(l.notes || ""); }}>Note</Button>}
                  {!l.unsubscribed && l.status !== "bounced" && <Button size="sm" variant="ghost" onClick={() => { setType(l.type); setName(l.name); setEmail(l.email); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Pitch again</Button>}
                </div>
              </li>))}
          </ul>)}
        {pg.pages > 1 && (
          <div className="flex items-center justify-between pt-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
            <span className="text-xs text-muted-foreground">Page {pg.page} of {pg.pages}</span>
            <Button size="sm" variant="outline" disabled={page >= pg.pages} onClick={() => setPage(page + 1)}>Next</Button>
          </div>)}
      </CardContent></Card>

      <Dialog open={!!hist} onOpenChange={(o) => !o && setHist(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Pitch history — {hist?.lead.name}</DialogTitle><DialogDescription>Every pitch and follow-up email for this address.</DialogDescription></DialogHeader>
          <div className="max-h-80 overflow-auto divide-y divide-border">
            {hist?.history.length === 0 && <EmptyState>No emails sent yet.</EmptyState>}
            {hist?.history.map((h) => (
              <div key={h._id} className="py-2 text-sm"><div className="flex items-center justify-between gap-2"><span className="truncate">{h.subject || "—"}</span><EmailStatusBadge status={h.status} /></div>
                <p className="text-xs text-muted-foreground">{fmt(h.createdAt)}{h.triggeredByName ? ` · by ${h.triggeredByName}` : ""}</p>{h.error && <p className="text-xs text-red-600 dark:text-red-400 break-words">{h.error}</p>}</div>))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!noteFor} onOpenChange={(o) => !o && setNoteFor(null)}>
        <DialogContent><DialogHeader><DialogTitle>Note — {noteFor?.name}</DialogTitle></DialogHeader>
          <Textarea rows={4} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} aria-label="Lead note" />
          <DialogFooter><Button variant="outline" onClick={() => setNoteFor(null)}>Cancel</Button><Button onClick={saveNote}>Save note</Button></DialogFooter></DialogContent>
      </Dialog>
    </div>
  );
};
export default EmailPitchTab;
