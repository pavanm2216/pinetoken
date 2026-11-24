import { createFileRoute } from "@tanstack/react-router";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TicketCheck, Clock, CheckCircle2, ChevronDown, ChevronUp, Send, MessageCircle } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export const Route = createFileRoute("/hr/support")({ component: HRSupport });

type Reply = { id: string; sender: "employee" | "hr"; text: string; created_at: string };
type Ticket = {
  id: string; ticket_no: string; subject: string; category: string;
  priority: string; status: string; description: string;
  created_at: string; updated_at: string; auth_user_id: string;
  employee_name?: string;
};

const PRIORITY_VARIANT: Record<string, any> = { Critical: "destructive", High: "destructive", Medium: "secondary", Low: "outline" };
const STATUS_VARIANT: Record<string, any> = { Open: "outline", "In Progress": "secondary", Resolved: "default", Closed: "outline" };
const STATUSES = ["Open", "In Progress", "Resolved", "Closed"];

function TicketRow({ ticket, onStatusChange }: { ticket: Ticket; onStatusChange: (id: string, status: string) => void }) {
  const { user } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!expanded) return;
    supabase.from("support_replies").select("*").eq("ticket_id", ticket.id).order("created_at", { ascending: true })
      .then(({ data }) => setReplies((data as Reply[]) ?? []));

    const channel = supabase.channel(`hr-replies-${ticket.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "support_replies", filter: `ticket_id=eq.${ticket.id}` },
        payload => setReplies(prev => [...prev, payload.new as Reply]))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [expanded, ticket.id]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [replies]);

  const sendReply = async () => {
    if (!text.trim() || !user) return;
    setSending(true);
    const { error } = await supabase.from("support_replies").insert({
      ticket_id: ticket.id, auth_user_id: user.id, sender: "hr", text: text.trim(),
    });
    // auto move to In Progress when HR first replies
    if (!error && ticket.status === "Open") {
      await supabase.from("support_tickets").update({ status: "In Progress" }).eq("id", ticket.id);
      onStatusChange(ticket.id, "In Progress");
    }
    setSending(false);
    if (error) return toast.error(error.message);
    setText("");
  };

  const changeStatus = async (status: string) => {
    const { error } = await supabase.from("support_tickets").update({ status }).eq("id", ticket.id);
    if (error) return toast.error(error.message);
    onStatusChange(ticket.id, status);
    toast.success(`Ticket marked as ${status}`);
  };

  return (
    <Card className="hover:shadow-sm transition-shadow">
      <CardContent className="pt-4 pb-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="font-mono text-xs text-muted-foreground">{ticket.ticket_no}</span>
              <Badge variant="outline" className="text-[10px]">{ticket.category}</Badge>
              <Badge variant={PRIORITY_VARIANT[ticket.priority]} className="text-[10px]">{ticket.priority}</Badge>
              {ticket.employee_name && (
                <span className="text-xs text-muted-foreground">· {ticket.employee_name}</span>
              )}
            </div>
            <div className="font-semibold text-sm">{ticket.subject}</div>
            <div className="text-xs text-muted-foreground mt-1">
              Raised: {new Date(ticket.created_at).toLocaleDateString("en-IN")}
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Select value={ticket.status} onValueChange={changeStatus}>
              <SelectTrigger className="h-7 w-32 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map(s => <SelectItem key={s} value={s} className="text-xs">{s}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button variant="ghost" size="sm" className="gap-1" onClick={() => setExpanded(v => !v)}>
              {expanded ? <><ChevronUp className="h-3 w-3" /> Hide</> : <><ChevronDown className="h-3 w-3" /> View</>}
            </Button>
          </div>
        </div>

        {expanded && (
          <div className="mt-4 border-t pt-4 space-y-4">
            <div className="rounded-lg bg-muted/50 p-3 text-sm">
              <div className="text-xs font-semibold text-muted-foreground mb-1">Employee's issue</div>
              <p>{ticket.description}</p>
            </div>

            {replies.length > 0 && (
              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {replies.map(r => (
                  <div key={r.id} className={`flex gap-2 ${r.sender === "hr" ? "flex-row-reverse" : ""}`}>
                    <div className={`h-7 w-7 rounded-full shrink-0 grid place-items-center text-xs font-bold ${r.sender === "hr" ? "bg-fuchsia-100 text-fuchsia-600" : "bg-sky-100 text-sky-600"}`}>
                      {r.sender === "hr" ? "HR" : "Emp"}
                    </div>
                    <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${r.sender === "hr" ? "bg-primary text-primary-foreground rounded-tr-sm" : "bg-muted rounded-tl-sm"}`}>
                      {r.text}
                      <div className={`text-[10px] mt-1 ${r.sender === "hr" ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                        {new Date(r.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>
            )}

            {ticket.status !== "Resolved" && ticket.status !== "Closed" && (
              <div className="flex gap-2 pt-1">
                <Input
                  placeholder="Reply to employee…"
                  value={text}
                  onChange={e => setText(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && !e.shiftKey && sendReply()}
                  className="flex-1"
                />
                <Button size="icon" onClick={sendReply} disabled={sending}><Send className="h-4 w-4" /></Button>
              </div>
            )}

            {(ticket.status === "Resolved" || ticket.status === "Closed") && (
              <div className="flex items-center gap-2 text-xs text-emerald-600 font-medium pt-1">
                <CheckCircle2 className="h-4 w-4" /> Ticket {ticket.status.toLowerCase()}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function HRSupport() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All");

  useEffect(() => {
    supabase.from("support_tickets").select("*").order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) toast.error(error.message);
        else setTickets((data as Ticket[]) ?? []);
        setLoading(false);
      });
  }, []);

  const updateStatus = (id: string, status: string) =>
    setTickets(prev => prev.map(t => t.id === id ? { ...t, status } : t));

  const filtered = filter === "All" ? tickets : tickets.filter(t => t.status === filter);
  const open = tickets.filter(t => t.status === "Open").length;
  const inProgress = tickets.filter(t => t.status === "In Progress").length;
  const resolved = tickets.filter(t => t.status === "Resolved" || t.status === "Closed").length;

  return (
    <PortalShell role="hr" title="Support Tickets" subtitle="View and resolve employee support requests">
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Open" value={String(open)} delta={open > 0 ? "Needs attention" : "All clear"} icon={TicketCheck} tone={open > 0 ? "down" : "up"} />
        <StatCard label="In Progress" value={String(inProgress)} delta="Being resolved" icon={Clock} />
        <StatCard label="Resolved" value={String(resolved)} delta="Total closed" icon={CheckCircle2} tone="up" />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="flex items-center gap-2 text-base"><MessageCircle className="h-4 w-4" /> All Tickets</CardTitle>
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="h-8 w-36 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {["All", ...STATUSES].map(s => <SelectItem key={s} value={s} className="text-xs">{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading ? (
            <div className="py-10 text-center text-sm text-muted-foreground">Loading tickets…</div>
          ) : filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">No tickets found.</div>
          ) : (
            filtered.map(t => <TicketRow key={t.id} ticket={t} onStatusChange={updateStatus} />)
          )}
        </CardContent>
      </Card>
    </PortalShell>
  );
}
