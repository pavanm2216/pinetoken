import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Megaphone, Pin, Plus, Trash2 } from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/announcements")({ component: AdminAnnouncements });

type Announcement = {
  id: string;
  title: string;
  body: string;
  tag: string;
  pinned: boolean;
  published_at: string;
  target_role: string | null;
  created_by: string | null;
};

const TAGS = ["Company", "HR", "Policy", "Payroll", "Compliance", "Benefits", "Holiday", "Onboarding", "Performance"];
const ROLES = ["all", "employee", "manager", "hr"];

const tagColor: Record<string, string> = {
  Performance: "bg-violet-100 text-violet-700 dark:bg-violet-900/20 dark:text-violet-400",
  Policy:      "bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400",
  Onboarding:  "bg-teal-100 text-teal-700 dark:bg-teal-900/20 dark:text-teal-400",
  Payroll:     "bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400",
  Compliance:  "bg-rose-100 text-rose-700 dark:bg-rose-900/20 dark:text-rose-400",
  Company:     "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/20 dark:text-indigo-400",
  Benefits:    "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400",
  Holiday:     "bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400",
  HR:          "bg-violet-100 text-violet-700 dark:bg-violet-900/20 dark:text-violet-400",
};

const emptyForm = { title: "", body: "", tag: "Company", target_role: "all", pinned: false };

function AdminAnnouncements() {
  const { user } = useAuth();
  const [list, setList] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetch = async () => {
    const { data, error } = await supabaseAdmin
      .from("announcements")
      .select("id, title, body, tag, pinned, published_at, target_role, created_by")
      .order("pinned", { ascending: false })
      .order("created_at", { ascending: false });
    if (error) toast.error(`Unable to load announcements: ${error.message}`);
    setList((data as Announcement[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { fetch(); }, []);

  const publish = async () => {
    if (!form.title.trim() || !form.body.trim()) { toast.error("Title and body are required"); return; }
    setSaving(true);
    const { error } = await supabaseAdmin.from("announcements").insert({
      title: form.title.trim(),
      body: form.body.trim(),
      tag: form.tag,
      pinned: form.pinned,
      target_role: form.target_role === "all" ? null : form.target_role,
      published_at: new Date().toISOString(),
      created_by: user?.name ?? null,
    });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Announcement published");
    setModal(false);
    setForm(emptyForm);
    fetch();
  };

  const togglePin = async (a: Announcement) => {
    const { error } = await supabaseAdmin.from("announcements").update({ pinned: !a.pinned }).eq("id", a.id);
    if (error) { toast.error(error.message); return; }
    toast.success(a.pinned ? "Unpinned" : "Pinned");
    fetch();
  };

  const remove = async (id: string) => {
    const { error } = await supabaseAdmin.from("announcements").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Deleted");
    fetch();
  };

  const pinned = list.filter((a) => a.pinned);

  return (
    <PortalShell
      role="admin"
      title="Announcements"
      subtitle="Company-wide communications, news, and alerts"
      actions={<Button size="sm" onClick={() => setModal(true)}><Plus className="h-4 w-4 mr-1.5" />New Announcement</Button>}
    >
      <div className="grid gap-3 grid-cols-2 md:grid-cols-3">
        <StatCard label="Total" value={String(list.length)} icon={Megaphone} color="bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400" />
        <StatCard label="Pinned" value={String(pinned.length)} icon={Pin} color="bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400" />
        <StatCard label="This month" value={String(list.filter(a => a.published_at?.slice(0, 7) === new Date().toISOString().slice(0, 7)).length)} icon={Megaphone} color="bg-sky-100 text-sky-600 dark:bg-sky-900/30 dark:text-sky-400" />
      </div>

      {loading ? (
        <p className="text-center py-16 text-sm text-muted-foreground animate-pulse">Loading…</p>
      ) : (
        <div className="space-y-3">
          {list.map((a) => (
            <Card key={a.id} className={`hover:shadow-md transition-shadow ${a.pinned ? "border-violet-200 dark:border-violet-800" : ""}`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      {a.pinned && <Pin className="h-3.5 w-3.5 text-violet-500 shrink-0" />}
                      <span className="font-semibold text-sm">{a.title}</span>
                      <Badge className={`text-xs ${tagColor[a.tag] || "bg-muted text-muted-foreground"}`} variant="outline">{a.tag}</Badge>
                      {a.target_role && <Badge variant="outline" className="text-[10px] capitalize">{a.target_role}</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{a.body}</p>
                    <div className="text-xs text-muted-foreground mt-2">
                      {a.published_at?.slice(0, 10)}{a.created_by ? ` · by ${a.created_by}` : ""}
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => togglePin(a)}>
                      {a.pinned ? "Unpin" : "Pin"}
                    </Button>
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-rose-600" onClick={() => remove(a.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {list.length === 0 && (
            <p className="text-center py-16 text-sm text-muted-foreground">No announcements yet. Create one!</p>
          )}
        </div>
      )}

      {/* Create Modal */}
      <Dialog open={modal} onOpenChange={setModal}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>New Announcement</DialogTitle></DialogHeader>
          <div className="space-y-3 py-1">
            <div className="space-y-1.5">
              <Label>Title</Label>
              <Input placeholder="Announcement title…" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Body</Label>
              <Textarea rows={3} placeholder="Write the announcement…" value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Tag</Label>
                <Select value={form.tag} onValueChange={v => setForm(f => ({ ...f, tag: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{TAGS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Visible to</Label>
                <Select value={form.target_role} onValueChange={v => setForm(f => ({ ...f, target_role: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{ROLES.map(r => <SelectItem key={r} value={r} className="capitalize">{r === "all" ? "Everyone" : r}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={form.pinned} onChange={e => setForm(f => ({ ...f, pinned: e.target.checked }))} className="rounded" />
              Pin this announcement
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModal(false)}>Cancel</Button>
            <Button disabled={saving || !form.title.trim() || !form.body.trim()} onClick={publish}>
              {saving ? "Publishing…" : "Publish"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PortalShell>
  );
}
