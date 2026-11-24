import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar, Plus, Globe, Flag, Trash2, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

export const Route = createFileRoute("/hr/holidays")({ component: HRHolidays });

type Holiday = { id: string; name: string; date: string; type: string; applicable: string };

const typeColor: Record<string, string> = {
  National: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  Festival: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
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
        <Button><Plus className="h-4 w-4 mr-2" />Add Holiday</Button>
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

function HRHolidays() {
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);
  const today = new Date().toISOString().slice(0, 10);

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

  const upcoming = holidays.filter(h => h.date >= today);

  return (
    <PortalShell
      role="hr"
      title="Holiday Calendar"
      subtitle="Company holidays — add, view and manage"
      actions={<AddHolidayDialog onAdded={fetchHolidays} />}
    >
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Total Holidays" value={String(holidays.length)} icon={Calendar} />
        <StatCard label="National Holidays" value={String(holidays.filter(h => h.type === "National").length)} icon={Flag} />
        <StatCard label="Upcoming" value={String(upcoming.length)} delta="From today" tone="up" icon={Globe} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Holiday List</CardTitle></CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Holiday</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Applicable To</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin inline mr-2" />Loading…</TableCell></TableRow>
                ) : holidays.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No holidays added yet.</TableCell></TableRow>
                ) : holidays.map((h) => (
                  <TableRow key={h.id}>
                    <TableCell className="font-medium">{h.name}</TableCell>
                    <TableCell>{h.date}</TableCell>
                    <TableCell><Badge variant="outline">{h.type}</Badge></TableCell>
                    <TableCell><Badge variant="secondary">{h.applicable}</Badge></TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-rose-500 hover:text-rose-700" onClick={() => deleteHoliday(h.id, h.name)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Upcoming Holidays</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {upcoming.length === 0 ? (
              <p className="text-sm text-muted-foreground">No upcoming holidays.</p>
            ) : upcoming.slice(0, 6).map((h) => (
              <div key={h.id} className="flex items-start gap-3 rounded-lg border p-3">
                <div className={`h-10 w-10 rounded-lg grid place-items-center shrink-0 text-xs font-bold leading-tight text-center ${typeColor[h.type] ?? "bg-muted"}`}>
                  <span>{new Date(h.date).toLocaleDateString("en", { month: "short" }).toUpperCase()}</span>
                  <span>{new Date(h.date).getDate()}</span>
                </div>
                <div className="min-w-0">
                  <div className="font-medium text-sm truncate">{h.name}</div>
                  <div className="text-xs text-muted-foreground">{h.applicable} · {h.type}</div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}
