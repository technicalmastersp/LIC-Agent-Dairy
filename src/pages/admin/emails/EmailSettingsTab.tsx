import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Save } from "lucide-react";
import { getEmailSettings, updateEmailSettings } from "../../../../services/emailManagementService";
import type { EmailSettingsData } from "@/types/pages/admin/AdminEmails.types";
import { Spinner } from "./emailUi";
import { apiMessage } from "./emailHelpers";

type Field = { key: string; label: string; unit: string; hint?: string };
const GROUPS: { title: string; desc: string; fields: Field[] }[] = [
  { title: "Sending limits", desc: "Protects your mail account and reputation.", fields: [
    { key: "dailySendLimit", label: "Daily send limit", unit: "emails / day", hint: "Automatic runs defer the rest to the next run; manual runs are refused." },
    { key: "maxBulkRecipients", label: "Max recipients per execution", unit: "recipients" },
    { key: "throttleMs", label: "Pause between emails", unit: "ms" } ] },
  { title: "Retry policy", desc: "For temporary failures such as timeouts. Rejected addresses are not retried.", fields: [
    { key: "retryMaxAttempts", label: "Maximum attempts", unit: "attempts" },
    { key: "retryBackoffMinutes", label: "Wait before retrying", unit: "minutes" } ] },
  { title: "User automation", desc: "Who counts as eligible for each automatic email.", fields: [
    { key: "incompleteAccountHours", label: "Incomplete-profile reminder after", unit: "hours", hint: "No record added since signing up." },
    { key: "incompleteLookbackDays", label: "…only for accounts newer than", unit: "days", hint: "Keeps a first run from mailing very old accounts." },
    { key: "inactiveUserDays", label: "Inactive user after", unit: "days" },
    { key: "inactiveCooldownDays", label: "Minimum gap between inactive reminders", unit: "days" },
    { key: "welcomeLookbackDays", label: "Welcome email can be re-sent for accounts newer than", unit: "days" },
    { key: "firstRecordLookbackDays", label: "First-record email for accounts newer than", unit: "days" } ] },
  { title: "Admin automation", desc: "", fields: [
    { key: "adminInactiveDays", label: "Admin inactive after", unit: "days" },
    { key: "adminReminderCooldownDays", label: "Minimum gap between admin reminders", unit: "days" },
    { key: "adminOnboardingLookbackDays", label: "Onboarding guide for admins newer than", unit: "days" } ] },
  { title: "Customer pitching", desc: "", fields: [
    { key: "pitchCooldownDays", label: "Don't pitch the same address again for", unit: "days" },
    { key: "followUpAfterDays", label: "Follow-up reminder after", unit: "days without reply" } ] },
];

const EmailSettingsTab = ({ isSuper, onSaved }: { isSuper: boolean; onSaved: () => void }) => {
  const { toast } = useToast();
  const [data, setData] = useState<EmailSettingsData | null>(null);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [master, setMaster] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try { const d: EmailSettingsData = await getEmailSettings(); setData(d); setMaster(d.settings.globalEnabled as boolean); setVals(Object.fromEntries(Object.entries(d.limits).map(([k]) => [k, String(d.settings[k])]))); } catch { /* toasted */ }
  };
  useEffect(() => { load(); }, []);
  if (!data) return <Spinner />;

  const errorFor = (k: string) => { const l = data.limits[k]; const n = Number(vals[k]); return !Number.isInteger(n) || n < l.min || n > l.max ? `Whole number from ${l.min} to ${l.max}` : ""; };
  const hasErr = Object.keys(data.limits).some((k) => errorFor(k));
  const dirty = master !== data.settings.globalEnabled || Object.keys(data.limits).some((k) => String(data.settings[k]) !== vals[k]);

  const save = async () => {
    setSaving(true);
    try { await updateEmailSettings({ globalEnabled: master, ...Object.fromEntries(Object.keys(data.limits).map((k) => [k, Number(vals[k])])) }); toast({ title: "Settings saved" }); await load(); onSaved(); }
    catch (e) { toast({ title: "Couldn't save", description: apiMessage(e), variant: "destructive" }); } finally { setSaving(false); }
  };

  return (
    <div className="space-y-4">
      {!isSuper && <p className="text-sm text-muted-foreground">Only a superadmin can change these settings.</p>}
      <Card><CardContent className="p-4 flex items-center justify-between gap-3">
        <div><p className="text-sm font-medium">Email sending</p><p className="text-xs text-muted-foreground">Master switch. When off, no event sends — automatic or manual.</p></div>
        <Switch checked={master} disabled={!isSuper} onCheckedChange={setMaster} aria-label="Email sending master switch" />
      </CardContent></Card>
      {GROUPS.map((g) => (
        <Card key={g.title}><CardContent className="p-4 space-y-3">
          <div><p className="text-sm font-medium">{g.title}</p>{g.desc && <p className="text-xs text-muted-foreground">{g.desc}</p>}</div>
          <div className="grid sm:grid-cols-2 gap-3">
            {g.fields.map((f) => (
              <div key={f.key} className="space-y-1.5">
                <Label htmlFor={f.key} className="text-xs">{f.label}</Label>
                <div className="flex items-center gap-2"><Input id={f.key} inputMode="numeric" value={vals[f.key] ?? ""} disabled={!isSuper} onChange={(e) => setVals({ ...vals, [f.key]: e.target.value.replace(/[^0-9]/g, "") })} aria-invalid={!!errorFor(f.key)} className="max-w-[120px]" /><span className="text-xs text-muted-foreground">{f.unit}</span></div>
                {errorFor(f.key) ? <p className="text-[11px] text-red-600 dark:text-red-400">{errorFor(f.key)}</p> : f.hint && <p className="text-[11px] text-muted-foreground">{f.hint}</p>}
              </div>))}
          </div>
        </CardContent></Card>))}
      <Card><CardContent className="p-4 text-xs text-muted-foreground space-y-1">
        <p>Scheduling timezone: <strong>{data.timezone}</strong>. Job schedules are edited under “Scheduled jobs”.</p>
        {data.automationDisabledByEnv && <p>Scheduled jobs are disabled on this server via EMAIL_AUTOMATION_DISABLED.</p>}
      </CardContent></Card>
      {isSuper && <div className="flex justify-end"><Button onClick={save} disabled={!dirty || hasErr || saving}>{saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}Save settings</Button></div>}
    </div>
  );
};
export default EmailSettingsTab;
