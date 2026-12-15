import { useEffect, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { Pencil, Plus, RotateCcw, Trash2, Eye } from "lucide-react";
import { getEmailTemplates, updateEmailTemplate, resetEmailTemplate, createEmailTemplate, deleteEmailTemplate, previewEmailTemplate } from "../../../../services/emailManagementService";
import type { EmailTemplateRow } from "@/types/pages/admin/AdminEmails.types";
import { Spinner, StatusBadge } from "./emailUi";
import { apiMessage, prettyEvent } from "./emailHelpers";

const NEW_VARS: Record<string, string[]> = {
  custom_email: ["name", "email", "companyName", "supportEmail", "dashboardUrl"],
  customer_pitch: ["name", "email", "companyName", "supportEmail", "siteUrl"],
};

const EmailTemplatesTab = ({ isSuper, labels }: { isSuper: boolean; labels: Record<string, string> }) => {
  const { toast } = useToast();
  const [tpls, setTpls] = useState<EmailTemplateRow[] | null>(null);
  const [editing, setEditing] = useState<EmailTemplateRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState(""); const [eventKey, setEventKey] = useState("custom_email");
  const [subject, setSubject] = useState(""); const [body, setBody] = useState("");
  const [html, setHtml] = useState(""); const [unknown, setUnknown] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<EmailTemplateRow | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const open = !!editing || creating;
  const vars = editing ? editing.variables : NEW_VARS[eventKey];
  const readOnly = !isSuper || !!editing?.readOnly;

  const load = async () => { try { setTpls(await getEmailTemplates()); } catch { setTpls([]); } };
  useEffect(() => { load(); }, []);

  const ds = useDebouncedValue(subject, 400); const db = useDebouncedValue(body, 400);
  useEffect(() => {
    if (!open || editing?.readOnly) { setHtml(""); return; }
    let live = true;
    previewEmailTemplate({ subject: ds, body: db, variables: vars }).then((r: { html: string; unknownVariables: string[] }) => { if (live) { setHtml(r.html); setUnknown(r.unknownVariables); } }).catch(() => undefined);
    return () => { live = false; };
  }, [ds, db, open]); // eslint-disable-line react-hooks/exhaustive-deps

  const edit = (t: EmailTemplateRow) => { setEditing(t); setSubject(t.subject); setBody(t.body); setName(t.name); };
  const startNew = () => { setCreating(true); setName(""); setEventKey("custom_email"); setSubject(""); setBody(""); };
  const close = () => { setEditing(null); setCreating(false); };

  const insertVar = (v: string) => {
    const el = bodyRef.current; const token = `{{${v}}}`;
    if (!el) { setBody(body + token); return; }
    const s = el.selectionStart ?? body.length; const e = el.selectionEnd ?? s;
    setBody(body.slice(0, s) + token + body.slice(e));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + token.length, s + token.length); });
  };

  const save = async () => {
    setSaving(true);
    try {
      if (creating) await createEmailTemplate({ name, eventKey, subject, body });
      else if (editing) await updateEmailTemplate(editing.key, { subject, body, name });
      toast({ title: "Template saved" }); close(); load();
    } catch (e) { toast({ title: "Couldn't save", description: apiMessage(e), variant: "destructive" }); } finally { setSaving(false); }
  };
  const reset = async () => {
    if (!editing) return;
    try { await resetEmailTemplate(editing.key); toast({ title: "Restored to default" }); close(); load(); } catch (e) { toast({ title: "Couldn't reset", description: apiMessage(e), variant: "destructive" }); }
  };
  const remove = async () => {
    if (!toDelete) return;
    try { await deleteEmailTemplate(toDelete.key); toast({ title: "Template deleted" }); setToDelete(null); load(); } catch (e) { toast({ title: "Couldn't delete", description: apiMessage(e), variant: "destructive" }); }
  };

  if (!tpls) return <Spinner />;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">Templates are plain text with {"{{variables}}"}; every value is escaped, so no HTML or scripts can be injected.{!isSuper && " Only a superadmin can edit templates."}</p>
        {isSuper && <Button size="sm" onClick={startNew}><Plus className="w-3.5 h-3.5 mr-1.5" />New</Button>}
      </div>
      {tpls.map((t) => (
        <Card key={t.key}><CardContent className="p-4 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0"><p className="text-sm font-medium">{t.name}</p><p className="text-xs text-muted-foreground truncate">{t.readOnly ? "Subject fixed in code" : t.subject}</p></div>
            <div className="flex gap-1.5 shrink-0">{t.eventKey && <StatusBadge tone="gray">{prettyEvent(t.eventKey, labels)}</StatusBadge>}<StatusBadge tone={t.isSystem ? "blue" : "green"}>{t.isSystem ? "Built-in" : "Custom"}</StatusBadge></div>
          </div>
          {t.variables.length > 0 && <div className="flex flex-wrap gap-1">{t.variables.map((v) => <code key={v} className="text-[11px] bg-muted rounded px-1.5 py-0.5">{`{{${v}}}`}</code>)}</div>}
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => edit(t)} disabled={!!t.readOnly}>{isSuper ? <Pencil className="w-3.5 h-3.5 mr-1.5" /> : <Eye className="w-3.5 h-3.5 mr-1.5" />}{isSuper ? "Edit" : "View"}</Button>
            {isSuper && !t.isSystem && <Button size="sm" variant="ghost" onClick={() => setToDelete(t)}><Trash2 className="w-3.5 h-3.5 mr-1.5" />Delete</Button>}
          </div>
        </CardContent></Card>
      ))}

      <Dialog open={open} onOpenChange={(o) => !o && close()}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{creating ? "New template" : editing?.name}</DialogTitle><DialogDescription>Subject and body support the variables below.</DialogDescription></DialogHeader>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-3">
              {creating && (<>
                <div className="space-y-1.5"><Label htmlFor="t-name">Name</Label><Input id="t-name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} /></div>
                <div className="space-y-1.5"><Label>Used for</Label><Select value={eventKey} onValueChange={setEventKey}><SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="custom_email">Custom emails</SelectItem><SelectItem value="customer_pitch">Customer pitches</SelectItem></SelectContent></Select></div>
              </>)}
              <div className="space-y-1.5"><Label htmlFor="t-sub">Subject</Label><Input id="t-sub" value={subject} maxLength={200} readOnly={readOnly} onChange={(e) => setSubject(e.target.value)} /></div>
              <div className="space-y-1.5"><Label htmlFor="t-body">Body</Label><Textarea id="t-body" ref={bodyRef} rows={11} value={body} maxLength={10000} readOnly={readOnly} onChange={(e) => setBody(e.target.value)} className="font-mono text-xs" /></div>
              <div className="space-y-1"><p className="text-xs text-muted-foreground">Variables{!readOnly && " (click to insert)"}</p>
                <div className="flex flex-wrap gap-1">{vars.map((v) => <button type="button" key={v} disabled={readOnly} onClick={() => insertVar(v)} className="text-[11px] bg-muted hover:bg-muted/70 rounded px-1.5 py-0.5 font-mono disabled:opacity-60">{`{{${v}}}`}</button>)}</div></div>
              {unknown.length > 0 && <p className="text-xs text-red-600 dark:text-red-400" role="alert">Unknown variable(s): {unknown.map((u) => `{{${u}}}`).join(", ")}</p>}
            </div>
            <div className="space-y-1.5"><p className="text-xs text-muted-foreground">Preview (sample data)</p>
              <iframe title="Email preview" sandbox="" srcDoc={html} className="w-full h-[420px] rounded-lg border border-border bg-white" /></div>
          </div>
          <DialogFooter className="gap-2 sm:justify-between">
            <div>{isSuper && editing && editing.isSystem && TEMPLATE_HAS_DEFAULT(editing) && <Button variant="ghost" onClick={reset}><RotateCcw className="w-3.5 h-3.5 mr-1.5" />Reset to default</Button>}</div>
            <div className="flex gap-2"><Button variant="outline" onClick={close}>{readOnly ? "Close" : "Cancel"}</Button>
              {!readOnly || creating ? <Button onClick={save} disabled={saving || !subject.trim() || !body.trim() || unknown.length > 0 || (creating && !name.trim())}>Save template</Button> : null}</div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete “{toDelete?.name}”?</AlertDialogTitle><AlertDialogDescription>This removes the saved template. Emails already sent are not affected.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={remove}>Delete</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

const TEMPLATE_HAS_DEFAULT = (t: EmailTemplateRow) => !!t.defaultSubject;
export default EmailTemplatesTab;
