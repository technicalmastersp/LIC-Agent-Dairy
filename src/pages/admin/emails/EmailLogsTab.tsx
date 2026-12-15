import { useCallback, useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { SensitiveValue } from "@/components/SensitiveValue";
import { RefreshCw, Search } from "lucide-react";
import { formatISTDateTime as fmt } from "@/utils/dateFormat";
import { getEmailLogs } from "../../../../services/emailManagementService";
import type { EmailLogRow, EmailEventRow, Pagination } from "@/types/pages/admin/AdminEmails.types";
import { Spinner, EmptyState, EmailStatusBadge, StatusBadge } from "./emailUi";
import { prettyEvent } from "./emailHelpers";

const STATUSES = ["sent", "delivered", "failed", "pending", "bounced", "skipped"];

const EmailLogsTab = ({ events, labels }: { events: EmailEventRow[] | null; labels: Record<string, string> }) => {
  const [logs, setLogs] = useState<EmailLogRow[] | null>(null);
  const [pg, setPg] = useState<Pagination>({ total: 0, page: 1, pages: 1 });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("all"); const [eventKey, setEventKey] = useState("all"); const [trigger, setTrigger] = useState("all"); const [rtype, setRtype] = useState("all");
  const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const [q, setQ] = useState(""); const dq = useDebouncedValue(q, 350);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await getEmailLogs({ page, limit: 20, status: status === "all" ? "" : status, eventKey: eventKey === "all" ? "" : eventKey, trigger: trigger === "all" ? "" : trigger, recipientType: rtype === "all" ? "" : rtype, from, to, recipient: dq });
      setLogs(d.logs); setPg(d.pagination);
    } catch { setLogs([]); } finally { setLoading(false); }
  }, [page, status, eventKey, trigger, rtype, from, to, dq]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [status, eventKey, trigger, rtype, from, to, dq]);

  return (
    <div className="space-y-3">
      <Card><CardContent className="p-3 grid grid-cols-2 lg:grid-cols-4 gap-2">
        <div className="relative col-span-2"><Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" placeholder="Search recipient email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search recipient" /></div>
        <Select value={status} onValueChange={setStatus}><SelectTrigger aria-label="Status"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All statuses</SelectItem>{STATUSES.map((s) => <SelectItem key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</SelectItem>)}</SelectContent></Select>
        <Select value={trigger} onValueChange={setTrigger}><SelectTrigger aria-label="Trigger"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Automatic &amp; manual</SelectItem><SelectItem value="automatic">Automatic</SelectItem><SelectItem value="manual">Manual</SelectItem></SelectContent></Select>
        <Select value={eventKey} onValueChange={setEventKey}><SelectTrigger aria-label="Event"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All events</SelectItem>{(events || []).map((e) => <SelectItem key={e.key} value={e.key}>{e.label}</SelectItem>)}</SelectContent></Select>
        <Select value={rtype} onValueChange={setRtype}><SelectTrigger aria-label="Recipient type"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Users &amp; admins</SelectItem><SelectItem value="user">Users</SelectItem><SelectItem value="admin">Admins</SelectItem><SelectItem value="lead">Leads</SelectItem><SelectItem value="customer">Customers</SelectItem><SelectItem value="system">System</SelectItem></SelectContent></Select>
        <Input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
        <Input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
      </CardContent></Card>

      <Card><CardContent className="p-0">
        <div className="flex items-center justify-between px-4 py-2 border-b border-border">
          <p className="text-xs text-muted-foreground">{pg.total} email{pg.total === 1 ? "" : "s"}</p>
          <Button variant="ghost" size="sm" onClick={load} aria-label="Refresh logs"><RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /></Button>
        </div>
        {!logs ? <Spinner /> : logs.length === 0 ? <EmptyState>No emails match these filters.</EmptyState> : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader><TableRow><TableHead>Recipient</TableHead><TableHead>Event</TableHead><TableHead>Execution</TableHead><TableHead>Date</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>
                {logs.map((l) => (
                  <TableRow key={l._id}>
                    <TableCell className="min-w-[180px]"><p className="text-sm truncate max-w-[220px]"><SensitiveValue field="email" value={l.recipientEmail} /></p><p className="text-[11px] text-muted-foreground">{l.recipientType}</p></TableCell>
                    <TableCell className="text-sm min-w-[150px]">{prettyEvent(l.eventKey, labels)}{l.subject && <p className="text-[11px] text-muted-foreground truncate max-w-[220px]">{l.subject}</p>}</TableCell>
                    <TableCell><StatusBadge tone={l.trigger === "manual" ? "amber" : "blue"}>{l.trigger === "manual" ? "Manual" : "Automatic"}</StatusBadge>{l.triggeredByName && <p className="text-[11px] text-muted-foreground mt-0.5">{l.triggeredByName}</p>}</TableCell>
                    <TableCell className="text-xs whitespace-nowrap">{fmt(l.createdAt)}</TableCell>
                    <TableCell className="min-w-[110px]"><EmailStatusBadge status={l.status} />
                      {l.error && <p className="text-[11px] text-red-600 dark:text-red-400 mt-0.5 max-w-[220px] break-words">{l.error}</p>}
                      {l.status === "failed" && l.nextRetryAt && <p className="text-[11px] text-muted-foreground">Retry {fmt(l.nextRetryAt)} (attempt {l.attempts})</p>}</TableCell>
                  </TableRow>))}
              </TableBody>
            </Table>
          </div>)}
        {pg.pages > 1 && (
          <div className="flex items-center justify-between p-3 border-t border-border">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
            <span className="text-xs text-muted-foreground">Page {pg.page} of {pg.pages}</span>
            <Button size="sm" variant="outline" disabled={page >= pg.pages} onClick={() => setPage(page + 1)}>Next</Button>
          </div>)}
      </CardContent></Card>
    </div>
  );
};
export default EmailLogsTab;
