import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Star, Mail, Phone, MapPin, Linkedin, FileText, CheckCircle2, Circle, XCircle } from "lucide-react";
import { stages, stageBadgeVariant, type Application } from "./-data";
import { useRecruitment } from "./-RecruitmentContext";
import { dbGetStageActivity, type DBStageActivity } from "@/lib/supabase-hr";
import { sendEmail } from "@/lib/mailjet";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";
import { getPrivateStorageUrl } from "@/lib/storage";
import { supabase } from "@/lib/supabase";

type StageActivity = { candidateId: string; candidateName: string; fromStage: string; toStage: string; movedBy: string; movedByEmail: string; movedAt: string; };

function dbToActivity(rows: DBStageActivity[]): StageActivity[] {
  return rows.map(r => ({
    candidateId: r.candidate_id, candidateName: r.candidate_name,
    fromStage: r.from_stage, toStage: r.to_stage,
    movedBy: r.moved_by, movedByEmail: r.moved_by_email, movedAt: r.moved_at ?? "",
  }));
}

const getDetails = (candidate: Application) => {
  const rawSkills = (candidate as any).experience?.skills ?? (candidate as any).personal?.skills ?? "";
  const skills: string[] = Array.isArray(rawSkills)
    ? rawSkills
    : typeof rawSkills === "string" && rawSkills.trim()
      ? rawSkills.split(",").map((s: string) => s.trim()).filter(Boolean)
      : [];
  return {
    email: (candidate as any).personal?.email ?? `${candidate.id.toLowerCase()}@email.com`,
    phone: (candidate as any).personal?.phone ?? "+1 555-000-0000",
    location: (candidate as any).personal?.location ?? "Remote",
    linkedin: (candidate as any).personal?.linkedin ?? "",
    experience: (candidate as any).experience?.experience ?? "—",
    notice: (candidate as any).experience?.notice ?? "—",
    salary: (candidate as any).experience?.salary ?? "—",
    coverLetter: (candidate as any).experience?.coverLetter ?? "",
    currentTitle: (candidate as any).experience?.currentTitle ?? "",
    currentCompany: (candidate as any).experience?.currentCompany ?? "",
    education: "—",
    skills,
    summary: (candidate as any).experience?.coverLetter ?? "",
    interviewHistory: [] as { type: string; date: string; interviewer: string; score: number; feedback: string }[],
  };
};

function SendEmailDialog({ candidate, onClose }: { candidate: Application; onClose: () => void }) {
  const d = getDetails(candidate);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    if (!subject.trim() || !body.trim()) { toast.error("Subject and message are required."); return; }
    setSending(true);
    try {
      await sendEmail({
        to: { email: d.email, name: candidate.name },
        subject,
        htmlBody: `<p>${body.replace(/\n/g, "<br/>")}</p>`,
        textBody: body,
      });
      toast.success(`Email sent to ${candidate.name}`);
      onClose();
    } catch {
      toast.error("Failed to send email. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Send Email to {candidate.name}</DialogTitle></DialogHeader>
        <div className="space-y-3 py-2">
          <div className="text-sm text-muted-foreground">To: {d.email}</div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Subject</label>
            <Input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Email subject" />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Message</label>
            <Textarea value={body} onChange={e => setBody(e.target.value)} placeholder="Write your message..." rows={6} />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSend} disabled={sending}>{sending ? "Sending..." : "Send"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function CandidateDialog({ candidate, onClose }: { candidate: Application | null; onClose: () => void }) {
  if (!candidate) return null;
  const { updateStage, applications } = useRecruitment();
  const live = applications.find(a => a.id === candidate.id) ?? candidate;
  const d = getDetails(candidate);
  const initials = candidate.name.split(" ").map(x => x[0]).join("");
  const [activity, setActivity] = useState<StageActivity[]>([]);
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);
  const [emailOpen, setEmailOpen] = useState(false);

  useEffect(() => {
    dbGetStageActivity(candidate.id).then(rows => setActivity(dbToActivity(rows))).catch(console.error);
    // fetch resume_url from recruitment_candidates
    void (async () => {
      const { data, error } = await supabase.from("recruitment_candidates")
        .select("resume_url").eq("id", candidate.id).maybeSingle();
      if (error) throw error;
      setResumeUrl(await getPrivateStorageUrl("resumes", data?.resume_url));
    })().catch((error) => toast.error(error instanceof Error ? error.message : "Unable to open resume."));
  }, [candidate.id]);

  const ALL_STAGES = [...stages, "Hired"];
  const isRejected = live.stage === "Rejected";
  const currentIdx = ALL_STAGES.indexOf(live.stage);
  const liveTimeline = ALL_STAGES.map((s, i) => {
    const done = isRejected ? false : i <= currentIdx;
    const actEntry = activity.find(a => a.toStage === s);
    const note = actEntry ? `Moved by ${actEntry.movedBy}` : (done ? "Completed" : "Pending");
    const date = actEntry ? new Date(actEntry.movedAt).toLocaleDateString() : (s === "Applied" ? candidate.applied : "");
    return { stage: s, date, note, done, movedBy: actEntry?.movedBy, movedByEmail: actEntry?.movedByEmail };
  });
  const displayTimeline = isRejected
    ? [...liveTimeline, { stage: "Rejected", date: "", note: "Application rejected", done: true, movedBy: undefined, movedByEmail: undefined }]
    : liveTimeline;

  return (
    <Dialog open={!!candidate} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-4">
            <Avatar className="h-14 w-14">
              <AvatarFallback className="text-lg font-semibold">{initials}</AvatarFallback>
            </Avatar>
            <div>
              <DialogTitle className="text-xl">{candidate.name}</DialogTitle>
              <p className="text-sm text-muted-foreground">{candidate.role}</p>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant={stageBadgeVariant(live.stage)}>{live.stage}</Badge>
                <div className="flex items-center gap-1 text-sm">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  <span>{candidate.rating}</span>
                </div>
              </div>
            </div>
          </div>
        </DialogHeader>

        <Tabs defaultValue="overview">
          <TabsList className="w-full">
            <TabsTrigger value="overview" className="flex-1">Overview</TabsTrigger>
            <TabsTrigger value="timeline" className="flex-1">Timeline</TabsTrigger>
            <TabsTrigger value="interviews" className="flex-1">Interviews</TabsTrigger>
          </TabsList>

          {/* Overview */}
          <TabsContent value="overview" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Mail className="h-4 w-4" /><span>{d.email}</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Phone className="h-4 w-4" /><span>{d.phone}</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="h-4 w-4" /><span>{d.location}</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Linkedin className="h-4 w-4" /><span>{d.linkedin}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              {d.currentTitle && <div><p className="text-muted-foreground">Current Title</p><p className="font-medium">{d.currentTitle}</p></div>}
              {d.currentCompany && <div><p className="text-muted-foreground">Current Company</p><p className="font-medium">{d.currentCompany}</p></div>}
              <div><p className="text-muted-foreground">Experience</p><p className="font-medium">{d.experience}</p></div>
              <div><p className="text-muted-foreground">Notice Period</p><p className="font-medium">{d.notice}</p></div>
              <div><p className="text-muted-foreground">Expected Salary</p><p className="font-medium">{d.salary}</p></div>
              <div><p className="text-muted-foreground">Source</p><p className="font-medium">{candidate.source}</p></div>
              <div><p className="text-muted-foreground">Applied</p><p className="font-medium">{candidate.applied}</p></div>
            </div>

            {d.coverLetter && (
              <div>
                <p className="text-muted-foreground text-sm mb-1">Cover Letter</p>
                <p className="text-sm whitespace-pre-wrap">{d.coverLetter}</p>
              </div>
            )}

            <div>
              <p className="text-muted-foreground text-sm mb-2">Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {d.skills.map(s => <Badge key={s} variant="outline">{s}</Badge>)}
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              {resumeUrl ? (
                <a href={resumeUrl} target="_blank" rel="noreferrer">
                  <Button size="sm" variant="outline"><FileText className="h-4 w-4 mr-1" /> View Resume</Button>
                </a>
              ) : (
                <Button size="sm" variant="outline" disabled><FileText className="h-4 w-4 mr-1" /> No Resume</Button>
              )}
              <Button size="sm" variant="outline" onClick={() => setEmailOpen(true)}><Mail className="h-4 w-4 mr-1" /> Send Email</Button>
              <Select defaultValue={live.stage} value={live.stage} onValueChange={val => updateStage(candidate.id, val)}>
                <SelectTrigger className="h-8 w-36 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[...stages, "Hired"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </TabsContent>

          {/* Timeline */}
          <TabsContent value="timeline" className="mt-4">
            <div className="space-y-0">
              {displayTimeline.map((t, i) => (
                <div key={i} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    {t.done
                      ? <CheckCircle2 className="h-5 w-5 text-green-500 shrink-0" />
                      : t.stage === "Rejected"
                        ? <XCircle className="h-5 w-5 text-rose-500 shrink-0" />
                        : <Circle className="h-5 w-5 text-muted-foreground shrink-0" />
                    }
                    {i < displayTimeline.length - 1 && <div className="w-px flex-1 bg-border my-1" />}
                  </div>
                  <div className="pb-4 flex-1">
                    <p className="font-medium text-sm">{t.stage}</p>
                    <p className="text-xs text-muted-foreground">{t.note}{t.date ? ` · ${t.date}` : ""}</p>
                    {t.movedBy && (
                      <div className="flex items-center gap-1.5 mt-1">
                        <Avatar className="h-5 w-5">
                          <AvatarFallback className="text-[9px]">
                            {t.movedBy.split(" ").map((x: string) => x[0]).join("")}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-xs text-muted-foreground">{t.movedBy}</span>
                        {t.movedByEmail && <span className="text-xs text-muted-foreground/60">· {t.movedByEmail}</span>}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          {/* Interviews */}
          <TabsContent value="interviews" className="mt-4">
            {d.interviewHistory.length === 0
              ? <p className="text-sm text-muted-foreground text-center py-6">No interviews recorded yet.</p>
              : <div className="space-y-3">
                  {d.interviewHistory.map((iv, i) => (
                    <Card key={i} className="p-4">
                      <div className="flex items-center justify-between mb-1">
                        <div className="font-medium text-sm">{iv.type}</div>
                        <div className="flex items-center gap-1 text-sm">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{iv.score}
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground mb-1">{iv.date} · {iv.interviewer}</p>
                      <p className="text-sm">{iv.feedback}</p>
                    </Card>
                  ))}
                </div>
            }
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

export function ApplicationsTab() {
  const { applications, updateStage } = useRecruitment();
  const [stageFilter, setStageFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [selected, setSelected] = useState<Application | null>(null);

  // Collect unique applied dates for the date picker options
  const appliedDates = Array.from(new Set(
    applications.map(c => {
      // normalise to YYYY-MM-DD regardless of how the date is stored
      const d = new Date(c.applied);
      return isNaN(d.getTime()) ? c.applied : d.toISOString().slice(0, 10);
    })
  )).sort((a, b) => b.localeCompare(a));

  const filtered = applications.filter(c => {
    const matchStage = stageFilter === "All" || c.stage === stageFilter;
    const matchSearch = c.name.toLowerCase().includes(search.toLowerCase()) || c.role.toLowerCase().includes(search.toLowerCase());
    const appDay = (() => { const d = new Date(c.applied); return isNaN(d.getTime()) ? c.applied : d.toISOString().slice(0, 10); })();
    const matchDate = !dateFilter || appDay === dateFilter;
    return matchStage && matchSearch && matchDate;
  });

  // Group filtered applications by applied date for day-wise display
  const grouped = filtered.reduce<Record<string, typeof filtered>>((acc, c) => {
    const day = (() => { const d = new Date(c.applied); return isNaN(d.getTime()) ? c.applied : d.toISOString().slice(0, 10); })();
    (acc[day] ??= []).push(c);
    return acc;
  }, {});
  const sortedDays = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <CardTitle>All Applications</CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              <Input
                placeholder="Search candidate or role..."
                className="h-8 w-48 text-sm"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              <Select value={stageFilter} onValueChange={setStageFilter}>
                <SelectTrigger className="h-8 w-36 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Stages</SelectItem>
                  {stages.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  <SelectItem value="Hired">Hired</SelectItem>
                </SelectContent>
              </Select>
              <Select value={dateFilter} onValueChange={setDateFilter}>
                <SelectTrigger className="h-8 w-40 text-sm"><SelectValue placeholder="All Dates" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Dates</SelectItem>
                  {appliedDates.map(d => (
                    <SelectItem key={d} value={d}>
                      {new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {dateFilter && (
                <Button variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={() => setDateFilter("")}>
                  Clear
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {sortedDays.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">No applications found.</div>
          ) : (
            sortedDays.map(day => (
              <div key={day}>
                {/* Day header */}
                <div className="flex items-center gap-3 px-4 py-2 bg-muted/40 border-y">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    {new Date(day + "T00:00:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                  </span>
                  <span className="ml-auto text-xs text-muted-foreground">{grouped[day].length} application{grouped[day].length !== 1 ? "s" : ""}</span>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Candidate</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Stage</TableHead>
                      <TableHead>Source</TableHead>
                      <TableHead>Rating</TableHead>
                      <TableHead>Applied</TableHead>
                      <TableHead>Move Stage</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {grouped[day].map((c) => (
                      <TableRow key={c.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setSelected(c)}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback className="text-xs">{c.name.split(" ").map(x => x[0]).join("")}</AvatarFallback>
                            </Avatar>
                            <span className="font-medium text-sm">{c.name}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">{c.role}</TableCell>
                        <TableCell><Badge variant={stageBadgeVariant(c.stage)}>{c.stage}</Badge></TableCell>
                        <TableCell className="text-sm text-muted-foreground">{c.source}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            <span className="text-sm">{c.rating}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{c.applied}</TableCell>
                        <TableCell onClick={e => e.stopPropagation()}>
                          <Select value={c.stage} onValueChange={val => updateStage(c.id, val)}>
                            <SelectTrigger className="h-7 w-32 text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {[...stages, "Hired"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <CandidateDialog candidate={selected} onClose={() => setSelected(null)} />
    </>
  );
}
