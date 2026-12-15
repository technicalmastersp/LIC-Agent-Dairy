import axios from "axios";
import { useEffect, useRef, useState } from "react";
import { getEmailRun } from "../../../../services/emailManagementService";
import type { EmailRun } from "@/types/pages/admin/AdminEmails.types";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const RUN_TONE = { running: "blue", completed: "green", failed: "red" } as const;

/** "welcome" → "Welcome"; legacy "system:planExpired" → "Plan expired (system)". */
export const prettyEvent = (key: string, labels?: Record<string, string>) => {
  if (labels?.[key]) return labels[key];
  if (key.startsWith("system:")) return `${key.slice(7).replace(/([A-Z])/g, " $1").toLowerCase().replace(/^./, (c) => c.toUpperCase())} (system)`;
  return cap(key.replace(/_/g, " "));
};

export const apiMessage = (err: unknown, fallback = "Something went wrong.") =>
  (axios.isAxiosError(err) && (err.response?.data?.message as string | undefined)) || fallback;
export const apiCode = (err: unknown) => (axios.isAxiosError(err) ? (err.response?.data?.code as string | undefined) : undefined);
export const apiCount = (err: unknown) => (axios.isAxiosError(err) ? (err.response?.data?.count as number | undefined) : undefined);

export const newRequestId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

export const fmtDuration = (ms?: number | null) => (ms == null ? "—" : ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);

/** Polls one run until it finishes (manual executions run in the background on the server). */
export const useRunProgress = (runId: string | null) => {
  const [run, setRun] = useState<EmailRun | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    if (!runId) { setRun(null); return; }
    let stop = false;
    const tick = async () => {
      try {
        const r: EmailRun = await getEmailRun(runId);
        if (stop) return;
        setRun(r);
        if (r.status === "running") timer.current = setTimeout(tick, 1500);
      } catch { /* apiClient already toasts; stop polling */ }
    };
    tick();
    return () => { stop = true; clearTimeout(timer.current); };
  }, [runId]);
  return run;
};
