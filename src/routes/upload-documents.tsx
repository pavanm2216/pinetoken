import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Upload, File, CheckCircle, X, Loader2, LogOut, Clock } from "lucide-react";
import { getPrivateStoragePath } from "@/lib/storage";

export const Route = createFileRoute("/upload-documents")({ component: UploadDocumentsPage });

const REQUIRED_DOCS = [
  "Educational Certificates (10th, 12th, Graduation)",
  "Relieving Letter from previous employer",
  "Last 3 months Salary Slips",
  "Experience Letters",
  "Aadhar Card",
  "PAN Card",
  "Bank Account Details (Cancelled cheque / Passbook)",
  "Passport size photograph",
];

type DocState = { file: File | null; uploading: boolean; done: boolean; url: string };

function UploadDocumentsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [uploads, setUploads] = useState<Record<string, DocState>>(() =>
    Object.fromEntries(REQUIRED_DOCS.map((d) => [d, { file: null, uploading: false, done: false, url: "" }]))
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // If already has an offer letter → go to review-offer
  // If already submitted docs → show waiting screen
  useEffect(() => {
    if (!user) return;
    // Check docs first
    supabase
      .from("candidate_documents")
      .select("id")
      .eq("auth_user_id", user.id)
      .limit(1)
      .then(({ data: docData }) => {
        if (docData && docData.length > 0) {
          // Docs submitted — check if offer letter is ready
          supabase
            .from("offer_letters")
            .select("id, sent")
            .eq("auth_user_id", user.id)
            .eq("sent", true)
            .limit(1)
            .then(({ data: olData }) => {
              if (olData && olData.length > 0) {
                navigate({ to: "/review-offer", replace: true });
              } else {
                // Docs submitted but offer not ready yet — show waiting screen
                setSubmitted(true);
              }
            });
        }
      });
  }, [user]);

  const handleFileChange = async (label: string, file: File) => {
    setUploads((p) => ({ ...p, [label]: { ...p[label], file, uploading: true, done: false } }));
    try {
      // Delete old storage file for this label if one exists
      const { data: existing } = await supabase
        .from("candidate_documents")
        .select("file_url")
        .eq("auth_user_id", user!.id)
        .eq("doc_label", label)
        .maybeSingle();
      if (existing?.file_url) {
        const oldPath = getPrivateStoragePath("documents", existing.file_url);
        if (oldPath) {
          const { error: removeError } = await supabase.storage.from("documents").remove([oldPath]);
          if (removeError) throw new Error(removeError.message);
        }
      }
      const path = `candidate-docs/${user!.id}/${label.replace(/\s+/g, "_")}_${Date.now()}_${file.name}`;
      const { error } = await supabase.storage.from("documents").upload(path, file);
      if (error) throw new Error(error.message);
      setUploads((p) => ({ ...p, [label]: { file, uploading: false, done: true, url: path } }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
      setUploads((p) => ({ ...p, [label]: { ...p[label], uploading: false, done: false } }));
    }
  };

  const handleSubmit = async () => {
    const uploaded = Object.entries(uploads).filter(([, v]) => v.done);
    if (uploaded.length === 0) return toast.error("Please upload at least one document.");
    setSubmitting(true);
    try {
      for (const [label, v] of uploaded) {
        await supabase.from("candidate_documents").upsert({
          auth_user_id: user!.id,
          doc_label: label,
          file_name: v.file!.name,
          file_url: v.url,
          verified: false,
          rejected: false,
        }, { onConflict: "auth_user_id,doc_label" });
      }
      setSubmitted(true);
      toast.success("Documents submitted! HR will review and send your offer letter.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  const anyDone = Object.values(uploads).some((v) => v.done);
  const doneCount = Object.values(uploads).filter((v) => v.done).length;

  if (submitted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="py-12 flex flex-col items-center text-center space-y-5">
            <div className="h-20 w-20 rounded-full bg-blue-100 dark:bg-blue-900/30 grid place-items-center">
              <Clock className="h-10 w-10 text-blue-600" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold">Documents Submitted!</h2>
              <p className="text-muted-foreground text-sm leading-relaxed">
                HR is reviewing your documents. Once verified, your offer letter will be generated and sent to you. Please check back later.
              </p>
            </div>
            <div className="w-full rounded-xl border bg-muted/40 p-4 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Documents</span>
                <span className="font-medium text-emerald-600">✓ Submitted</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">HR Verification</span>
                <span className="font-medium text-amber-600 flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" /> Pending
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Offer Letter</span>
                <span className="font-medium text-amber-600 flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" /> Awaiting verification
                </span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">You'll receive your offer letter once HR verifies your documents.</p>
            <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground" onClick={logout}>
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-2xl space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5 text-blue-500" /> Upload Your Documents
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Please upload the required documents below. HR will verify them and then generate your offer letter.
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            {REQUIRED_DOCS.map((label) => {
              const state = uploads[label];
              return (
                <div key={label} className="flex items-center gap-3 rounded-lg border px-3 py-2.5">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{label}</div>
                    {state.done && (
                      <div className="text-xs text-emerald-600 flex items-center gap-1 mt-0.5">
                        <CheckCircle className="h-3 w-3" /> {state.file?.name}
                      </div>
                    )}
                  </div>
                  {state.uploading ? (
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground shrink-0" />
                  ) : state.done ? (
                    <div className="flex items-center gap-1 shrink-0">
                      <Badge className="text-xs bg-emerald-100 text-emerald-700" variant="outline">Uploaded</Badge>
                      <button
                        onClick={() => setUploads((p) => ({ ...p, [label]: { file: null, uploading: false, done: false, url: "" } }))}
                        className="text-muted-foreground hover:text-rose-500 ml-1"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <Button size="sm" variant="outline" className="h-7 text-xs shrink-0 gap-1"
                      onClick={() => inputRefs.current[label]?.click()}>
                      <File className="h-3 w-3" /> Choose File
                    </Button>
                  )}
                  <input
                    type="file"
                    className="hidden"
                    ref={(el) => { inputRefs.current[label] = el; }}
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileChange(label, f); }}
                  />
                </div>
              );
            })}

            <div className="pt-2 flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                {doneCount} / {REQUIRED_DOCS.length} uploaded
                {doneCount < REQUIRED_DOCS.length && " — you can submit with partial documents"}
              </p>
              <Button
                className="bg-blue-600 hover:bg-blue-700 gap-1.5"
                size="sm"
                disabled={!anyDone || submitting}
                onClick={handleSubmit}
              >
                {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                {submitting ? "Submitting…" : "Submit Documents"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="text-center">
          <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground" onClick={logout}>
            <LogOut className="h-4 w-4" /> Sign out
          </Button>
        </div>
      </div>
    </div>
  );
}
