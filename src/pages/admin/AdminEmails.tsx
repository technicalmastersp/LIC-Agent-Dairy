import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import AdminLayout from "./AdminLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getCurrentUser } from "@/utils/auth";
import { getEmailEvents } from "../../../services/emailManagementService";
import type { EmailEventRow } from "@/types/pages/admin/AdminEmails.types";
import EmailOverviewTab from "./emails/EmailOverviewTab";
import EmailEventsTab from "./emails/EmailEventsTab";
import EmailJobsTab from "./emails/EmailJobsTab";
import EmailManualTab from "./emails/EmailManualTab";
import EmailPitchTab from "./emails/EmailPitchTab";
import EmailLogsTab from "./emails/EmailLogsTab";
import EmailTemplatesTab from "./emails/EmailTemplatesTab";
import EmailSettingsTab from "./emails/EmailSettingsTab";

const TABS = [
  { key: "overview", label: "Overview" }, { key: "events", label: "Email events" }, { key: "jobs", label: "Scheduled jobs" },
  { key: "manual", label: "Manual trigger" }, { key: "pitch", label: "Customer pitching" }, { key: "logs", label: "Email logs" },
  { key: "templates", label: "Templates" }, { key: "settings", label: "Settings" },
] as const;

/**
 * Admin → Emails management. One place for every automated email event, scheduled job, manual
 * trigger, customer pitch, template and the central send history. All rules live on the server
 * (backend services/email/*); this page only shows state and asks for confirmation.
 */
const AdminEmails = () => {
  const isSuper = getCurrentUser()?.role === "superadmin";
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.key === params.get("tab")) ? (params.get("tab") as string) : "overview";
  const [events, setEvents] = useState<EmailEventRow[] | null>(null);
  const [presetEvent, setPresetEvent] = useState<string | null>(null);

  const loadEvents = useCallback(async () => { try { setEvents(await getEmailEvents()); } catch { setEvents([]); } }, []);
  useEffect(() => { loadEvents(); }, [loadEvents]);

  const labels = useMemo(() => Object.fromEntries((events || []).map((e) => [e.key, e.label])), [events]);
  const go = useCallback((t: string) => setParams({ tab: t }, { replace: true }), [setParams]);
  const pitchEnabled = events?.find((e) => e.key === "customer_pitch")?.enabled ?? true;

  return (
    <AdminLayout>
      <div className="min-h-screen bg-muted/30">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-5xl mx-auto space-y-6">
            <div>
              <h1 className="text-2xl font-medium text-form-header">Emails management</h1>
              <p className="text-sm text-muted-foreground mt-1">Manage email events, scheduled jobs, manual triggers, customer pitching and execution history.</p>
            </div>

            <Tabs value={tab} onValueChange={go}>
              <TabsList className="w-full h-auto justify-start overflow-x-auto flex-nowrap">
                {TABS.map((t) => <TabsTrigger key={t.key} value={t.key} className="shrink-0">{t.label}</TabsTrigger>)}
              </TabsList>

              <TabsContent value="overview" className="mt-4"><EmailOverviewTab labels={labels} goTo={go} /></TabsContent>
              <TabsContent value="events" className="mt-4"><EmailEventsTab events={events} reload={loadEvents} openManual={(k) => { setPresetEvent(k); go("manual"); }} openPitch={() => go("pitch")} /></TabsContent>
              <TabsContent value="jobs" className="mt-4"><EmailJobsTab isSuper={isSuper} onChanged={loadEvents} /></TabsContent>
              <TabsContent value="manual" className="mt-4"><EmailManualTab events={events} presetEvent={presetEvent} isSuper={isSuper} onDone={loadEvents} /></TabsContent>
              <TabsContent value="pitch" className="mt-4"><EmailPitchTab isSuper={isSuper} enabled={pitchEnabled} onSent={loadEvents} /></TabsContent>
              <TabsContent value="logs" className="mt-4"><EmailLogsTab events={events} labels={labels} /></TabsContent>
              <TabsContent value="templates" className="mt-4"><EmailTemplatesTab isSuper={isSuper} labels={labels} /></TabsContent>
              <TabsContent value="settings" className="mt-4"><EmailSettingsTab isSuper={isSuper} onSaved={loadEvents} /></TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminEmails;
