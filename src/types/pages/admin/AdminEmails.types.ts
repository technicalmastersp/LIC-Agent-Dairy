export type EmailStatus = "pending" | "sent" | "delivered" | "failed" | "bounced" | "skipped";
export type EmailAudience = "user" | "admin" | "lead" | "any";
export type ExecutionScope = "one" | "selected" | "all";

export interface EmailRunCounts { eligible: number; processed: number; sent: number; failed: number; skipped: number }
export interface EmailRun {
  _id: string; jobKey?: string | null; eventKey: string; trigger: "automatic" | "manual"; scope: string;
  status: "running" | "completed" | "failed"; dryRun: boolean; override: boolean;
  triggeredByName?: string | null; startedAt: string; finishedAt?: string | null; durationMs?: number | null;
  counts: EmailRunCounts; failures?: { email: string; message: string }[]; fatalError?: string | null;
}

export interface EmailOverview {
  totalEvents: number; enabledEvents: number; activeJobs: number; totalJobs: number; sentToday: number;
  failedLast7Days: number; pending: number; followUpsDue: number; globalEnabled: boolean;
  automationDisabledByEnv: boolean; recentRuns: EmailRun[];
}

export interface EmailEventRow {
  key: string; label: string; description: string; audience: EmailAudience; condition: string;
  supportsAutomatic: boolean; supportsManual: boolean; templateKey: string | null; builtInTemplate: boolean;
  enabled: boolean; lastRunAt: string | null; sent30d: number; failed30d: number; jobKey: string | null; jobStatus: "active" | "paused" | null;
}

export interface EmailJobRow {
  key: string; label: string; eventKey: string | null; eventLabel: string; system: boolean; frequency: string;
  cron: string; defaultCron: string; status: "active" | "paused"; lastRunAt: string | null; nextRunAt: string | null;
  lastDurationMs: number | null; lastResult: Partial<EmailRunCounts> | null; lastError: string | null;
  totals: { processed: number; sent: number; failed: number }; running: boolean;
}

export interface EmailLogRow {
  _id: string; recipientEmail: string; recipientName?: string; recipientType: string; eventKey: string; subject?: string;
  trigger: "automatic" | "manual"; status: EmailStatus; error?: string | null; attempts: number; nextRetryAt?: string | null;
  triggeredByName?: string | null; createdAt: string; sentAt?: string | null;
}

export interface EmailTemplateRow {
  key: string; name: string; eventKey: string | null; subject: string; body: string; variables: string[];
  isSystem: boolean; readOnly?: boolean; defaultSubject?: string; defaultBody?: string; updatedAt?: string;
}

export interface PlanPreview {
  eligibleCount: number; alreadySentCount: number; suppressedCount: number; ineligibleCount: number;
  sample: { id: string; name: string; email: string }[]; maxBulkRecipients: number; eventEnabled: boolean; needsConfirmation: boolean;
}

export interface RecipientHit { id: string; name: string; email: string; easyId?: string }

export type LeadStatus = "new" | "pitched" | "replied" | "converted" | "unsubscribed" | "bounced";
export interface PitchLead {
  _id: string; name: string; email: string; type: "existing_customer" | "unknown_lead"; status: LeadStatus;
  pitchCount: number; lastPitchedAt?: string | null; followUpAt?: string | null; unsubscribed: boolean; notes?: string;
  lastPitchedByName?: string | null; createdAt: string;
}

export interface EmailSettingsData {
  settings: Record<string, number | boolean>;
  limits: Record<string, { default: number; min: number; max: number }>;
  timezone: string; automationDisabledByEnv: boolean;
}

export interface Pagination { total: number; page: number; pages: number }
