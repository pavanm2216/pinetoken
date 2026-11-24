import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Gift, Plus, Trash2, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/holidays")({ component: AdminHolidays });

type Holiday = { id: string; name: string; date: string; type: string; applicable: string };

const typeColor: Record<string, string> = {
  National: "bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400",
  Festival: "bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400",
};

function AddHolidayDialog({ onAdded }: { onAdded: () => void }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: "", date: "", type: "National", applicable: "All" });
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.name || !form.date) return toast.error("Name and date are required");
    setLoading(true);
    const { error } = await supabase.from("holidays").insert({
      name: form.name, date: form.date, type: form.type, applicable: form.applicable,
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Holiday added");
    setOpen(false);
    setForm({ name: "", date: "", type: "National", applicable: "All" });
    onAdded();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm"><Plus className="h-4 w-4 mr-1.5" />Add Holiday</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Add Holiday</DialogTitle></DialogHeader>
        <div className="grid gap-3 py-2">
          <div className="grid gap-2"><Label>Holiday Name</Label><Input placeholder="e.g. Diwali" value={form.name} onChange={e => set("name", e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2"><Label>Date</Label><Input type="date" value={form.date} onChange={e => set("date", e.target.value)} /></div>
            <div className="grid gap-2">
              <Label>Type</Label>
              <Select value={form.type} onValueChange={v => set("type", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="National">National</SelectItem>
                  <SelectItem value="Festival">Festival</SelectItem>
                  <SelectItem value="Optional">Optional</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-2">
            <Label>Applicable To</Label>
            <Select value={form.applicable} onValueChange={v => set("applicable", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All</SelectItem>
                <SelectItem value="India">India</SelectItem>
                <SelectItem value="US">US</SelectItem>
                <SelectItem value="EU">EU</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Add Holiday
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AdminHolidays() {
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchHolidays = () => {
    supabase.from("holidays").select("id,name,date,type,applicable").order("date")
      .then(({ data, error }) => {
        if (error) toast.error(error.message);
        else setHolidays((data as Holiday[]) ?? []);
        setLoading(false);
      });
  };

  useEffect(() => { fetchHolidays(); }, []);

  const deleteHoliday = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}"?`)) return;
    const { error } = await supabase.from("holidays").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Holiday deleted");
    setHolidays(prev => prev.filter(h => h.id !== id));
  };

  return (
    <PortalShell
      role="admin"
      title="Holiday Calendar"
      subtitle="Manage national holidays, festivals, and optional holidays"
      actions={<AddHolidayDialog onAdded={fetchHolidays} />}
    >
      <div className="grid gap-3 grid-cols-2 md:grid-cols-3">
        <StatCard label="Total Holidays" value={String(holidays.length)} icon={Gift} color="bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400" />
        <StatCard label="National" value={String(holidays.filter(h => h.type === "National").length)} icon={Gift} color="bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400" />
        <StatCard label="Festivals" value={String(holidays.filter(h => h.type === "Festival").length)} icon={Gift} color="bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400" />
      </div>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/30">
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Holiday</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Date</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Type</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Applicable</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="text-center py-8 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin inline mr-2" />Loading…</td></tr>
              ) : holidays.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-8 text-muted-foreground">No holidays added yet.</td></tr>
              ) : holidays.map((h) => (
                <tr key={h.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3 font-medium">{h.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{h.date}</td>
                  <td className="px-4 py-3">
                    <Badge className={`text-xs ${typeColor[h.type] ?? ""}`} variant="outline">{h.type}</Badge>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{h.applicable}</td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-rose-500 hover:text-rose-700" onClick={() => deleteHoliday(h.id, h.name)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </PortalShell>
  );
}
