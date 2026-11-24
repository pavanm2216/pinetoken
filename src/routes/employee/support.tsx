import { createFileRoute } from "@tanstack/react-router";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TicketCheck, Plus, Clock, CheckCircle2, ChevronDown, ChevronUp, MessageCircle, Send } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export const Route = createFileRoute("/employee/support")({ component: EmployeeSupport });

type Reply = {
  id: string;
  sender: "employee" | "hr";
  text: string;
  created_at: string;
};

type Ticket = {
  id: string;
  ticket_no: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  description: string;
  created_at: string;
  updated_at: string;
};

const PRIORITY_VARIANT: Record<string, any> = { Critical: "destructive", High: "destructive", Medium: "secondary", Low: "outline" };
const STATUS_VARIANT: Record<string, any> = { Open: "outline", "In Progress": "secondary", Resolved: "default", Closed: "outline" };

function RaiseTicketDialog({ userId, onCreated }: { userId: string; onCreated: (t: Ticket) => void }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ subject: "", category: "Attendance & Leave", priority: "Medium", description: "" });
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.subject.trim() || !form.description.trim()) return toast.error("Subject and description are required");
    setLoading(true);
    const { count } = await supabase.from("support_tickets").select("*", { count: "exact", head: true }).eq("auth_user_id", userId);
    const ticketNo = `TKT-${String((count ?? 0) + 1).padStart(3, "0")}`;
    const { data, error } = await supabase.from("support_tickets").insert({
      auth_user_id: userId, ticket_no: ticketNo,
      subject: form.subject, category: form.category,
      priority: form.priority, description: form.description, status: "Open",
    }).select().single();
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Ticket raised successfully");
    onCreated(data as Ticket);
    setOpen(false);
    setForm({ subject: "", category: "Attendance & Leave", priority: "Medium", description: "" });
  };

  return (
    <>
      <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4 mr-2" /> Raise Ticket</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Raise Support Ticket</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Subject</Label>
              <Input placeholder="Brief description of the issue" value={form.subject} onChange={e => set("subject", e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={form.category} onValueChange={v => set("category", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[
                      "Attendance & Leave",
                      "Payroll & Salary",
                      "Documents & Letters",
                      "IT & System Access",
                      "Onboarding",
                      "Policy & Compliance",
                      "Grievance",
                      "Other",
                    ].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select value={form.priority} onValueChange={v => set("priority", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["Low", "Medium", "High", "Critical"].map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea rows={4} placeholder="Describe your issue in detail…" value={form.description} onChange={e => set("description", e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={loading}>{loading ? "Submitting…" : "Submit Ticket"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function TicketThread({ ticket }: { ticket: Ticket }) {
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

    const channel = supabase.channel(`replies-${ticket.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "support_replies", filter: `ticket_id=eq.${ticket.id}` },
        payload => setReplies(prev => [...prev, payload.new as Reply]))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [expanded, ticket.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [replies]);

  const sendReply = async () => {
    if (!text.trim() || !user) return;
    setSending(true);
    const { error } = await supabase.from("support_replies").insert({ ticket_id: ticket.id, auth_user_id: user.id, sender: "employee", text: text.trim() });
    setSending(false);
    if (error) return toast.error(error.message);
    setText("");
  };

  return (
    <Card className="hover:shadow-sm transition-shadow">
      <CardContent className="pt-4 pb-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="font-mono text-xs text-muted-foreground">{ticket.ticket_no}</span>
              <Badge variant="outline" className="text-[10px]">{ticket.category}</Badge>
              <Badge variant={PRIORITY_VARIANT[ticket.priority]} className="text-[10px]">{ticket.priority}</Badge>
            </div>
            <div className="font-semibold text-sm">{ticket.subject}</div>
            <div className="text-xs text-muted-foreground mt-1">
              Raised: {new Date(ticket.created_at).toLocaleDateString("en-IN")} · Updated: {new Date(ticket.updated_at).toLocaleDateString("en-IN")}
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge variant={STATUS_VARIANT[ticket.status]}>{ticket.status}</Badge>
            <Button variant="ghost" size="sm" className="gap-1" onClick={() => setExpanded(v => !v)}>
              {expanded ? <><ChevronUp className="h-3 w-3" /> Hide</> : <><ChevronDown className="h-3 w-3" /> View</>}
            </Button>
          </div>
        </div>

        {/* Thread */}
        {expanded && (
          <div className="mt-4 border-t pt-4 space-y-4">
            {/* Original description */}
            <div className="rounded-lg bg-muted/50 p-3 text-sm">
              <div className="text-xs font-semibold text-muted-foreground mb-1">Your issue</div>
              <p>{ticket.description}</p>
            </div>

            {/* Replies */}
            {replies.length > 0 && (
              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {replies.map(r => (
                  <div key={r.id} className={`flex gap-2 ${r.sender === "employee" ? "flex-row-reverse" : ""}`}>
                    <div className={`h-7 w-7 rounded-full shrink-0 grid place-items-center text-xs font-bold ${r.sender === "hr" ? "bg-fuchsia-100 text-fuchsia-600" : "bg-sky-100 text-sky-600"}`}>
                      {r.sender === "hr" ? "HR" : "Me"}
                    </div>
                    <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${r.sender === "employee" ? "bg-primary text-primary-foreground rounded-tr-sm" : "bg-muted rounded-tl-sm"}`}>
                      {r.text}
                      <div className={`text-[10px] mt-1 ${r.sender === "employee" ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                        {new Date(r.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>
            )}

            {/* Reply input — only if not resolved/closed */}
            {ticket.status !== "Resolved" && ticket.status !== "Closed" && (
              <div className="flex gap-2 pt-1">
                <Input
                  placeholder="Add a reply…"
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
                <CheckCircle2 className="h-4 w-4" /> This ticket has been {ticket.status.toLowerCase()}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function EmployeeSupport() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    supabase.from("support_tickets").select("*").eq("auth_user_id", user.id).order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) toast.error(error.message);
        else setTickets((data as Ticket[]) ?? []);
        setLoading(false);
      });
  }, [user]);

  const open = tickets.filter(t => t.status === "Open").length;
  const inProgress = tickets.filter(t => t.status === "In Progress").length;
  const resolved = tickets.filter(t => t.status === "Resolved" || t.status === "Closed").length;

  return (
    <PortalShell
      role="employee"
      title="Support"
      subtitle="Raise a ticket and HR will respond to resolve your issue"
      actions={user && <RaiseTicketDialog userId={user.id} onCreated={t => setTickets(prev => [t, ...prev])} />}
    >
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Open" value={String(open)} delta={open > 0 ? "Awaiting HR response" : "No open tickets"} icon={TicketCheck} tone={open > 0 ? "down" : "up"} />
        <StatCard label="In Progress" value={String(inProgress)} delta="Being worked on by HR" icon={Clock} />
        <StatCard label="Resolved" value={String(resolved)} delta="Total closed tickets" icon={CheckCircle2} tone="up" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><MessageCircle className="h-4 w-4" /> My Tickets</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading ? (
            <div className="py-10 text-center text-sm text-muted-foreground">Loading tickets…</div>
          ) : tickets.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No tickets yet. Click <span className="font-medium">Raise Ticket</span> to get help from HR.
            </div>
          ) : (
            tickets.map(t => <TicketThread key={t.id} ticket={t} />)
          )}
        </CardContent>
      </Card>
    </PortalShell>
  );
}
