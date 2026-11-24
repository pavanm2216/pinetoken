import { readOfferType } from "@/lib/offer-type";
import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { offerMonthlyCTC } from "@/lib/offer-salary";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { FileText, CheckCircle, XCircle, Download, Printer, Clock, LogOut, Upload, File, X, Loader2, ShieldCheck, Building2 } from "lucide-react";
import { downloadOfferLetterPDF, generateOfferLetterHTMLWithLogo, indianNumberToWords, type OfferLetterData } from "@/lib/offer-letter-html";
import { getPrivateStoragePath } from "@/lib/storage";

export const Route = createFileRoute("/review-offer")({ component: ReviewOfferPage });

type OfferLetter = {
  id: string;
  offer_text: string;
  template_url: string | null;
  created_at: string;
  letter_date: string | null;
  status: string;
  employee_id: string | null;
  salary_components: SalaryComponent[] | null;
};

type EmployeeData = {
  first_name: string;
  last_name: string;
  title: string | null;
  job_title: string | null;
  department: string | null;
  location: string | null;
  address: string | null;
  join_date: string | null;
  gross_salary: number | string | null;
  deductions: SalaryComponent[] | string | null;
};

type SalaryComponent = { label: string; monthly: number };
type DocState = { file: File | null; uploading: boolean; done: boolean; url: string };
type CandidateDoc = { id: string; doc_label: string; file_name: string; file_url: string; verified: boolean; rejected: boolean };

const FRESHER_DOCS = [
  "10th Certificate",
  "12th Certificate",
  "Graduation Certificate",
  "Aadhar Card",
  "PAN Card",
  "Passport size photograph",
];

const EXPERIENCED_DOCS = [
  "10th Certificate",
  "12th Certificate",
  "Graduation Certificate",
  "Relieving Letter from previous employer",
  "Last 3 months Salary Slips",
  "Experience Letters",
  "Aadhar Card",
  "PAN Card",
  "Passport size photograph",
];

// ── Offer Letter iframe (branded HTML) ──────────────────────────────────────
function buildViewOfferData(offer: OfferLetter, emp: EmployeeData): OfferLetterData {
  const comps = (() => {
    // Prefer salary_components on the offer letter, fall back to employee deductions
    const src = Array.isArray(offer.salary_components)
      ? offer.salary_components
      : emp.deductions;
    const raw = src as unknown;
    if (!raw) return [];
    if (typeof raw === 'string') { try { return JSON.parse(raw) as SalaryComponent[]; } catch { return []; } }
    if (Array.isArray(raw)) return raw as SalaryComponent[];
    return [];
  })();

  const get = (kw: string) => Number(comps.find((c) => new RegExp(kw, 'i').test(c.label))?.monthly) || 0;
  const rawSalary = Number(emp.gross_salary) || 0;
  const monthly = comps.length > 0
    ? offerMonthlyCTC(comps)
    : (rawSalary > 50000 ? Math.round(rawSalary / 12) : rawSalary);
  const fmt = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
  const fmtA = (n: number) => fmt(n * 12);

  const basic    = comps.length > 0 ? get('basic salary') : Math.round(monthly * 0.4);
  const da       = comps.length > 0 ? get('dearness allowance') : 0;
  const ca       = comps.length > 0 ? get('conveyance') : Math.round(monthly * 0.1);
  const hra      = comps.length > 0 ? get('house rent') : Math.round(monthly * 0.2);
  const other    = comps.length > 0 ? get('other allowance') : Math.round(monthly * 0.1);
  const baseComp = comps.length > 0 ? get('base compensation') : basic + hra + ca + other;
  const epf      = comps.length > 0 ? get('employee provident fund \(epf\)') : Math.round(basic * 0.12);
  const hi       = comps.length > 0 ? get('health insurance') : Math.round(monthly * 0.02);
  const grat     = comps.length > 0 ? get('gratuity') : Math.round(basic * 0.0481);
  const grossComp= comps.length > 0 ? get('gross compensation') : baseComp + epf + hi + grat;
  const empPf    = comps.length > 0 ? get('employer provident') : epf;
  const varPay   = comps.length > 0 ? get('variable pay') : Math.round(monthly * 0.05);
  const total    = Array.isArray(offer.salary_components) || comps.length > 0 ? offerMonthlyCTC(comps) : grossComp + empPf + varPay;
  const annualCTC = total > 0 ? total * 12 : monthly * 12;

  const letterDate = offer.letter_date ?? offer.created_at.slice(0, 10);
  const joinDate   = emp.join_date ?? letterDate;
  const deadline   = new Date(new Date(letterDate).getTime() + 2 * 86400000).toISOString().slice(0, 10);

  return {
    date: new Date(letterDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
    salutation: `${emp.title ? emp.title + ' ' : ''}${emp.first_name} ${emp.last_name}`,
    address: emp.address ?? '',
    candidateName: `${emp.first_name} ${emp.last_name}`,
    offerType: readOfferType(offer.offer_text),
    designation: emp.job_title ?? 'Associate',
    band: '5', level: '5',
    grossSalaryFigure: fmt(annualCTC),
    grossSalaryWords: indianNumberToWords(annualCTC),
    joiningDate: new Date(joinDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
    joiningOffice: emp.location ?? 'Hyderabad',
    acceptanceDeadline: new Date(deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
    basicMonthly: fmt(basic + da), basicAnnual: fmtA(basic + da),
    caMonthly: fmt(ca), caAnnual: fmtA(ca),
    hraMonthly: fmt(hra), hraAnnual: fmtA(hra),
    otherAllowancesMonthly: fmt(other), otherAllowancesAnnual: fmtA(other),
    baseCompMonthly: fmt(baseComp), baseCompAnnual: fmtA(baseComp),
    pfMonthly: fmt(epf), pfAnnual: fmtA(epf),
    healthInsMonthly: fmt(hi), healthInsAnnual: fmtA(hi),
    gratuityMonthly: fmt(grat), gratuityAnnual: fmtA(grat),
    grossCompMonthly: fmt(grossComp), grossCompAnnual: fmtA(grossComp),
    employerPfMonthly: fmt(empPf), employerPfAnnual: fmtA(empPf),
    variablePayMonthly: fmt(varPay), variablePayAnnual: fmtA(varPay),
    totalMonthly: fmt(total), totalAnnual: fmtA(total),
    additionalBenefit: 'NA',
    salaryComponents: comps.map(c => ({ label: c.label, monthly: Number(c.monthly) || 0 })),
  };
}

function OfferLetterView({ offer, emp }: { offer: OfferLetter; emp: EmployeeData | null }) {
  const [html, setHtml] = useState<string | null>(null);
  useEffect(() => {
    if (!emp) return;
    let active = true;
    generateOfferLetterHTMLWithLogo(buildViewOfferData(offer, emp)).then(value => { if (active) setHtml(value); });
    return () => { active = false; };
  }, [offer.id, offer.salary_components, offer.letter_date, emp]);
  if (!html) return <div className="py-10 flex items-center justify-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading offer letter…</div>;
  return <iframe srcDoc={html} className="w-full rounded-lg border bg-white" style={{ minHeight: "70vh" }} title="Offer Letter" />;
}

// ── Step 1: Upload Documents ──────────────────────────────────────────────────
function UploadDocsStep({ userId, onSubmitted }: { userId: string; onSubmitted: () => void }) {
  const [isFresher, setIsFresher] = useState(true);
  const docs = isFresher ? FRESHER_DOCS : EXPERIENCED_DOCS;
  const [uploads, setUploads] = useState<Record<string, DocState>>(() =>
    Object.fromEntries(FRESHER_DOCS.map((d) => [d, { file: null, uploading: false, done: false, url: "" }]))
  );
  const [submitting, setSubmitting] = useState(false);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Reset uploads when switching type to avoid stale keys
  const switchType = (fresher: boolean) => {
    setIsFresher(fresher);
    setUploads(Object.fromEntries((fresher ? FRESHER_DOCS : EXPERIENCED_DOCS).map((d) => [d, { file: null, uploading: false, done: false, url: "" }])));
  };

  const handleFileChange = async (label: string, file: File) => {
    setUploads((p) => ({ ...p, [label]: { ...p[label], file, uploading: true, done: false } }));
    try {
      const path = `candidate-docs/${userId}/${label.replace(/\s+/g, "_")}_${Date.now()}_${file.name}`;
      const { error } = await supabase.storage.from("documents").upload(path, file, { upsert: true });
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
      const rows = uploaded.map(([label, v]) => ({
        auth_user_id: userId,
        doc_label: label,
        file_name: v.file!.name,
        file_url: v.url,
        verified: false,
      }));
      const { error } = await supabase.from("candidate_documents").insert(rows);
      if (error) throw new Error(error.message);
      toast.success("Documents submitted! HR will review and send your offer letter.");
      onSubmitted();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  const doneCount = Object.values(uploads).filter((v) => v.done).length;
  const anyDone = doneCount > 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Upload className="h-5 w-5 text-blue-500" /> Upload Your Documents
        </CardTitle>
        <p className="text-sm text-muted-foreground">Upload the required documents below. HR will verify them and generate your offer letter.</p>
        <div className="flex gap-2 pt-1">
          <Button size="sm" variant={isFresher ? "default" : "outline"} className="h-7 text-xs" onClick={() => switchType(true)}>Fresher</Button>
          <Button size="sm" variant={!isFresher ? "default" : "outline"} className="h-7 text-xs" onClick={() => switchType(false)}>Experienced</Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {docs.map((label) => {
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
            {doneCount} / {docs.length} uploaded
            {doneCount < docs.length && " — you can submit with partial documents"}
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
  );
}

// ── Step 2: Waiting for HR ────────────────────────────────────────────────────
function WaitingStep({ docs, userId, onReloaded }: { docs: CandidateDoc[]; userId: string; onReloaded: () => void }) {
  const verified = docs.filter((d) => d.verified).length;
  const rejectedDocs = docs.filter((d) => d.rejected);

  // Track re-uploaded doc ids so we show "Pending review" badge after re-upload
  const [reUploaded, setReUploaded] = useState<Set<string>>(new Set());
  const [uploading, setUploading] = useState<string | null>(null);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const handleReUpload = async (doc: CandidateDoc, file: File) => {
    setUploading(doc.id);
    try {
      // Delete old file from storage
      const oldPath = getPrivateStoragePath("documents", doc.file_url);
      if (oldPath) {
        const { error: removeError } = await supabase.storage.from("documents").remove([oldPath]);
        if (removeError) throw new Error(removeError.message);
      }

      const path = `candidate-docs/${userId}/${doc.doc_label.replace(/\s+/g, "_")}_${Date.now()}_${file.name}`;
      const { error: upErr } = await supabase.storage.from("documents").upload(path, file);
      if (upErr) throw new Error(upErr.message);
      const { error: dbErr } = await supabase
        .from("candidate_documents")
        .update({ file_name: file.name, file_url: path, rejected: false, verified: false })
        .eq("id", doc.id);
      if (dbErr) throw new Error(dbErr.message);
      setReUploaded((prev) => new Set([...prev, doc.id]));
      toast.success(`${doc.doc_label} re-uploaded — awaiting HR review.`);
      setTimeout(() => onReloaded(), 1500);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Re-upload failed");
    } finally {
      setUploading(null);
    }
  };

  // Determine badge for each doc (local re-uploaded state takes priority)
  const getStatus = (doc: CandidateDoc) => {
    if (doc.verified) return "verified";
    if (reUploaded.has(doc.id)) return "resubmitted";
    if (doc.rejected) return "rejected";
    return "pending";
  };

  return (
    <Card>
      <CardContent className="py-8 flex flex-col items-center text-center space-y-5">
        <div className="h-16 w-16 rounded-full bg-blue-100 dark:bg-blue-900/30 grid place-items-center">
          <Clock className="h-8 w-8 text-blue-600" />
        </div>
        <div className="space-y-1">
          <h2 className="text-xl font-bold">Documents Submitted</h2>
          <p className="text-muted-foreground text-sm max-w-sm">
            HR is reviewing your documents. Once verified, your offer letter will be generated.
          </p>
        </div>

        {/* All docs list */}
        <div className="w-full space-y-1.5 text-left">
          {docs.map((doc) => {
            const status = getStatus(doc);
            return (
              <div key={doc.id} className={`rounded-lg border px-3 py-2.5 transition-colors ${
                status === "rejected" ? "border-rose-300 bg-rose-50 dark:bg-rose-950/20" :
                status === "resubmitted" ? "border-blue-300 bg-blue-50 dark:bg-blue-950/20" : ""
              }`}>
                <div className="flex items-center gap-2.5">
                  <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{doc.doc_label}</div>
                    <div className="text-xs text-muted-foreground truncate">{doc.file_name}</div>
                  </div>
                  {status === "verified" && (
                    <Badge className="text-xs bg-emerald-100 text-emerald-700 shrink-0" variant="outline">
                      <ShieldCheck className="h-3 w-3 mr-1" /> Verified
                    </Badge>
                  )}
                  {status === "resubmitted" && (
                    <Badge className="text-xs bg-blue-100 text-blue-700 shrink-0" variant="outline">
                      <Upload className="h-3 w-3 mr-1" /> Re-submitted
                    </Badge>
                  )}
                  {status === "rejected" && (
                    <Badge className="text-xs bg-rose-100 text-rose-700 shrink-0" variant="outline">
                      <XCircle className="h-3 w-3 mr-1" /> Rejected
                    </Badge>
                  )}
                  {status === "pending" && (
                    <Badge className="text-xs bg-amber-100 text-amber-700 shrink-0" variant="outline">
                      <Clock className="h-3 w-3 mr-1" /> Pending
                    </Badge>
                  )}
                </div>

                {/* Re-upload row for rejected docs */}
                {status === "rejected" && (
                  <div className="mt-2 flex items-center gap-2 pl-6">
                    <p className="text-xs text-rose-600 flex-1">HR rejected this document. Please re-upload.</p>
                    <Button
                      size="sm" variant="outline"
                      className="h-7 text-xs gap-1 border-rose-300 text-rose-700 hover:bg-rose-50 shrink-0"
                      disabled={uploading === doc.id}
                      onClick={() => inputRefs.current[doc.id]?.click()}
                    >
                      {uploading === doc.id
                        ? <Loader2 className="h-3 w-3 animate-spin" />
                        : <Upload className="h-3 w-3" />}
                      {uploading === doc.id ? "Uploading…" : "Re-upload"}
                    </Button>
                    <input
                      type="file"
                      className="hidden"
                      ref={(el) => { inputRefs.current[doc.id] = el; }}
                      accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                      onChange={(e) => { const f = e.target.files?.[0]; if (f) handleReUpload(doc, f); }}
                    />
                  </div>
                )}

                {/* Re-submitted confirmation */}
                {status === "resubmitted" && (
                  <div className="mt-1.5 pl-6">
                    <p className="text-xs text-blue-600 flex items-center gap-1">
                      <CheckCircle className="h-3 w-3" /> Re-uploaded successfully — awaiting HR review
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="w-full rounded-xl border bg-muted/40 p-4 space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Documents</span>
            <span className="font-medium text-emerald-600">✓ Submitted ({docs.length})</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">HR Verification</span>
            <span className={`font-medium flex items-center gap-1 ${
              verified === docs.length && docs.length > 0 ? "text-emerald-600" : "text-amber-600"
            }`}>
              {verified === docs.length && docs.length > 0
                ? <><CheckCircle className="h-3.5 w-3.5" /> Complete</>
                : <><Clock className="h-3.5 w-3.5" /> {verified}/{docs.length} verified</>}
            </span>
          </div>
          {rejectedDocs.length > 0 && (
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Needs re-upload</span>
              <span className="font-medium text-rose-600 flex items-center gap-1">
                <XCircle className="h-3.5 w-3.5" /> {rejectedDocs.length} document{rejectedDocs.length > 1 ? "s" : ""}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Offer Letter</span>
            <span className="font-medium text-amber-600 flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> Awaiting verification
            </span>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">This page updates automatically once your offer is ready.</p>
      </CardContent>
    </Card>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
function ReviewOfferPage() {
  const { user, logout } = useAuth();

  // "phase" drives what we show
  const [phase, setPhase] = useState<"loading" | "upload" | "waiting" | "offer">("loading");
  const [submittedDocs, setSubmittedDocs] = useState<CandidateDoc[]>([]);

  const [offer, setOffer] = useState<OfferLetter | null>(null);
  const [emp, setEmp] = useState<EmployeeData | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [responded, setResponded] = useState<"accepted" | "rejected" | null>(null);

  const loadState = async () => {
    if (!user) return;
    try {
      // 1. Check for a sent offer letter — try auth_user_id first, then via employee record
      let olRows: OfferLetter[] | null = null;

      const { data: byAuth } = await supabase
        .from("offer_letters")
        .select("id, offer_text, template_url, created_at, letter_date, status, employee_id, salary_components")
        .eq("auth_user_id", user.id)
        .eq("sent", true)
        .order("created_at", { ascending: false })
        .limit(1);

      if (byAuth && byAuth.length > 0) {
        olRows = byAuth as OfferLetter[];
      } else {
        // Fallback: find via employees.auth_user_id → offer_letters.employee_id
        const { data: empRow } = await supabase
          .from("employees")
          .select("id")
          .eq("auth_user_id", user.id)
          .maybeSingle();
        if (empRow?.id) {
          const { data: byEmp } = await supabase
            .from("offer_letters")
            .select("id, offer_text, template_url, created_at, letter_date, status, employee_id, salary_components")
            .eq("employee_id", empRow.id)
            .eq("sent", true)
            .order("created_at", { ascending: false })
            .limit(1);
          if (byEmp && byEmp.length > 0) olRows = byEmp as OfferLetter[];
        }
      }

      if (olRows && olRows.length > 0) {
      const ol = olRows[0] as OfferLetter;
      setOffer(ol);
      if (ol.status === "accepted" || ol.status === "approved") setResponded("accepted");
      if (ol.status === "rejected") setResponded("rejected");
      // Try employee_id first, fallback to auth_user_id
      let empData = null;
      if (ol.employee_id) {
        const { data } = await supabase
          .from("employees")
          .select("first_name, last_name, title, job_title, department, location, address, join_date, gross_salary, net_salary, deductions")
          .eq("id", ol.employee_id)
          .single();
        empData = data;
      }
      if (!empData) {
        const { data } = await supabase
          .from("employees")
          .select("first_name, last_name, title, job_title, department, location, address, join_date, gross_salary, net_salary, deductions")
          .eq("auth_user_id", user.id)
          .single();
        empData = data;
      }
      if (empData) setEmp(empData as EmployeeData);
      setPhase("offer");
      return;
    }

      // 2. Check if docs already submitted
      const { data: docs } = await supabase
        .from("candidate_documents")
        .select("*")
        .eq("auth_user_id", user.id)
        .order("created_at", { ascending: false });

      if (docs && docs.length > 0) {
        // Keep only the latest doc per label (in case of re-uploads)
        const seen = new Set<string>();
        const deduped = (docs as CandidateDoc[]).filter((d) => {
          if (seen.has(d.doc_label)) return false;
          seen.add(d.doc_label);
          return true;
        });
        setSubmittedDocs(deduped);
        setPhase("waiting");
        return;
      }

      // 3. No docs yet — show upload form
      setPhase("upload");
    } catch (err) {
      console.error("loadState error:", err);
      setPhase("upload");
    }
  };

  useEffect(() => {
    loadState();
    // Poll every 15s while waiting so the page auto-advances when offer is ready
    const interval = setInterval(() => {
      if (phase === "waiting" || phase === "offer") loadState();
    }, 10000);
    return () => clearInterval(interval);
  }, [user, phase]);

  // Realtime: auto-redirect when HR sets hr_approved = true
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel("profile-approval-" + user.id)
      .on("postgres_changes", {
        event: "UPDATE", schema: "public", table: "profiles",
        filter: `id=eq.${user.id}`,
      }, (payload) => {
        if (payload.new?.hr_approved && payload.new?.onboarded) {
          toast.success("HR approved your account! Redirecting to dashboard…");
          setTimeout(() => { window.location.href = `/${user.role}/dashboard`; }, 1500);
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const respond = async (status: "accepted" | "rejected") => {
    if (!offer) return;
    setSubmitting(true);
    try {
      const { error } = await supabase
        .from("offer_letters")
        .update({ status })
        .eq("id", offer.id);
      if (error) throw new Error(error.message || error.details || error.hint || "Failed to update offer status");
      setOffer((o) => o ? { ...o, status } : o);
      setResponded(status);
      if (status === "accepted") toast.success("Offer accepted! Waiting for HR approval 🎉");
      else toast.info("Offer rejected. HR has been notified.");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message
        : (typeof err === 'object' && err !== null && 'message' in err ? String((err as any).message) : "Failed to submit response");
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Loading ──
  if (phase === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // ── Non-employee roles (manager, hr) waiting for admin/HR to grant access ──
  if (user?.role !== "employee" && phase !== "offer") {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-white dark:bg-card sticky top-0 z-10">
          <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
            <Link to="/careers" className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-[#1686D9]" />
              <span className="font-black text-[#123B60] dark:text-foreground text-sm">PineXtoken Labs</span>
            </Link>
            <div className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground hidden sm:block">{user?.email}</span>
              <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground" onClick={logout}>
                <LogOut className="h-4 w-4" /> Sign out
              </Button>
            </div>
          </div>
        </header>
        <div className="max-w-md mx-auto px-4 py-16 flex flex-col items-center text-center gap-6">
          <div className="h-16 w-16 rounded-full bg-amber-100 dark:bg-amber-900/30 grid place-items-center">
            <Clock className="h-8 w-8 text-amber-600" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold">Account Pending Approval</h2>
            <p className="text-muted-foreground text-sm">
              Your <span className="font-medium capitalize">{user?.role}</span> account has been created.
              An admin will grant you dashboard access shortly.
            </p>
          </div>
          <div className="w-full rounded-xl border bg-muted/40 p-4 space-y-2 text-sm text-left">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Email</span>
              <span className="font-medium">{user?.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Role</span>
              <span className="font-medium capitalize">{user?.role}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Status</span>
              <span className="font-medium text-amber-600 flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" /> Awaiting approval
              </span>
            </div>
          </div>
          <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground" onClick={logout}>
            <LogOut className="h-4 w-4" /> Sign out
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Branding header */}
      <header className="border-b bg-white dark:bg-card sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link to="/careers" className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-[#1686D9]" />
            <span className="font-black text-[#123B60] dark:text-foreground text-sm">PineXtoken Labs</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground hidden sm:block">{user?.email}</span>
            <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground" onClick={logout}>
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
          </div>
        </div>
      </header>

      <div className="p-4 lg:p-8">
      <div className="w-full space-y-4">

        {phase === "upload" && (
          <div className="max-w-2xl mx-auto space-y-4">
            <UploadDocsStep userId={user!.id} onSubmitted={() => { loadState(); }} />
          </div>
        )}

        {phase === "waiting" && (
          <div className="max-w-2xl mx-auto space-y-4">
            <WaitingStep docs={submittedDocs} userId={user!.id} onReloaded={loadState} />
          </div>
        )}

        {/* ── Offer phase ── */}
        {phase === "offer" && offer && (
          <div className="w-full max-w-5xl mx-auto flex flex-col lg:flex-row gap-5 items-start">

            {/* Left — letter */}
            <div className="flex-1 min-w-0">
              <OfferLetterView offer={offer} emp={emp} />
            </div>

            {/* Right — action panel */}
            <div className="w-full lg:w-72 shrink-0 space-y-3 lg:sticky lg:top-6">

              {/* Meta card */}
              <Card>
                <CardContent className="py-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="h-9 w-9 rounded-lg bg-blue-100 dark:bg-blue-900/30 grid place-items-center shrink-0">
                      <FileText className="h-4 w-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold leading-tight">Offer Letter</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(offer.letter_date || offer.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </p>
                    </div>
                  </div>
                  <Separator />
                  <div className="space-y-1.5">
                    {emp?.job_title && (
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Role</span>
                        <span className="font-medium">{emp.job_title}</span>
                      </div>
                    )}
                    {emp?.department && (
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Department</span>
                        <span className="font-medium">{emp.department}</span>
                      </div>
                    )}
                    {emp?.join_date && (
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Join Date</span>
                        <span className="font-medium">{new Date(emp.join_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                      </div>
                    )}
                    {(emp?.gross_salary || offer?.salary_components) && (() => {
                      // Prefer Total from salary_components, fall back to gross_salary / 12
                      const comps = (() => {
                        const src = Array.isArray(offer.salary_components)
                          ? offer.salary_components
                          : (emp?.deductions ?? null);
                        if (!src) return [];
                        if (typeof src === 'string') { try { return JSON.parse(src); } catch { return []; } }
                        return Array.isArray(src) ? src : [];
                      })();
                      const monthly = Array.isArray(offer.salary_components) || comps.length ? offerMonthlyCTC(comps) : Math.round(Number(emp?.gross_salary ?? 0) / 12);
                      if (!monthly) return null;
                      return (
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">CTC / Month</span>
                          <span className="font-medium text-emerald-600">
                            ₹{monthly.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                          </span>
                        </div>
                      );
                    })()}
                  </div>
                </CardContent>
              </Card>

              {/* Status + actions */}
              {!responded && (
                <Card className="border-blue-200 bg-blue-50/50 dark:bg-blue-950/10">
                  <CardContent className="py-4 space-y-3">
                    <p className="text-xs text-muted-foreground text-center">Read the letter carefully, then respond.</p>
                    <Button
                      className="w-full gap-2 bg-emerald-600 hover:bg-emerald-700"
                      onClick={() => respond("accepted")} disabled={submitting}
                    >
                      <CheckCircle className="h-4 w-4" />
                      {submitting ? "Submitting…" : "Accept Offer"}
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full gap-2 border-rose-300 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20"
                      onClick={() => respond("rejected")} disabled={submitting}
                    >
                      <XCircle className="h-4 w-4" />
                      {submitting ? "Submitting…" : "Decline Offer"}
                    </Button>
                  </CardContent>
                </Card>
              )}

              {responded === "accepted" && offer.status !== "approved" && (
                <Card className="border-emerald-200 bg-emerald-50 dark:bg-emerald-950/20">
                  <CardContent className="py-4 text-center space-y-2">
                    <CheckCircle className="h-7 w-7 text-emerald-500 mx-auto" />
                    <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">Offer Accepted!</p>
                    <p className="text-xs text-muted-foreground">Waiting for HR approval. You'll get dashboard access once approved.</p>
                  </CardContent>
                </Card>
              )}

              {offer.status === "approved" && (
                <Card className="border-emerald-200 bg-emerald-50 dark:bg-emerald-950/20">
                  <CardContent className="py-4 text-center space-y-2">
                    <CheckCircle className="h-7 w-7 text-emerald-500 mx-auto" />
                    <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">Approved!</p>
                    <p className="text-xs text-muted-foreground">You now have full dashboard access.</p>
                  </CardContent>
                </Card>
              )}

              {responded === "rejected" && (
                <Card className="border-rose-200 bg-rose-50 dark:bg-rose-950/20">
                  <CardContent className="py-4 text-center space-y-2">
                    <XCircle className="h-7 w-7 text-rose-500 mx-auto" />
                    <p className="text-sm font-semibold text-rose-700 dark:text-rose-400">Offer Declined</p>
                    <p className="text-xs text-muted-foreground">HR has been notified. Contact HR if you have questions.</p>
                  </CardContent>
                </Card>
              )}

              {/* Downloads — only after accepting */}
              {emp && (() => {
                return (
                  <Card>
                    <CardContent className="py-3 space-y-2">
                      <Button size="sm" variant="outline" className="w-full gap-2"
                        onClick={async (e) => {
                          const btn = e.currentTarget;
                          btn.disabled = true;
                          btn.textContent = 'Opening…';
                          try {
                            await downloadOfferLetterPDF(buildViewOfferData(offer, emp));
                          } catch {
                            toast.error('Failed. Please try again.');
                          } finally {
                            btn.disabled = false;
                            btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-3.5 w-3.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> Download PDF';
                          }
                        }}>
                        <Download className="h-3.5 w-3.5" /> Download PDF
                      </Button>
                      <Button size="sm" variant="outline" className="w-full gap-2"
                        onClick={async () => {
                          const html = await generateOfferLetterHTMLWithLogo(buildViewOfferData(offer, emp));
                          const blob = new Blob([html], { type: "text/html" });
                          const burl = URL.createObjectURL(blob);
                          const win = window.open(burl, "_blank");
                          if (win) win.addEventListener("load", () => { win.print(); URL.revokeObjectURL(burl); });
                        }}>
                        <Printer className="h-3.5 w-3.5" /> Print
                      </Button>
                    </CardContent>
                  </Card>
                );
              })()}

              <div className="text-center">
                <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground" onClick={logout}>
                  <LogOut className="h-4 w-4" /> Sign out
                </Button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
    </div>
  );
}
