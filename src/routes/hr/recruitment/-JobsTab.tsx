import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, MapPin, Pencil, Trash2 } from "lucide-react";
import { type Job } from "./-data";
import { useRecruitment } from "./-RecruitmentContext";
import { supabase } from "@/lib/supabase";

const DEPTS   = ["Engineering", "Design", "Sales", "Marketing", "Data", "Platform", "Finance", "People Ops"];
const TYPES   = ["Full-time", "Part-time", "Contract", "Internship"];
const STATUSES = ["Active", "Paused", "Closed"];

type FormState = {
  title: string; dept: string; type: string; loc: string;
  salary: string; positions: string; status: string;
  posted: string; last_date: string; desc: string; manager: string;
  experience: string;
};

const EMPTY: FormState = {
  title: "", dept: "", type: "", loc: "",
  salary: "", positions: "1", status: "Active",
  posted: new Date().toISOString().slice(0, 10), last_date: "", desc: "", manager: "",
  experience: "",
};

function jobToForm(j: Job): FormState {
  return {
    title:     j.role ?? "",
    dept:      j.dept ?? "",
    type:      j.type ?? "",
    loc:       j.loc ?? "",
    salary:    j.salary ?? "",
    positions: String((j as any).positions ?? 1),
    status:    j.status ?? "Active",
    posted:    j.posted ?? "",
    last_date: (j as any).last_date ?? "",
    desc:      (j as any).desc ?? (j as any).description ?? "",
    manager:   j.manager ?? "",
    experience: (j as any).experience ?? "",
  };
}

// ── Shared form ───────────────────────────────────────────────────────────────
function useHRManagers() {
  const [managers, setManagers] = useState<string[]>([]);
  useEffect(() => {
    supabase
      .from("profiles")
      .select("name")
      .in("role", ["hr", "admin", "manager"])
      .order("name")
      .then(({ data }) => {
        if (data) setManagers(data.map((p: { name: string }) => p.name).filter(Boolean));
      });
  }, []);
  return managers;
}

function JobForm({ f, set, meta }: {
  f: FormState;
  set: (k: keyof FormState, v: string) => void;
  meta?: { id?: string; apps?: number };
}) {
  const hrManagers = useHRManagers();
  return (
    <div className="space-y-3 py-2">
      {meta?.id && (
        <div className="flex gap-3">
          <div className="flex-1 bg-muted/40 rounded-lg px-3 py-2">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Job ID</p>
            <p className="text-xs font-mono font-semibold mt-0.5">{meta.id}</p>
          </div>
          <div className="flex-1 bg-muted/40 rounded-lg px-3 py-2">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Total Applicants</p>
            <p className="text-xs font-semibold mt-0.5">{meta.apps ?? 0} applied</p>
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <Label>Job Title</Label>
        <Input placeholder="e.g. Senior Frontend Engineer" value={f.title} onChange={e => set("title", e.target.value)} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>Department</Label>
          <Input placeholder="e.g. Engineering" value={f.dept} onChange={e => set("dept", e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Employment Type</Label>
          <Select value={f.type} onValueChange={v => set("type", v)}>
            <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
            <SelectContent>{TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>Location</Label>
          <Input placeholder="e.g. Hyderabad / Remote" value={f.loc} onChange={e => set("loc", e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Salary Range</Label>
          <Input placeholder="e.g. ₹20,000" value={f.salary} onChange={e => set("salary", e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>No. of Positions</Label>
          <Input type="number" min="1" placeholder="1" value={f.positions} onChange={e => set("positions", e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Status</Label>
          <Select value={f.status} onValueChange={v => set("status", v)}>
            <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
            <SelectContent>{STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>Posted Date</Label>
          <Input type="date" value={f.posted} onChange={e => set("posted", e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Last Date to Apply</Label>
          <Input type="date" value={f.last_date} onChange={e => set("last_date", e.target.value)} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Job Description</Label>
        <textarea
          className="w-full min-h-[100px] rounded-md border border-gray-200 bg-white text-gray-900 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
          placeholder="Describe the role, responsibilities, and requirements..."
          value={f.desc} onChange={e => set("desc", e.target.value)}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>Hiring Manager</Label>
          <Select value={f.manager} onValueChange={v => set("manager", v)}>
            <SelectTrigger><SelectValue placeholder="Select manager" /></SelectTrigger>
            <SelectContent>{hrManagers.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Experience Required</Label>
          <Input placeholder="e.g. 2+ years, Fresher" value={f.experience} onChange={e => set("experience", e.target.value)} />
        </div>
      </div>
    </div>
  );
}

// ── Post new job ──────────────────────────────────────────────────────────────
function PostJobDialog({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (job: Job) => void }) {
  const [f, setF] = useState<FormState>(EMPTY);
  const set = (k: keyof FormState, v: string) => setF(p => ({ ...p, [k]: v }));

  const handlePost = () => {
    if (!f.title) return;
    onAdd({
      id: `J-${Date.now()}`, role: f.title, dept: f.dept, type: f.type,
      loc: f.loc, salary: f.salary, desc: f.desc, manager: f.manager,
      apps: 0, status: f.status, posted: f.posted,
      positions: Number(f.positions), experience: f.experience,
    } as Job);
    setF(EMPTY);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Post New Job</DialogTitle></DialogHeader>
        <JobForm f={f} set={set} />
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handlePost} disabled={!f.title}>Post Job</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Edit job ──────────────────────────────────────────────────────────────────
function EditJobDialog({ job, onClose, onSave }: { job: Job | null; onClose: () => void; onSave: (job: Job) => void }) {
  const [f, setF] = useState<FormState>(EMPTY);
  const set = (k: keyof FormState, v: string) => setF(p => ({ ...p, [k]: v }));

  useEffect(() => {
    if (job) setF(jobToForm(job));
  }, [job]);

  const handleSave = () => {
    if (!job || !f.title) return;
    onSave({ ...job, role: f.title, dept: f.dept, type: f.type, loc: f.loc, salary: f.salary, desc: f.desc, manager: f.manager, status: f.status, posted: f.posted, ...({ positions: Number(f.positions), last_date: f.last_date || null, experience: f.experience } as any) });
    onClose();
  };

  const handleClose = () => { setF(EMPTY); onClose(); };

  return (
    <Dialog open={!!job} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Edit Job — {job?.role}</DialogTitle></DialogHeader>
        <JobForm f={f} set={set} meta={{ id: job?.id, apps: job?.apps }} />
        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={!f.title}>Save Changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Main tab ──────────────────────────────────────────────────────────────────
export function JobsTab({ postJobOpen, onPostJobClose }: { postJobOpen?: boolean; onPostJobClose?: () => void }) {
  const { jobs, addJob, updateJob, deleteJob } = useRecruitment();
  const [postOpen, setPostOpen] = useState(false);
  const [editJob, setEditJob] = useState<Job | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const isOpen = postJobOpen ?? postOpen;
  const handleClose = () => { onPostJobClose?.(); setPostOpen(false); };

  const handleDelete = async () => {
    if (!deleteId) return;
    await deleteJob(deleteId);
    setDeleteId(null);
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Open Positions</CardTitle>
          <Button size="sm" onClick={() => setPostOpen(true)}><Plus className="h-4 w-4 mr-2" /> Add Job</Button>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Positions</TableHead>
                <TableHead>Applicants</TableHead>
                <TableHead>Posted</TableHead>
                <TableHead>Status</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.length === 0 && (
                <TableRow><TableCell colSpan={10} className="text-center text-muted-foreground py-8">No jobs posted yet.</TableCell></TableRow>
              )}
              {jobs.map((j) => (
                <TableRow key={j.id} className="hover:bg-muted/50">
                  <TableCell className="font-mono text-xs">{j.id}</TableCell>
                  <TableCell className="font-medium">{j.role}</TableCell>
                  <TableCell><Badge variant="outline">{j.dept}</Badge></TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 text-sm">
                      <MapPin className="h-3 w-3 text-muted-foreground" />{j.loc}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{j.type}</TableCell>
                  <TableCell className="text-sm font-semibold text-center">{(j as any).positions ?? 1}</TableCell>
                  <TableCell><Badge variant="secondary">{j.apps ?? 0} applicants</Badge></TableCell>
                  <TableCell className="text-sm text-muted-foreground">{j.posted}</TableCell>
                  <TableCell>
                    <Select value={j.status ?? "Active"} onValueChange={v => updateJob({ ...j, status: v })}>
                      <SelectTrigger className={`h-7 w-28 text-xs font-semibold border-0 rounded-full px-2.5 ${
                        j.status === "Active" ? "bg-green-100 text-green-700" :
                        j.status === "Closed" ? "bg-red-100 text-red-700" :
                                                "bg-yellow-100 text-yellow-700"
                      }`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => setEditJob(j)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setDeleteId(j.id)}>
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <PostJobDialog open={isOpen} onClose={handleClose} onAdd={addJob} />
      <EditJobDialog job={editJob} onClose={() => setEditJob(null)} onSave={updateJob} />

      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Delete Job</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Are you sure you want to delete this job posting? This action cannot be undone.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
