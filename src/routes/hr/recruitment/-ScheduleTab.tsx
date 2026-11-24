import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Plus, Clock, Calendar } from "lucide-react";
import { useRecruitment } from "./-RecruitmentContext";
import { toast } from "sonner";
import { sendEmail, buildStageEmail } from "@/lib/mailjet";
import { supabase } from "@/lib/supabase";
import {
  dbGetInterviews, dbUpsertInterview, dbUpdateInterviewStatus,
  type DBInterview,
} from "@/lib/supabase-hr";

async function syncInterviewToApplications(candidateId: string, date: string, time: string, type: string) {
  // find candidate_applications rows that match this recruitment candidate
  const { data: cand } = await supabase
    .from("recruitment_candidates")
    .select("personal")
    .eq("id", candidateId)
    .maybeSingle();
  const email = (cand?.personal as Record<string, string> | null)?.email;
  if (!email) return;
  await supabase
    .from("candidate_applications")
    .update({
      status: "Interview Scheduled",
      interview_date: date,
      interview_type: type,
    })
    .eq("role", (await supabase.from("recruitment_candidates").select("role").eq("id", candidateId).maybeSingle()).data?.role ?? "")
    .filter("personal->>email", "eq", email);
}

export type ScheduledInterview = {
  id: string;
  candidateId: string;
  candidate: string;
  role: string;
  date: string;
  time: string;
  interviewer: string;
  type: string;
  status: "Scheduled" | "Completed" | "Cancelled" | "Pending";
};

function dbToLocal(r: DBInterview): ScheduledInterview {
  return {
    id: r.id,
    candidateId: r.candidate_id,
    candidate: r.candidate,
    role: r.role,
    date: r.date,
    time: r.time,
    interviewer: r.interviewer,
    type: r.type,
    status: r.status as ScheduledInterview["status"],
  };
}

// kept for admin page compatibility
export function getInterviews(): ScheduledInterview[] {
  try { return JSON.parse(localStorage.getItem("hr_interviews") || "[]"); } catch { return []; }
}

function ScheduleDialog({ open, onClose, onScheduled }: { open: boolean; onClose: () => void; onScheduled: (i: ScheduledInterview) => void }) {
  const { applications } = useRecruitment();
  const [candidateId, setCandidateId] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [interviewer, setInterviewer] = useState("");
  const [type, setType] = useState("");

  const handleSchedule = async () => {
    if (!candidateId || !date || !interviewer || !type) {
      toast.error("Please fill in all required fields.");
      return;
    }
    const app = applications.find(a => a.id === candidateId);
    if (!app) return;
    const interview: ScheduledInterview = {
      id: `I-${Date.now()}`,
      candidateId,
      candidate: app.name,
      role: app.role,
      date,
      time,
      interviewer,
      type,
      status: "Scheduled",
    };
    await dbUpsertInterview({
      id: interview.id,
      candidate_id: interview.candidateId,
      candidate: interview.candidate,
      role: interview.role,
      date: interview.date,
      time: interview.time,
      interviewer: interview.interviewer,
      type: interview.type,
      status: interview.status,
    }).catch(console.error);
    await syncInterviewToApplications(candidateId, date, time, type).catch(console.error);

    // send interview scheduled email
    const { data: candRow } = await supabase
      .from("recruitment_candidates")
      .select("personal")
      .eq("id", candidateId)
      .maybeSingle();
    const candidateEmail = (candRow?.personal as Record<string, string> | null)?.email;
    if (candidateEmail) {
      const tpl = buildStageEmail(app.name, app.role, "Interview Scheduled", { date, time, interviewer, type });
      if (tpl) sendEmail({ to: { email: candidateEmail, name: app.name }, ...tpl }).catch(console.error);
    }

    onScheduled(interview);
    toast.success(`Interview scheduled for ${app.name}`);
    setCandidateId(""); setDate(""); setTime(""); setInterviewer(""); setType("");
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Schedule Interview</DialogTitle></DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-1.5">
            <Label>Candidate <span className="text-rose-500">*</span></Label>
            <Select value={candidateId} onValueChange={setCandidateId}>
              <SelectTrigger><SelectValue placeholder="Select candidate" /></SelectTrigger>
              <SelectContent>
                {applications
                  .filter(a => !["Hired", "Rejected", "Withdrawn"].includes(a.stage))
                  .map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.name} — {c.role}</SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Date <span className="text-rose-500">*</span></Label>
              <Input type="date" value={date} onChange={e => setDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Time</Label>
              <Input type="time" value={time} onChange={e => setTime(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Interviewer <span className="text-rose-500">*</span></Label>
            <Input placeholder="e.g. Priya Nair" value={interviewer} onChange={e => setInterviewer(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Interview Type <span className="text-rose-500">*</span></Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
              <SelectContent>
                {["Technical", "HR", "Final", "Peer", "Culture Fit"].map(t => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSchedule}>Schedule</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ScheduleTab() {
  const { updateStage } = useRecruitment();
  const [open, setOpen] = useState(false);
  const [interviews, setInterviews] = useState<ScheduledInterview[]>([]);

  useEffect(() => {
    localStorage.removeItem("hr_interviews");
    dbGetInterviews().then(rows => setInterviews(rows.map(dbToLocal))).catch(console.error);

    const channel = supabase
      .channel("interviews_rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "recruitment_interviews" }, () => {
        dbGetInterviews().then(rows => setInterviews(rows.map(dbToLocal))).catch(console.error);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const handleScheduled = (interview: ScheduledInterview) => {
    setInterviews(prev => [interview, ...prev]);
    updateStage(interview.candidateId, "Interview Scheduled");
  };

  const updateStatus = async (id: string, status: ScheduledInterview["status"]) => {
    setInterviews(prev => prev.map(i => i.id === id ? { ...i, status } : i));
    await dbUpdateInterviewStatus(id, status).catch(console.error);
    if (status === "Completed") {
      const interview = interviews.find(i => i.id === id);
      if (interview) toast.success(`Interview with ${interview.candidate} marked as completed.`);
    }
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Interview Schedule</CardTitle>
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4 mr-2" /> Schedule Interview
          </Button>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Candidate</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Time</TableHead>
                <TableHead>Interviewer</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {interviews.map((i) => (
                <TableRow key={i.id}>
                  <TableCell className="font-medium">{i.candidate}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{i.role}</TableCell>
                  <TableCell className="text-sm">{i.date}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 text-sm">
                      <Clock className="h-3 w-3 text-muted-foreground" />{i.time}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{i.interviewer}</TableCell>
                  <TableCell><Badge variant="outline">{i.type}</Badge></TableCell>
                  <TableCell>
                    <Badge variant={
                      i.status === "Scheduled" ? "default" :
                      i.status === "Completed" ? "secondary" :
                      i.status === "Cancelled" ? "destructive" : "secondary"
                    }>{i.status}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      {i.status === "Scheduled" && (
                        <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => updateStatus(i.id, "Completed")}>
                          <Calendar className="h-3.5 w-3.5 mr-1" /> Done
                        </Button>
                      )}
                      {i.status !== "Cancelled" && i.status !== "Completed" && (
                        <Button variant="ghost" size="sm" className="text-xs h-7 text-rose-500" onClick={() => updateStatus(i.id, "Cancelled")}>
                          Cancel
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <ScheduleDialog open={open} onClose={() => setOpen(false)} onScheduled={handleScheduled} />
    </>
  );
}
