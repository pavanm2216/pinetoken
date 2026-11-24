import { useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Upload, FileText, X, CheckCircle2, User, Loader2 } from "lucide-react";
import { useRecruitment } from "./-RecruitmentContext";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";

const SOURCES = ["LinkedIn", "Indeed", "Referral", "Careers Site", "Walk-in", "Other"];

export function ResumeTab() {
  const { addApplication, jobs } = useRecruitment();
  const fileRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{ name: string; role: string }[]>([]);

  const [form, setForm] = useState({
    name: "",
    email: "",
    jobId: "",
    source: "",
    rating: "3",
  });

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const handleFile = (f: File) => {
    if (!["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"].includes(f.type)) {
      toast.error("Only PDF or DOCX files are supported.");
      return;
    }
    setFile(f);
    setResumeUrl(null);
    const guessed = f.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " ");
    if (!form.name) set("name", guessed);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) return toast.error("Candidate name is required.");
    if (!form.jobId) return toast.error("Please select a job opening.");
    if (!file) return toast.error("Please upload a resume file.");

    setUploading(true);
    let uploadedPath: string | null = resumeUrl;

    if (!uploadedPath) {
      const safeName = file.name.replace(/\s+/g, "_").replace(/[^a-zA-Z0-9._-]/g, "");
      const path = `recruitment/${crypto.randomUUID()}_${safeName}`;
      const { error: upErr } = await supabase.storage.from("resumes").upload(path, file, { upsert: false });
      if (upErr) {
        toast.error(`Upload failed: ${upErr.message}`);
        setUploading(false);
        return;
      }
      uploadedPath = path;
      setResumeUrl(uploadedPath);
    }

    const job = jobs.find(j => j.id === form.jobId);
    const id = `C-${Date.now()}`;

    await addApplication({
      id,
      name: form.name.trim(),
      role: job?.role ?? form.jobId,
      stage: "Applied",
      source: form.source || "Upload",
      rating: parseFloat(form.rating) || 3,
      applied: new Date().toISOString().slice(0, 10),
    });

    // store resume URL on the candidate record
    const { error: resumeSaveError } = await supabase.from("recruitment_candidates").update({ resume_url: uploadedPath }).eq("id", id);
    if (resumeSaveError) toast.error(`Candidate was added, but the resume link could not be saved: ${resumeSaveError.message}`);

    setSubmitted(prev => [{ name: form.name.trim(), role: job?.role ?? "" }, ...prev]);
    toast.success(`${form.name.trim()} added to pipeline under "${job?.role}"`);
    setFile(null);
    setResumeUrl(null);
    setForm({ name: "", email: "", jobId: "", source: "", rating: "3" });
    setUploading(false);
  };

  return (
    <div className="grid gap-5 md:grid-cols-2">
      {/* Upload form */}
      <Card>
        <CardContent className="pt-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-50 dark:bg-blue-950 grid place-items-center text-blue-600 shrink-0">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <div className="font-semibold text-sm">Upload Resume</div>
              <div className="text-xs text-muted-foreground">Add a candidate directly to the pipeline</div>
            </div>
          </div>

          {/* Drop zone */}
          <div
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
              dragging
                ? "border-blue-400 bg-blue-50 dark:bg-blue-950/30"
                : file
                ? "border-emerald-400 bg-emerald-50 dark:bg-emerald-950/20"
                : "border-muted-foreground/25 hover:border-muted-foreground/50 hover:bg-muted/30"
            }`}
          >
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.docx"
              className="hidden"
              onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
            {file ? (
              <div className="flex items-center justify-center gap-2 text-sm">
                <FileText className="h-5 w-5 text-emerald-600 shrink-0" />
                <span className="font-medium text-emerald-700 dark:text-emerald-400 truncate max-w-[180px]">{file.name}</span>
                <button
                  onClick={e => { e.stopPropagation(); setFile(null); }}
                  className="text-muted-foreground hover:text-rose-500 shrink-0"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <>
                <Upload className="h-7 w-7 mx-auto mb-2 text-muted-foreground" />
                <div className="text-sm text-muted-foreground">Drag & drop or <span className="text-blue-600 font-medium">browse</span></div>
                <div className="text-xs text-muted-foreground mt-1">PDF or DOCX</div>
              </>
            )}
          </div>

          {/* Candidate details */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Candidate Name <span className="text-rose-500">*</span></Label>
              <Input placeholder="e.g. Riya Shah" value={form.name} onChange={e => set("name", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input type="email" placeholder="candidate@email.com" value={form.email} onChange={e => set("email", e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Assign to Job <span className="text-rose-500">*</span></Label>
                <Select value={form.jobId} onValueChange={v => set("jobId", v)}>
                  <SelectTrigger><SelectValue placeholder="Select role" /></SelectTrigger>
                  <SelectContent>
                    {jobs.map(j => <SelectItem key={j.id} value={j.id}>{j.role}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Source</Label>
                <Select value={form.source} onValueChange={v => set("source", v)}>
                  <SelectTrigger><SelectValue placeholder="Source" /></SelectTrigger>
                  <SelectContent>
                    {SOURCES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Initial Rating (1–5)</Label>
              <Input type="number" min="1" max="5" step="0.1" value={form.rating} onChange={e => set("rating", e.target.value)} />
            </div>
          </div>

          <Button className="w-full gap-2" onClick={handleSubmit} disabled={uploading}>
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {uploading ? "Uploading…" : "Add to Pipeline"}
          </Button>
        </CardContent>
      </Card>

      {/* Recently uploaded */}
      <Card>
        <CardContent className="pt-6">
          <div className="font-semibold text-sm mb-4">Recently Added</div>
          {submitted.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center gap-2">
              <User className="h-8 w-8 text-muted-foreground/40" />
              <div className="text-sm text-muted-foreground">No candidates uploaded yet.</div>
              <div className="text-xs text-muted-foreground">Uploaded candidates will appear here and in the Pipeline tab.</div>
            </div>
          ) : (
            <div className="space-y-2">
              {submitted.map((s, i) => (
                <div key={i} className="flex items-center gap-3 rounded-lg border px-3 py-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{s.name}</div>
                    <div className="text-xs text-muted-foreground truncate">{s.role}</div>
                  </div>
                  <Badge variant="secondary" className="text-xs shrink-0">Applied</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
