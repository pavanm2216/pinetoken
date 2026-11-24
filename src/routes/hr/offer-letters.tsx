import { readOfferType, offerTypeHeading } from "@/lib/offer-type";
import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FileText, Clock, Plus, Search, MoreHorizontal, Eye, Download, ThumbsUp, ThumbsDown, FolderOpen, Loader2, CheckCircle, UserCheck, ShieldCheck, Send, Trash2, Users, Pencil } from "lucide-react";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { offerMonthlyCTC, parseOfferSalaryCSV, isOfferTotal } from "@/lib/offer-salary";
import { calculateSalary, toFlatComponents } from "@/lib/salary-calculator";
import { OfferSalaryField, OFFER_SALARY_FIELDS } from "@/components/offer-salary-field";
import { EmployeeMasterData } from "@/components/employee-master-data";
import { toast } from "sonner";
import { generateOfferLetterHTML, generateOfferLetterHTMLWithLogo, downloadOfferLetterPDF } from "@/lib/offer-letter-html";
import { getPrivateStorageUrl } from "@/lib/storage";

type OfferLetterRow = {
  id: string;
  employee_id: string;
  employee_email: string | null;
  auth_user_id: string | null;
  offer_text: string | null;
  template_url: string | null;
  sent: boolean;
  sent_at: string | null;
  sent_via: string | null;
  created_at: string;
  status: string | null;
  salary_components: { label: string; monthly: number }[] | null;
  employees: { first_name: string; last_name: string; title: string | null; job_title: string | null; department: string | null; location: string | null; address: string | null; join_date: string | null; gross_salary: number | null } | null;
};

type CandidateDoc = {
  id: string;
  doc_label: string;
  file_name: string;
  file_url: string;
  verified: boolean;
};

type OfferExperience = "fresher" | "experienced";

type SalaryComponent = { id: number; label: string; monthly: number; custom?: boolean };

type CandidateRow = {
  auth_user_id: string;
  email: string;
  name: string;
  title: string | null;
  doc_count: number;
  verified_count: number;
  submitted_at: string;
  employee_id: string | null;
  job_title: string | null;
  department: string | null;
  location: string | null;
  address: string | null;
  join_date: string | null;
};

const SUBTOTAL_LABELS = /^(base compensation|gross compensation|total|total \(ctc\))$/i;

const DEFAULT_COMPONENTS: SalaryComponent[] = [
  { id: 1, label: "Basic Salary", monthly: 0 },
  { id: 2, label: "Dearness Allowance (DA)", monthly: 0 },
  { id: 3, label: "Conveyance Allowance (CA)", monthly: 0 },
  { id: 4, label: "House Rent Allowance (HRA)", monthly: 0 },
  { id: 5, label: "Other Allowances", monthly: 0 },
  { id: 6, label: "Base Compensation", monthly: 0 },
  { id: 7, label: "Employee Provident Fund (EPF)", monthly: 0 },
  { id: 8, label: "Health Insurance", monthly: 0 },
  { id: 9, label: "Gratuity Fund", monthly: 0 },
  { id: 10, label: "Gross Compensation", monthly: 0 },
  { id: 11, label: "Employer Provident Fund", monthly: 0 },
  { id: 12, label: "Variable Pay", monthly: 0 },
  { id: 13, label: "Total", monthly: 0 },
];

export const Route = createFileRoute("/hr/offer-letters")({ component: HROfferLetters });

function OfferLetterIframe({ letter }: { letter: OfferLetterRow }) {
  const emp = letter.employees;
  const [html, setHtml] = useState('');
  useEffect(() => {
    if (!emp) { setHtml(`<pre style="padding:16px;font-family:sans-serif;">${letter.offer_text ?? 'No offer text.'}</pre>`); return; }

    (async () => {
      // Fetch fresh employee data with deductions
      let deductions: { label: string; monthly: number }[] = [];
      if (letter.employee_id) {
        const { data } = await supabase.from("employees").select("deductions, location, address, join_date, gross_salary").eq("id", letter.employee_id).single();
        if (data?.deductions) deductions = data.deductions as { label: string; monthly: number }[];
      }
      const comps = Array.isArray(letter.salary_components)
        ? letter.salary_components
        : deductions;

      const get = (kw: string) => Number(comps.find(c => new RegExp(kw, 'i').test(c.label))?.monthly) || 0;
      const fmt = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
      const fmtA = (n: number) => fmt(n * 12);
      const basic    = get('basic salary');
      const da       = get('dearness');
      const ca       = get('conveyance');
      const hra      = get('house rent');
      const other    = get('other allowance');
      const baseComp = get('base compensation');
      const epf      = get('employee provident');
      const hi       = get('health insurance');
      const grat     = get('gratuity');
      const grossComp = get('gross compensation');
      const empPf    = get('employer provident');
      const varPay   = get('variable pay');
      const total    = offerMonthlyCTC(comps);

      const joinDate = emp.join_date ?? letter.created_at.slice(0, 10);
      const letterDate = letter.created_at.slice(0, 10);
      const deadline = new Date(new Date(letterDate).getTime() + 2 * 86400000).toISOString().slice(0, 10);
      const titlePrefix = emp.title ? emp.title + ' ' : '';

      const offerData = {
        offerType: readOfferType(letter.offer_text),
        date: new Date(letterDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
        salutation: `${titlePrefix}${emp.first_name} ${emp.last_name}`,
        address: emp.address ?? '',
        candidateName: `${emp.first_name} ${emp.last_name}`,
        designation: emp.job_title ?? 'Associate', band: '5', level: '5',
        grossSalaryFigure: fmt(total * 12), grossSalaryWords: '',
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
        salaryComponents: comps,
      };
      setHtml(await generateOfferLetterHTMLWithLogo(offerData));
    })();
  }, [letter.id, letter.salary_components, letter.employees]);
  return <iframe srcDoc={html} className="w-full rounded-lg border bg-white" style={{ minHeight: '75vh' }} title="Offer Letter" />;
}

const templates = [
  { id: "OT-01", name: "Software Engineer Offer", dept: "Engineering", variables: 12, lastUsed: "2 days ago", status: "Active" },
  { id: "OT-02", name: "Senior Engineer Offer", dept: "Engineering", variables: 14, lastUsed: "1 week ago", status: "Active" },
  { id: "OT-03", name: "Design Lead Offer", dept: "Design", variables: 11, lastUsed: "3 weeks ago", status: "Active" },
  { id: "OT-04", name: "Sales Executive Offer", dept: "Sales", variables: 10, lastUsed: "Yesterday", status: "Active" },
  { id: "OT-05", name: "Internship Offer", dept: "All", variables: 8, lastUsed: "Never", status: "Draft" },
];

const statusColor: Record<string, string> = {
  Pending: "bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400",
  Sent: "bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400",
  Active: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400",
  Draft: "bg-muted text-muted-foreground",
  accepted: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400",
  approved: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400",
  rejected: "bg-rose-100 text-rose-700 dark:bg-rose-900/20 dark:text-rose-400",
  pending: "bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400",
  docs_submitted: "bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400",
};

function CandidateDocsDialog({ offer, onApproved }: { offer: OfferLetterRow; onApproved: () => void }) {
  const [open, setOpen] = useState(false);
  const [docs, setDocs] = useState<CandidateDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState<string | null>(null);
  const [approving, setApproving] = useState(false);
  const { user } = useAuth();

  const fetchDocs = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("candidate_documents")
      .select("*")
      .eq("auth_user_id", offer.auth_user_id)
      .order("created_at", { ascending: true });
    if (error) toast.error(error.message);
    else {
      try {
        setDocs(await Promise.all(((data as CandidateDoc[]) ?? []).map(async (doc) => ({
          ...doc,
          file_url: await getPrivateStorageUrl("documents", doc.file_url) ?? "",
        }))));
      } catch (signError) {
        toast.error(signError instanceof Error ? signError.message : "Unable to open candidate documents.");
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!open) return;
    const channel = supabase
      .channel(`offer-dialog-docs-${offer.id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "candidate_documents",
        filter: `auth_user_id=eq.${offer.auth_user_id}` }, () => {
        fetchDocs();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [open]);

  const verifyDoc = async (docId: string, verified: boolean) => {
    setVerifying(docId);
    const { error } = await supabase.from("candidate_documents").update({ verified }).eq("id", docId);
    if (error) toast.error(error.message);
    else setDocs((prev) => prev.map((d) => d.id === docId ? { ...d, verified } : d));
    setVerifying(null);
  };

  const approveEmployee = async () => {
    if (!offer.auth_user_id) return toast.error("No auth user linked to this offer.");
    setApproving(true);
    try {
      // Generate emp_id if not already set
      if (offer.employee_id) {
        const { data: existing } = await supabaseAdmin.from("employees").select("emp_id").eq("id", offer.employee_id).single();
        if (!existing?.emp_id) {
          const { count } = await supabaseAdmin.from("employees").select("*", { count: "exact", head: true });
          const empId = `EMP-${String((count ?? 0) + 1).padStart(4, "0")}`;
          await supabaseAdmin.from("employees").update({ emp_id: empId }).eq("id", offer.employee_id);
        }
      }
      const { error } = await supabaseAdmin
        .from("profiles")
        .update({ onboarded: true, hr_approved: true })
        .eq("id", offer.auth_user_id);
      if (error) throw new Error(error.message);
      await supabaseAdmin.from("offer_letters").update({ status: "approved" }).eq("id", offer.id);
      toast.success("Employee approved — dashboard access granted.");
      onApproved();
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Approval failed");
    } finally {
      setApproving(false);
    }
  };

  const allVerified = docs.length > 0 && docs.every((d) => d.verified);

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="h-7 text-xs gap-1"
        onClick={() => { setOpen(true); fetchDocs(); }}
      >
        <FolderOpen className="h-3.5 w-3.5" />
        View Docs
        {offer.status === "docs_submitted" && (
          <span className="ml-1 h-2 w-2 rounded-full bg-blue-500 inline-block" />
        )}
      </Button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setOpen(false)}>
          <div className="bg-background rounded-xl shadow-xl w-full max-w-xl mx-4 max-h-[85vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b">
              <div>
                <div className="font-semibold text-sm">
                  Candidate Documents — {offer.employees ? `${offer.employees.first_name} ${offer.employees.last_name}` : offer.employee_email}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">{offer.employee_email}</div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>Close</Button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {loading ? (
                <div className="py-8 text-center text-sm text-muted-foreground flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading documents…
                </div>
              ) : docs.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  No documents uploaded yet.
                </div>
              ) : (
                docs.map((doc) => (
                  <div key={doc.id} className="flex items-center gap-3 rounded-lg border px-3 py-2.5">
                    <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{doc.doc_label}</div>
                      <div className="text-xs text-muted-foreground truncate">{doc.file_name}</div>
                    </div>
                    <a href={doc.file_url} target="_blank" rel="noreferrer">
                      <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" title="Download">
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                    </a>
                    {doc.verified ? (
                      <Badge className="text-xs bg-emerald-100 text-emerald-700 shrink-0" variant="outline">
                        <ShieldCheck className="h-3 w-3 mr-1" /> Verified
                      </Badge>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs shrink-0 gap-1 border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                        disabled={verifying === doc.id}
                        onClick={() => verifyDoc(doc.id, true)}
                      >
                        {verifying === doc.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle className="h-3 w-3" />}
                        Verify
                      </Button>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="border-t px-5 py-3 flex items-center justify-between gap-3">
              <div className="text-xs text-muted-foreground">
                {docs.filter((d) => d.verified).length} / {docs.length} verified
              </div>
              <Button
                className="bg-emerald-600 hover:bg-emerald-700 gap-1.5"
                size="sm"
                disabled={!allVerified || approving || offer.status === "approved"}
                onClick={approveEmployee}
                title={!allVerified ? "Verify all documents before approving" : ""}
              >
                {approving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserCheck className="h-3.5 w-3.5" />}
                {approving ? "Approving…" : offer.status === "approved" ? "Already Approved" : "Approve Employee"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function GenerateOfferDialog({ candidate, onGenerated, autoOpen, trigger, initialOfferType }: { candidate: CandidateRow; onGenerated: () => void; autoOpen?: boolean; trigger?: React.ReactNode; initialOfferType?: OfferExperience }) {
  const [offerType, setOfferType] = useState<OfferExperience | null>(initialOfferType ?? null);
  const [open, setOpen] = useState(autoOpen ?? false);
  const [loading, setLoading] = useState(false);
  const [components, setComponents] = useState<SalaryComponent[]>(DEFAULT_COMPONENTS.map(c => ({ ...c })));
  const [calculationCTC, setCalculationCTC] = useState(0);
  const { user } = useAuth();
  const [form, setForm] = useState({
    title: candidate.title ?? "",
    jobTitle: candidate.job_title ?? "",
    department: candidate.department ?? "",
    location: candidate.location ?? "",
    address: candidate.address ?? "",
    joinDate: candidate.join_date ?? "",
    letterDate: new Date().toISOString().slice(0, 10),
    sendChannel: "email",
  });

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));
  const totalMonthly = offerMonthlyCTC(components);
  const totalAnnual = totalMonthly * 12;

  const uploadSalary = async (file: File | undefined) => {
    if (!file) return;
    try {
      const rows = parseOfferSalaryCSV(await file.text());
      setCalculationCTC(offerMonthlyCTC(rows) * 12);
      setComponents(rows.map((c,i) => ({ ...c, id: i + 1 })));
      toast.success("Salary structure imported. You can edit every row before saving.");
    } catch (error) { toast.error(error instanceof Error ? error.message : String(error)); }
  };

  const autoFillFromCTC = (annualCTC: number) => {
    if (!Number.isFinite(annualCTC) || annualCTC < 0) return;
    setCalculationCTC(annualCTC);
    if (annualCTC === 0) { setComponents(DEFAULT_COMPONENTS.map(c => ({ ...c }))); return; }
    try {
      const preview = calculateSalary({ annualCTC, state: "Telangana" });
      setComponents(toFlatComponents(preview).map((c, i) => ({ id: i + 1, ...c })));
    } catch (error) { toast.error(error instanceof Error ? error.message : String(error)); }
  };


  const addRow = () => { setComponents(c => [...c, { id: Date.now(), label: "", monthly: 0 }]); };

  // Delete: transfer deleted amount to Other Allowances (balancing component)
  const selectSalaryField = (id: number, label: string) => {
    if (label === "custom") {
      setComponents(rows => rows.map(c => c.id === id ? { ...c, custom: true } : c));
      return;
    }
    const field = OFFER_SALARY_FIELDS.find(f => f.label === label);
    const currentTotal = components.find(c => isOfferTotal(c.label));
    const annualCTC = currentTotal ? currentTotal.monthly * 12 : calculationCTC || offerMonthlyCTC(components) * 12;
    let monthly = 0;
    try {
      if (annualCTC > 0 && field) {
        const calculated = calculateSalary({ annualCTC, state: "Telangana" });
        monthly = [...calculated.components, ...calculated.employeeDeductions].find(c => c.code === field.code)?.monthly ?? 0;
      }
      setComponents(rows => rows.map(c => c.id === id ? { ...c, label, monthly, custom: false } : c));
    } catch (error) { toast.error(error instanceof Error ? error.message : String(error)); }
  };

  const removeRow = (id: number) => setComponents(prev => prev.filter(c => c.id !== id));
  const updateRow = (id: number, key: "label" | "monthly", val: string) => {
    setComponents(c => c.map(x => x.id === id ? { ...x, [key]: key === "monthly" ? (val === "" ? 0 : parseFloat(val) || 0) : val } : x));
  };

  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState(false);

  const buildEmployeeData = () => ({
    first_name: candidate.name.split(" ")[0] ?? candidate.name,
    last_name: candidate.name.split(" ").slice(1).join(" ") || "",
    job_title: form.jobTitle || null,
    department: form.department || null,
    location: form.location || null,
    address: form.address || null,
    join_date: form.joinDate || null,
    gross_salary: totalMonthly || null,
    deductions: components,
  });

  const buildOfferData = () => {
    const emp = buildEmployeeData();
    const fmt = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 0 });
    const fmtA = (n: number) => fmt(n * 12);
    const get = (kw: string) => Number(components.find(c => new RegExp(kw, 'i').test(c.label))?.monthly) || 0;

    const basic     = get('basic salary');
    const da        = get('dearness');
    const ca        = get('conveyance');
    const hra       = get('house rent');
    const other     = get('other allowance');
    const baseComp  = get('base compensation');
    const epf       = get('employee provident');
    const hi        = get('health insurance');
    const grat      = get('gratuity');
    const grossComp = get('gross compensation');
    const empPf     = get('employer provident');
    const varPay    = get('variable pay');
    const total     = offerMonthlyCTC(components);

    const letterDate = form.letterDate || new Date().toISOString().slice(0, 10);
    const joinDate   = form.joinDate || letterDate;
    const deadline   = new Date(new Date(letterDate).getTime() + 2 * 86400000).toISOString().slice(0, 10);
    return {
      date: new Date(letterDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }),
      salutation: `${emp.first_name} ${emp.last_name}`,
      address: emp.address ?? "",
      candidateName: `${emp.first_name} ${emp.last_name}`,
      offerType: offerType ?? "fresher",
      designation: emp.job_title ?? "Associate", band: "5", level: "5",
      grossSalaryFigure: fmt(total * 12), grossSalaryWords: "",
      joiningDate: new Date(joinDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }),
      joiningOffice: emp.location ?? "Hyderabad",
      acceptanceDeadline: new Date(deadline).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }),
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
      additionalBenefit: "NA",
      salaryComponents: components.map(c => ({ label: c.label, monthly: Number(c.monthly) || 0 })),
    };
  };

  const handlePreview = async () => {
    setPreviewing(true);
    setPreviewHtml(await generateOfferLetterHTMLWithLogo(buildOfferData()));
    setPreviewing(false);
  };

  const handleGenerate = async () => {
    setLoading(true);
    try {
      // 1. Update employee record
      if (candidate.employee_id) {
        const { error, data } = await supabaseAdmin.from("employees").update({
          title: form.title || null,
          job_title: form.jobTitle,
          department: form.department,
          location: form.location,
          address: form.address,
          join_date: form.joinDate || null,
        }).eq("id", candidate.employee_id).select();
        if (error) throw new Error(`Employee update failed: ${error.message}`);
        console.log('[offer] employee updated:', data);
      }

      // 2. Generate offer text from template
      const empData = buildEmployeeData();
      const offerText = `${offerTypeHeading(offerType ?? "fresher")}\n\nDear ${empData.first_name} ${empData.last_name},\n\nWe are pleased to offer you the position of ${empData.job_title || "Employee"} at PineXtoken Labs Private Limited, effective ${empData.join_date ? new Date(empData.join_date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "[Join Date]"}. Your CTC will be ₹${totalMonthly.toLocaleString("en-IN", { maximumFractionDigits: 0 })}/month (₹${totalAnnual.toLocaleString("en-IN", { maximumFractionDigits: 0 })}/annum).\n\nPlease review the full offer letter and accept or reject it at your earliest convenience.\n\nWarm regards,\nHuman Resources\nPineXtoken Labs Private Limited`;

      // 3. Insert offer letter
      const { error: olError } = await supabaseAdmin.from("offer_letters").insert({
        employee_id: candidate.employee_id,
        auth_user_id: candidate.auth_user_id,
        employee_email: candidate.email,
        offer_text: offerText,
        salary_components: components.map(c => ({ label: c.label, monthly: Number(c.monthly) || 0 })),
        sent: true,
        sent_at: new Date().toISOString(),
        sent_via: form.sendChannel,
        status: "pending",
      });
      if (olError) throw new Error(olError.message);

      // 4. Sync candidate_applications status to "Offer Extended"
      await supabaseAdmin
        .from("candidate_applications")
        .update({ status: "Offer Extended" })
        .eq("candidate_id", candidate.auth_user_id)
        .not("status", "in", '("Hired","Rejected","Withdrawn")');

      toast.success(`Offer letter generated and sent to ${candidate.name}`);
      onGenerated();
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to generate offer");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div onClick={() => { setOfferType(initialOfferType ?? null); setOpen(true); }}>
        {trigger ?? (
          <Button size="sm" className="h-7 text-xs gap-1 bg-fuchsia-600 hover:bg-fuchsia-700">
            <Send className="h-3.5 w-3.5" /> Generate Offer
          </Button>
        )}
      </div>

      {open && !offerType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="offer-type-title" className="bg-background rounded-xl shadow-xl w-full max-w-md mx-4 p-5 space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between"><h2 id="offer-type-title" className="font-semibold">Generate Offer Letter</h2><Button variant="ghost" size="sm" onClick={() => setOpen(false)}>Close</Button></div>
            <p className="text-sm text-muted-foreground">Select the candidate type for {candidate.name}.</p>
            <div className="grid grid-cols-2 gap-3"><Button variant="outline" className="h-20" onClick={() => setOfferType("fresher")}>Fresher</Button><Button variant="outline" className="h-20" onClick={() => setOfferType("experienced")}>Experienced</Button></div>
          </div>
        </div>
      )}
      {open && offerType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setOpen(false)}>
          <div className="bg-background rounded-xl shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b">
              <div>
                <div className="font-semibold text-sm">Generate {offerType === "fresher" ? "Fresher" : "Experienced"} Offer Letter — {candidate.name}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{candidate.email}</div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>Close</Button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="space-y-1.5"><Label className="text-xs">Candidate Type</Label><Select value={offerType ?? ""} onValueChange={value => setOfferType(value as OfferExperience)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="fresher">Fresher</SelectItem><SelectItem value="experienced">Experienced</SelectItem></SelectContent></Select></div>
              {/* Job Details */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Title</Label>
                  <Select value={form.title} onValueChange={v => set("title", v)}>
                    <SelectTrigger><SelectValue placeholder="Select title" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Mr.">Mr.</SelectItem>
                      <SelectItem value="Ms.">Ms.</SelectItem>
                      <SelectItem value="Mrs.">Mrs.</SelectItem>
                      <SelectItem value="Dr.">Dr.</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Job Title</Label><Input value={form.jobTitle} onChange={e => set("jobTitle", e.target.value)} placeholder="e.g. Associate Software Engineer" /></div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Department</Label>
                  <Select value={form.department} onValueChange={v => set("department", v)}>
                    <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
                    <SelectContent>{["Engineering","Sales","Marketing","Design","People Ops","Finance","HR","Operations","Product","Legal","IT"].map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Location</Label><Input value={form.location} onChange={e => set("location", e.target.value)} placeholder="e.g. Hyderabad" /></div>
                <div className="space-y-1.5"><Label className="text-xs">Join Date</Label><Input type="date" value={form.joinDate} onChange={e => set("joinDate", e.target.value)} /></div>
                <div className="space-y-1.5"><Label className="text-xs">Letter Date</Label><Input type="date" value={form.letterDate} onChange={e => set("letterDate", e.target.value)} /></div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Send Via</Label>
                  <Select value={form.sendChannel} onValueChange={v => set("sendChannel", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="whatsapp">WhatsApp</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5"><Label className="text-xs">Address</Label><Textarea rows={2} value={form.address} onChange={e => set("address", e.target.value)} placeholder="House No, Street, City, State, PIN" /></div>

              <Separator />

              {/* CTC Auto-fill */}
              <div className="flex items-end gap-3">
                <div className="flex-1 space-y-1.5">
                  <Label className="text-xs font-semibold">Annual CTC (₹)</Label>
                  <Input
                    type="number"
                    min="0"
                    placeholder="e.g. 450000"
                    onChange={e => autoFillFromCTC(Number(e.target.value))}
                  />
                </div>
                <div className="text-xs text-muted-foreground pb-2">Values update automatically as you enter annual CTC</div>
              </div>

              {/* Salary Components */}
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">Salary Components</Label>
                <div className="flex gap-2"><label className="inline-flex items-center rounded-md border px-3 py-1 text-xs cursor-pointer">Upload salary CSV<input className="sr-only" type="file" accept=".csv,text/csv" onChange={e => { void uploadSalary(e.target.files?.[0]); e.target.value = ""; }} /></label><Button variant="outline" size="sm" onClick={addRow}><Plus className="h-3 w-3 mr-1" />Add Row</Button></div>
              </div>
              <p className="text-xs text-muted-foreground">CSV headers: Particulars, Monthly, Annual. Choose a component to fill its calculated value, or select Custom Component to enter a name. Health Insurance and Variable Pay can be entered manually. Only selected non-zero rows appear in the letter.</p>
              <div className="rounded-lg border overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-muted/50 border-b">
                      <th className="text-left px-3 py-2 font-medium">Particulars</th>
                      <th className="text-right px-3 py-2 font-medium">Per Month (₹)</th>
                      <th className="text-right px-3 py-2 font-medium">Per Annum (₹)</th>
                      <th className="w-8" />
                    </tr>
                  </thead>
                  <tbody>
                    {components.map(c => {
                        const isSubtotal = SUBTOTAL_LABELS.test(c.label);
                        return (
                          <tr key={c.id} className={`border-t ${isSubtotal ? "bg-muted/40 font-semibold" : ""}`}>
                            <td className="px-3 py-1.5"><OfferSalaryField label={c.label} custom={c.custom} usedLabels={components.filter(x => x.id !== c.id).map(x => x.label)} onSelect={label => selectSalaryField(c.id, label)} onNameChange={label => updateRow(c.id, "label", label)} /></td>
                            <td className="px-3 py-1.5"><Input className="h-8 text-sm text-right" type="number" min="0" value={c.monthly === 0 ? "" : Math.round(c.monthly)} placeholder="0" onChange={e => updateRow(c.id, "monthly", e.target.value)} /></td>
                            <td className="px-3 py-1.5"><Input aria-label={`${c.label} annual amount`} className="h-8 text-sm text-right" type="number" min="0" value={Math.round(c.monthly * 12) || ""} placeholder="0" onChange={e => updateRow(c.id, "monthly", String(Number(e.target.value) / 12))} /></td>
                            <td className="px-2 py-1.5"><Button variant="ghost" size="icon" className="h-7 w-7 text-rose-500" onClick={() => removeRow(c.id)}><Trash2 className="h-3.5 w-3.5" /></Button></td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="border-t px-5 py-3 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button variant="outline" className="gap-1.5" disabled={previewing} onClick={handlePreview}>
                {previewing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Eye className="h-3.5 w-3.5" />}
                Preview
              </Button>
              <Button className="bg-fuchsia-600 hover:bg-fuchsia-700 gap-1.5" disabled={loading} onClick={handleGenerate}>
                {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                {loading ? "Generating…" : "Generate & Send"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Preview modal */}
      {previewHtml && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60" onClick={() => setPreviewHtml(null)}>
          <div className="bg-background rounded-xl shadow-2xl w-full max-w-4xl mx-4 max-h-[92vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b">
              <div className="font-semibold text-sm">Offer Letter Preview — {candidate.name}</div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="gap-1.5 h-8"
                  onClick={() => downloadOfferLetterPDF(buildOfferData())}>
                  <Download className="h-3.5 w-3.5" /> Download PDF
                </Button>
                <Button size="sm" variant="ghost" className="h-8" onClick={() => setPreviewHtml(null)}>Close</Button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-4 bg-muted/30">
              <iframe srcDoc={previewHtml} className="w-full rounded-lg border bg-white" style={{ minHeight: "75vh" }} title="Offer Letter Preview" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function CandidatesTab({ onOfferGenerated }: { onOfferGenerated: () => void }) {
  const [candidates, setCandidates] = useState<CandidateRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [viewDocs, setViewDocs] = useState<CandidateRow | null>(null);
  const [docs, setDocs] = useState<CandidateDoc[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [verifying, setVerifying] = useState<string | null>(null);

  const fetchCandidates = async () => {
    setLoading(true);
    // Get all auth_user_ids that have uploaded docs
    const { data: docRows, error } = await supabase
      .from("candidate_documents")
      .select("auth_user_id, created_at, verified")
      .order("created_at", { ascending: false });
    if (error) { toast.error(error.message); setLoading(false); return; }

    // Get auth_user_ids that already have an offer letter
    const { data: offerRows } = await supabase
      .from("offer_letters")
      .select("auth_user_id");
    const offerUserIds = new Set((offerRows ?? []).map((o: { auth_user_id: string | null }) => o.auth_user_id).filter(Boolean));

    // Group docs by auth_user_id, exclude those with offer letters
    const grouped: Record<string, { count: number; verified: number; submitted_at: string }> = {};
    for (const row of (docRows ?? [])) {
      if (offerUserIds.has(row.auth_user_id)) continue;
      if (!grouped[row.auth_user_id]) grouped[row.auth_user_id] = { count: 0, verified: 0, submitted_at: row.created_at };
      grouped[row.auth_user_id].count++;
      if (row.verified) grouped[row.auth_user_id].verified++;
    }

    if (Object.keys(grouped).length === 0) { setCandidates([]); setLoading(false); return; }

    // Fetch employee records for these users
    const { data: empRows } = await supabase
      .from("employees")
      .select("id, auth_user_id, email, first_name, last_name, title, job_title, department, location, address, join_date")
      .in("auth_user_id", Object.keys(grouped));

    const empMap: Record<string, typeof empRows extends (infer T)[] | null ? T : never> = {};
    for (const e of (empRows ?? [])) empMap[(e as { auth_user_id: string }).auth_user_id] = e;

    const rows: CandidateRow[] = Object.entries(grouped).map(([uid, g]) => {
      const emp = empMap[uid] as { id: string; email: string; first_name: string; last_name: string; title: string | null; job_title: string | null; department: string | null; location: string | null; address: string | null; join_date: string | null } | undefined;
      return {
        auth_user_id: uid,
        email: emp?.email ?? uid,
        name: emp ? `${emp.first_name} ${emp.last_name}` : uid,
        title: emp?.title ?? null,
        doc_count: g.count,
        verified_count: g.verified,
        submitted_at: g.submitted_at,
        employee_id: emp?.id ?? null,
        job_title: emp?.job_title ?? null,
        department: emp?.department ?? null,
        location: emp?.location ?? null,
        address: emp?.address ?? null,
        join_date: emp?.join_date ?? null,
      };
    });
    setCandidates(rows);
    setLoading(false);
  };

  useEffect(() => { fetchCandidates(); }, []);

  useEffect(() => {
    const channel = supabase
      .channel("offer-docs-realtime")
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "candidate_documents" }, () => {
        fetchCandidates();
        // also refresh open docs panel
        if (viewDocs) {
          supabase
            .from("candidate_documents")
            .select("*")
            .eq("auth_user_id", viewDocs.auth_user_id)
            .order("created_at", { ascending: true })
            .then(({ data }) => { if (data) setDocs(data as CandidateDoc[]); });
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [viewDocs]);

  const [generateFor, setGenerateFor] = useState<CandidateRow | null>(null);

  const openDocs = async (c: CandidateRow) => {
    setViewDocs(c);
    setDocsLoading(true);
    const { data, error } = await supabase
      .from("candidate_documents")
      .select("*")
      .eq("auth_user_id", c.auth_user_id)
      .order("created_at", { ascending: true });
    if (error) toast.error(error.message);
    else {
      try {
        setDocs(await Promise.all(((data as CandidateDoc[]) ?? []).map(async (doc) => ({
          ...doc,
          file_url: await getPrivateStorageUrl("documents", doc.file_url) ?? "",
        }))));
      } catch (signError) {
        toast.error(signError instanceof Error ? signError.message : "Unable to open candidate documents.");
      }
    }
    setDocsLoading(false);
  };

  const verifyDoc = async (docId: string, verified: boolean) => {
    setVerifying(docId);
    const { error } = await supabase.from("candidate_documents").update({ verified }).eq("id", docId);
    if (error) toast.error(error.message);
    else {
      setDocs(prev => prev.map(d => d.id === docId ? { ...d, verified } : d));
      setCandidates(prev => prev.map(c => c.auth_user_id === viewDocs?.auth_user_id
        ? { ...c, verified_count: c.verified_count + (verified ? 1 : -1) } : c));
    }
    setVerifying(null);
  };

  const filtered = candidates.filter(c =>
    c.name.toLowerCase().includes(q.toLowerCase()) ||
    c.email.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search candidates…" className="pl-9 h-9" value={q} onChange={e => setQ(e.target.value)} />
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {loading ? (
            <div className="py-10 text-center text-sm text-muted-foreground flex items-center justify-center gap-2"><Loader2 className="h-4 w-4 animate-spin" />Loading…</div>
          ) : filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">No candidates waiting for offer letters.</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/30">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Candidate</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Docs</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Submitted</th>
                  <th className="px-4 py-3 text-xs font-semibold text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(c => (
                  <tr key={c.auth_user_id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-medium">{c.name}</div>
                      <div className="text-xs text-muted-foreground">{c.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className={`text-xs ${
                          c.verified_count === c.doc_count ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                        }`}>
                          {c.verified_count}/{c.doc_count} verified
                        </Badge>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{c.submitted_at.slice(0, 10)}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1.5 items-center">
                        <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => openDocs(c)}>
                          <FolderOpen className="h-3.5 w-3.5" /> View Docs
                        </Button>
                        <GenerateOfferDialog
                          candidate={c}
                          onGenerated={() => { fetchCandidates(); onOfferGenerated(); }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {/* Docs viewer modal */}
      {viewDocs && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setViewDocs(null)}>
          <div className="bg-background rounded-xl shadow-xl w-full max-w-xl mx-4 max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b">
              <div>
                <div className="font-semibold text-sm">Documents — {viewDocs.name}</div>
                <div className="text-xs text-muted-foreground">{viewDocs.email}</div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setViewDocs(null)}>Close</Button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {docsLoading ? (
                <div className="py-8 text-center text-sm text-muted-foreground flex items-center justify-center gap-2"><Loader2 className="h-4 w-4 animate-spin" />Loading…</div>
              ) : docs.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">No documents found.</div>
              ) : docs.map(doc => (
                <div key={doc.id} className="flex items-center gap-3 rounded-lg border px-3 py-2.5">
                  <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{doc.doc_label}</div>
                    <div className="text-xs text-muted-foreground truncate">{doc.file_name}</div>
                  </div>
                  <a href={doc.file_url} target="_blank" rel="noreferrer">
                    <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0"><Download className="h-3.5 w-3.5" /></Button>
                  </a>
                  {doc.verified ? (
                    <Badge className="text-xs bg-emerald-100 text-emerald-700 shrink-0" variant="outline">
                      <ShieldCheck className="h-3 w-3 mr-1" />Verified
                    </Badge>
                  ) : (
                    <Button size="sm" variant="outline"
                      className="h-7 text-xs shrink-0 gap-1 border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                      disabled={verifying === doc.id}
                      onClick={() => verifyDoc(doc.id, true)}>
                      {verifying === doc.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle className="h-3 w-3" />}
                      Verify
                    </Button>
                  )}
                </div>
              ))}
            </div>
            <div className="border-t px-5 py-3 flex items-center justify-between gap-3">
              <div className="text-xs text-muted-foreground">
                {docs.filter(d => d.verified).length} / {docs.length} verified
              </div>
              {docs.length > 0 && docs.every(d => d.verified) && viewDocs && (
                <Button
                  size="sm"
                  className="bg-fuchsia-600 hover:bg-fuchsia-700 gap-1.5 h-7 text-xs"
                  onClick={() => { setViewDocs(null); setGenerateFor(viewDocs); }}
                >
                  <Send className="h-3.5 w-3.5" /> Generate Offer Letter
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {generateFor && (
        <GenerateOfferDialog
          candidate={generateFor}
          onGenerated={() => { setGenerateFor(null); fetchCandidates(); onOfferGenerated(); }}
          autoOpen
        />
      )}
    </>
  );
}


function EditOfferDialog({ offer, onSaved }: { offer: OfferLetterRow; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const emp = offer.employees;

  const [components, setComponents] = useState<SalaryComponent[]>(DEFAULT_COMPONENTS.map(c => ({ ...c })));
  const [calculationCTC, setCalculationCTC] = useState(0);
  const [form, setForm] = useState({
    title: emp?.title ?? "",
    jobTitle: emp?.job_title ?? "",
    department: emp?.department ?? "",
    location: emp?.location ?? "",
    address: emp?.address ?? "",
    joinDate: emp?.join_date ? emp.join_date.slice(0, 10) : "",
    letterDate: offer.created_at.slice(0, 10),
  });

  // Re-initialize when dialog opens — fetch fresh employee data including deductions
  useEffect(() => {
    if (!open) return;
    setInitializing(true);
    (async () => {
      if (offer.employee_id) {
        const { data } = await supabase
          .from("employees")
          .select("title, job_title, department, location, address, join_date, deductions")
          .eq("id", offer.employee_id)
          .single();
        if (data) {
          setForm(f => ({
            ...f,
            title: (data as any).title ?? f.title,
            jobTitle: data.job_title ?? f.jobTitle,
            department: data.department ?? f.department,
            location: data.location ?? f.location,
            address: data.address ?? f.address,
            joinDate: data.join_date ? data.join_date.slice(0, 10) : f.joinDate,
          }));
          const deductions = data.deductions as { label: string; monthly: number }[] | null;
          // Prefer salary_components on offer, else employee deductions
          const src = Array.isArray(offer.salary_components)
            ? offer.salary_components
            : (deductions && deductions.length > 0 ? deductions : null);
          if (src) {
            setCalculationCTC(offerMonthlyCTC(src) * 12);
            setComponents(src.map((c, i) => ({ id: i + 1, label: c.label, monthly: Number(c.monthly) || 0 })));
            setInitializing(false);
            return;
          }
        }
      } else if (Array.isArray(offer.salary_components)) {
        setCalculationCTC(offerMonthlyCTC(offer.salary_components) * 12);
        setComponents(offer.salary_components.map((c, i) => ({ id: i + 1, label: c.label, monthly: Number(c.monthly) || 0 })));
        setInitializing(false);
        return;
      }
      setComponents(DEFAULT_COMPONENTS.map(c => ({ ...c })));
      setInitializing(false);
    })();
  }, [open]);

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));
  const totalMonthly = offerMonthlyCTC(components);

  const updateRow = (id: number, key: "label" | "monthly", val: string) => {
    setComponents(c => c.map(x => x.id === id ? { ...x, [key]: key === "monthly" ? (val === "" ? 0 : parseFloat(val) || 0) : val } : x));
  };
  const addRow = () => { setComponents(c => [...c, { id: Date.now(), label: "", monthly: 0 }]); };

  const uploadSalary = async (file: File | undefined) => {
    if (!file) return;
    try {
      const rows = parseOfferSalaryCSV(await file.text());
      setCalculationCTC(offerMonthlyCTC(rows) * 12);
      setComponents(rows.map((c,i) => ({ ...c, id: i + 1 })));
      toast.success("Salary structure imported. You can edit every row before saving.");
    } catch (error) { toast.error(error instanceof Error ? error.message : String(error)); }
  };

  const autoFillFromCTC = (annualCTC: number) => {
    if (!Number.isFinite(annualCTC) || annualCTC < 0) return;
    setCalculationCTC(annualCTC);
    if (annualCTC === 0) { setComponents(DEFAULT_COMPONENTS.map(c => ({ ...c }))); return; }
    try {
      const preview = calculateSalary({ annualCTC, state: "Telangana" });
      setComponents(toFlatComponents(preview).map((c, i) => ({ id: i + 1, ...c })));
    } catch (error) { toast.error(error instanceof Error ? error.message : String(error)); }
  };

  const selectSalaryField = (id: number, label: string) => {
    if (label === "custom") {
      setComponents(rows => rows.map(c => c.id === id ? { ...c, custom: true } : c));
      return;
    }
    const field = OFFER_SALARY_FIELDS.find(f => f.label === label);
    const currentTotal = components.find(c => isOfferTotal(c.label));
    const annualCTC = currentTotal ? currentTotal.monthly * 12 : calculationCTC || offerMonthlyCTC(components) * 12;
    let monthly = 0;
    try {
      if (annualCTC > 0 && field) {
        const calculated = calculateSalary({ annualCTC, state: "Telangana" });
        monthly = [...calculated.components, ...calculated.employeeDeductions].find(c => c.code === field.code)?.monthly ?? 0;
      }
      setComponents(rows => rows.map(c => c.id === id ? { ...c, label, monthly, custom: false } : c));
    } catch (error) { toast.error(error instanceof Error ? error.message : String(error)); }
  };

  const removeRow = (id: number) => setComponents(prev => prev.filter(c => c.id !== id));

  const handleSave = async () => {
    setLoading(true);
    try {
      const { error: olErr } = await supabaseAdmin.from("offer_letters").update({
        salary_components: components.map(c => ({ label: c.label, monthly: Number(c.monthly) || 0 })),
      }).eq("id", offer.id);
      if (olErr) throw new Error(olErr.message);

      if (offer.employee_id) {
        const { error: empErr } = await supabaseAdmin.from("employees").update({
          title: form.title || null,
          job_title: form.jobTitle || null,
          department: form.department || null,
          location: form.location || null,
          address: form.address || null,
          join_date: form.joinDate || null,
        }).eq("id", offer.employee_id);
        if (empErr) throw new Error(empErr.message);
      }

      toast.success("Offer letter updated.");
      onSaved();
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => setOpen(true)}>
        <Pencil className="h-3.5 w-3.5" /> Edit
      </Button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setOpen(false)}>
          <div className="bg-background rounded-xl shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b">
              <div>
                <div className="font-semibold text-sm">Edit Offer Letter — {emp ? `${emp.first_name} ${emp.last_name}` : offer.employee_email}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{offer.employee_email}</div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>Close</Button>
            </div>

            {initializing ? (
              <div className="flex-1 flex items-center justify-center gap-2 text-sm text-muted-foreground py-16">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading details…
              </div>
            ) : (
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Title</Label>
                  <Select value={form.title} onValueChange={v => set("title", v)}>
                    <SelectTrigger><SelectValue placeholder="Select title" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Mr.">Mr.</SelectItem>
                      <SelectItem value="Ms.">Ms.</SelectItem>
                      <SelectItem value="Mrs.">Mrs.</SelectItem>
                      <SelectItem value="Dr.">Dr.</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Job Title</Label><Input value={form.jobTitle} onChange={e => set("jobTitle", e.target.value)} /></div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Department</Label>
                  <Select value={form.department} onValueChange={v => set("department", v)}>
                    <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
                    <SelectContent>{["Engineering","Sales","Marketing","Design","People Ops","Finance","HR","Operations","Product","Legal","IT"].map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label className="text-xs">Location</Label><Input value={form.location} onChange={e => set("location", e.target.value)} /></div>
                <div className="space-y-1.5"><Label className="text-xs">Join Date</Label><Input type="date" value={form.joinDate} onChange={e => set("joinDate", e.target.value)} /></div>
              </div>
              <div className="space-y-1.5"><Label className="text-xs">Address</Label><Textarea rows={2} value={form.address} onChange={e => set("address", e.target.value)} /></div>

              <Separator />

              <div className="flex items-end gap-3">
                <div className="flex-1 space-y-1.5">
                  <Label className="text-xs font-semibold">Annual CTC (₹) — Auto-fill</Label>
                  <Input type="number" min="0" placeholder="e.g. 450000"
                    onChange={e => autoFillFromCTC(Number(e.target.value))} />
                </div>
                <p className="text-xs text-muted-foreground">Salary values update automatically. Review the breakup before issuing the offer.</p>
              </div>

              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">Salary Components</Label>
                <div className="flex gap-2"><label className="inline-flex items-center rounded-md border px-3 py-1 text-xs cursor-pointer">Upload salary CSV<input className="sr-only" type="file" accept=".csv,text/csv" onChange={e => { void uploadSalary(e.target.files?.[0]); e.target.value = ""; }} /></label><Button variant="outline" size="sm" onClick={addRow}><Plus className="h-3 w-3 mr-1" />Add Row</Button></div>
              </div>
              <p className="text-xs text-muted-foreground">CSV headers: Particulars, Monthly, Annual. Choose a component to fill its calculated value, or select Custom Component to enter a name. Health Insurance and Variable Pay can be entered manually. Only selected non-zero rows appear in the letter.</p>
              <div className="rounded-lg border overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-muted/50 border-b">
                      <th className="text-left px-3 py-2 font-medium">Particulars</th>
                      <th className="text-right px-3 py-2 font-medium">Per Month (₹)</th>
                      <th className="text-right px-3 py-2 font-medium">Per Annum (₹)</th>
                      <th className="w-8" />
                    </tr>
                  </thead>
                  <tbody>
                    {components.map(c => {
                      const isSubtotal = SUBTOTAL_LABELS.test(c.label);
                      return (
                        <tr key={c.id} className={`border-t ${isSubtotal ? "bg-muted/40 font-semibold" : ""}`}>
                          <td className="px-3 py-1.5"><OfferSalaryField label={c.label} custom={c.custom} usedLabels={components.filter(x => x.id !== c.id).map(x => x.label)} onSelect={label => selectSalaryField(c.id, label)} onNameChange={label => updateRow(c.id, "label", label)} /></td>
                          <td className="px-3 py-1.5"><Input className="h-8 text-sm text-right" type="number" min="0" value={c.monthly === 0 ? "" : Math.round(c.monthly)} placeholder="0" onChange={e => updateRow(c.id, "monthly", e.target.value)} /></td>
                          <td className="px-3 py-1.5"><Input aria-label={`${c.label} annual amount`} className="h-8 text-sm text-right" type="number" min="0" value={Math.round(c.monthly * 12) || ""} placeholder="0" onChange={e => updateRow(c.id, "monthly", String(Number(e.target.value) / 12))} /></td>
                          <td className="px-2 py-1.5"><Button variant="ghost" size="icon" className="h-7 w-7 text-rose-500" onClick={() => removeRow(c.id)}><Trash2 className="h-3.5 w-3.5" /></Button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            )}

            <div className="border-t px-5 py-3 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button className="bg-fuchsia-600 hover:bg-fuchsia-700 gap-1.5" disabled={loading || initializing} onClick={handleSave}>
                {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                {loading ? "Saving…" : "Save Changes"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function HROfferLetters() {
  const [search, setSearch] = useState("");
  const [letters, setLetters] = useState<OfferLetterRow[]>([]);
  const [loadingLetters, setLoadingLetters] = useState(true);
  const [viewLetter, setViewLetter] = useState<OfferLetterRow | null>(null);
  const [empPickOpen, setEmpPickOpen] = useState(false);
  const [generationType, setGenerationType] = useState<OfferExperience>("fresher");
  const [allEmps, setAllEmps] = useState<CandidateRow[]>([]);
  const [empSearch, setEmpSearch] = useState("");
  const [selectedEmp, setSelectedEmp] = useState<CandidateRow | null>(null);

  const fetchLetters = async () => {
    setLoadingLetters(true);
    const { data, error } = await supabase.from("offer_letters").select("id, employee_id, employee_email, auth_user_id, offer_text, template_url, sent, sent_at, sent_via, created_at, status, salary_components").order("created_at", { ascending: false });
    if (error) { toast.error(error.message); setLoadingLetters(false); return; }

    const { data: allEmps } = await supabase.from("employees").select("id, auth_user_id, email, first_name, last_name, title, job_title, department, location, address, join_date, gross_salary");
    const { data: allCandidates } = await supabase.from("candidate_users").select("id, email, name");

    type EmpInfo = { first_name: string; last_name: string; title: string | null; job_title: string | null; department: string | null };
    const byId: Record<string, EmpInfo> = {};
    const byAuthId: Record<string, EmpInfo> = {};
    const byEmail: Record<string, EmpInfo> = {};
    for (const e of (allEmps ?? [])) {
      const emp = e as { id: string; auth_user_id: string | null; email: string | null; first_name: string; last_name: string; title: string | null; job_title: string | null; department: string | null };
      byId[emp.id] = emp;
      if (emp.auth_user_id) byAuthId[emp.auth_user_id] = emp;
      if (emp.email) byEmail[emp.email.toLowerCase()] = emp;
    }
    const byCandidateId: Record<string, EmpInfo> = {};
    const byCandidateEmail: Record<string, EmpInfo> = {};
    for (const c of (allCandidates ?? [])) {
      const cu = c as { id: string; email: string; name: string };
      const parts = cu.name.trim().split(" ");
      const info: EmpInfo = { first_name: parts[0] ?? cu.name, last_name: parts.slice(1).join(" ") || "", title: null, job_title: null, department: null };
      byCandidateId[cu.id] = info;
      byCandidateEmail[cu.email.toLowerCase()] = info;
    }

    const rows = ((data ?? []) as OfferLetterRow[]).map((o) => ({
      ...o,
      employees:
        (o.employee_id ? byId[o.employee_id] : null) ??
        (o.auth_user_id ? byAuthId[o.auth_user_id] : null) ??
        (o.auth_user_id ? byCandidateId[o.auth_user_id] : null) ??
        (o.employee_email ? byEmail[o.employee_email.toLowerCase()] : null) ??
        (o.employee_email ? byCandidateEmail[o.employee_email.toLowerCase()] : null) ??
        null,
    }));
    setLetters(rows as OfferLetterRow[]);
    setLoadingLetters(false);
  };

  useEffect(() => { fetchLetters(); }, []);

  const openEmpPicker = async () => {
    setSelectedEmp(null);
    setEmpPickOpen(true);
    const [{ data: emps }, { data: offerRows }] = await Promise.all([
      supabase.from("employees").select("id, auth_user_id, email, first_name, last_name, title, job_title, department, location, address, join_date").order("first_name"),
      supabase.from("offer_letters").select("employee_id, auth_user_id"),
    ]);
    const offerEmpIds = new Set((offerRows ?? []).map((o: any) => o.employee_id).filter(Boolean));
    const offerAuthIds = new Set((offerRows ?? []).map((o: any) => o.auth_user_id).filter(Boolean));
    setAllEmps((emps ?? []).filter((e: any) =>
      !offerEmpIds.has(e.id) && !offerAuthIds.has(e.auth_user_id)
    ).map((e: any) => ({
      auth_user_id: e.auth_user_id ?? e.id,
      email: e.email ?? "",
      name: `${e.first_name} ${e.last_name}`,
      title: e.title ?? null,
      doc_count: 0, verified_count: 0,
      submitted_at: new Date().toISOString(),
      employee_id: e.id,
      job_title: e.job_title ?? null,
      department: e.department ?? null,
      location: e.location ?? null,
      address: e.address ?? null,
      join_date: e.join_date ?? null,
    })));
  };

  const totalAccepted = letters.filter((l) => l.status === "accepted" || l.status === "approved" || l.status === "docs_submitted").length;
  const totalRejected = letters.filter((l) => l.status === "rejected").length;

  const filtered = letters.filter((l) => {
    const name = l.employees ? `${l.employees.first_name} ${l.employees.last_name}` : l.employee_email ?? "";
    return name.toLowerCase().includes(search.toLowerCase()) ||
      (l.employee_email ?? "").toLowerCase().includes(search.toLowerCase());
  });

  return (
    <PortalShell
      role="hr"
      title="Offer Letters"
      subtitle="Generate, send, and track offer letters"
      actions={
        <div className="flex gap-2">
          <DropdownMenu><DropdownMenuTrigger asChild><Button size="sm"><Plus className="h-4 w-4 mr-1.5" />Generate Offer Letter</Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onSelect={() => { setGenerationType("fresher"); void openEmpPicker(); }}>Fresher</DropdownMenuItem><DropdownMenuItem onSelect={() => { setGenerationType("experienced"); void openEmpPicker(); }}>Experienced</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
        </div>
      }
    >
      <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
        <StatCard label="Total Letters" value={String(letters.length)} icon={FileText} color="bg-fuchsia-100 text-fuchsia-600 dark:bg-fuchsia-900/30 dark:text-fuchsia-400" />
        <StatCard label="Accepted" value={String(totalAccepted)} tone="up" icon={ThumbsUp} color="bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400" />
        <StatCard label="Rejected" value={String(totalRejected)} tone="down" icon={ThumbsDown} color="bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400" />
        <StatCard label="Awaiting Response" value={String(letters.filter(l => !l.status || l.status === "pending").length)} icon={Clock} color="bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400" />
      </div>

      <Tabs defaultValue="candidates">
        <TabsList>
          <TabsTrigger value="candidates"><Users className="h-3.5 w-3.5 mr-1.5" />Candidates</TabsTrigger>
          <TabsTrigger value="tracking">Offer Tracking</TabsTrigger>
        </TabsList>

        <TabsContent value="candidates">
          <CandidatesTab onOfferGenerated={fetchLetters} />
        </TabsContent>

        <TabsContent value="tracking">
          <Card>
            <CardHeader className="pb-3">
              <div className="relative max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search by name or email…" className="pl-9 h-9" value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              {loadingLetters ? (
                <div className="py-10 text-center text-sm text-muted-foreground">Loading…</div>
              ) : filtered.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground">No offer letters found.</div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/30">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Employee</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Role / Dept</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Email</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Created</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Sent</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Response</th>
                      <th className="px-4 py-3 text-xs font-semibold text-muted-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((o) => {
                      const name = o.employees ? `${o.employees.title ? o.employees.title + ' ' : ''}${o.employees.first_name} ${o.employees.last_name}` : "—";
                      const sentStatus = o.sent ? "Sent" : "Pending";
                      return (
                        <tr key={o.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                          <td className="px-4 py-3 font-medium"><EmployeeMasterData authUserId={o.auth_user_id} name={name} defaultTab="documents" /></td>
                          <td className="px-4 py-3 text-muted-foreground text-xs">
                            <div>{o.employees?.job_title ?? "—"}</div>
                            <div>{o.employees?.department ?? "—"}</div>
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">{o.employee_email ?? "—"}</td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">{o.created_at.slice(0, 10)}</td>
                          <td className="px-4 py-3">
                            <Badge className={`text-xs ${statusColor[sentStatus]}`} variant="outline">{sentStatus}</Badge>
                          </td>
                          <td className="px-4 py-3">
                            {o.status === "approved" && <Badge className="text-xs bg-emerald-100 text-emerald-700" variant="outline"><CheckCircle className="h-3 w-3 mr-1" />Approved</Badge>}
                            {o.status === "docs_submitted" && <Badge className="text-xs bg-blue-100 text-blue-700" variant="outline"><FolderOpen className="h-3 w-3 mr-1" />Docs Submitted</Badge>}
                            {o.status === "accepted" && <Badge className={`text-xs ${statusColor.accepted}`} variant="outline"><ThumbsUp className="h-3 w-3 mr-1" />Accepted</Badge>}
                            {o.status === "rejected" && <Badge className={`text-xs ${statusColor.rejected}`} variant="outline"><ThumbsDown className="h-3 w-3 mr-1" />Rejected</Badge>}
                            {(!o.status || o.status === "pending") && <Badge className={`text-xs ${statusColor.pending}`} variant="outline">Awaiting</Badge>}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex gap-1 items-center flex-wrap">
                              <Button variant="ghost" size="icon" className="h-7 w-7" title="View offer text" onClick={() => setViewLetter(o)}>
                                <Eye className="h-3.5 w-3.5" />
                              </Button>
                              <EditOfferDialog offer={o} onSaved={fetchLetters} />
                              {(o.status === "docs_submitted" || o.status === "accepted" || o.status === "approved") && (
                                <CandidateDocsDialog
                                  offer={o}
                                  onApproved={() => setLetters((prev) => prev.map((l) => l.id === o.id ? { ...l, status: "approved" } : l))}
                                />
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>

          {viewLetter && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setViewLetter(null)}>
              <div className="bg-background rounded-xl shadow-xl max-w-4xl w-full mx-4 max-h-[92vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between px-5 py-3 border-b">
                  <div className="font-semibold text-sm">Offer Letter — {viewLetter.employees ? `${viewLetter.employees.first_name} ${viewLetter.employees.last_name}` : viewLetter.employee_email}</div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" className="h-8" onClick={() => setViewLetter(null)}>Close</Button>
                  </div>
                </div>
                <div className="flex-1 overflow-auto p-4 bg-muted/30">
                  <OfferLetterIframe letter={viewLetter} />
                </div>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="templates">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {templates.map((t) => (
              <Card key={t.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="h-10 w-10 rounded-xl bg-fuchsia-100 dark:bg-fuchsia-900/30 grid place-items-center text-fuchsia-600 dark:text-fuchsia-400">
                      <FileText className="h-5 w-5" />
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-4 w-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem>Edit Template</DropdownMenuItem>
                        <DropdownMenuItem>Preview</DropdownMenuItem>
                        <DropdownMenuItem>Duplicate</DropdownMenuItem>
                        <DropdownMenuItem className="text-rose-600">Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <CardTitle className="text-base mt-2">{t.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Department</span>
                    <span className="font-medium">{t.dept}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Variables</span>
                    <Badge variant="secondary">{t.variables}</Badge>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Last Used</span>
                    <span className="text-muted-foreground">{t.lastUsed}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Status</span>
                    <Badge className={`text-xs ${statusColor[t.status]}`} variant="outline">{t.status}</Badge>
                  </div>
                  <Button size="sm" className="w-full mt-2" variant="outline">Use Template</Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Employee picker */}
      {empPickOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setEmpPickOpen(false)}>
          <div className="bg-background rounded-xl shadow-xl w-full max-w-md mx-4 max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b">
              <div className="font-semibold text-sm">{generationType === "fresher" ? "Fresher" : "Experienced"} Offer — Select Employee</div>
              <Button variant="ghost" size="sm" onClick={() => setEmpPickOpen(false)}>Close</Button>
            </div>
            <div className="px-4 pt-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search by name or email…" className="pl-9 h-9" value={empSearch} onChange={e => setEmpSearch(e.target.value)} />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-1">
              {allEmps.filter(e =>
                e.name.toLowerCase().includes(empSearch.toLowerCase()) ||
                e.email.toLowerCase().includes(empSearch.toLowerCase())
              ).map(e => (
                <div key={e.auth_user_id}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-muted cursor-pointer"
                  onClick={() => { setSelectedEmp(e); setEmpPickOpen(false); }}
                >
                  <div className="h-8 w-8 rounded-full bg-primary/10 grid place-items-center text-primary font-semibold text-sm shrink-0">
                    {e.name.split(" ").map((n: string) => n[0]).slice(0, 2).join("")}
                  </div>
                  <div>
                    <div className="text-sm font-medium">{e.name}</div>
                    <div className="text-xs text-muted-foreground">{e.job_title ?? e.email}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {selectedEmp && (
        <GenerateOfferDialog
          candidate={selectedEmp}
          initialOfferType={generationType}
          autoOpen
          onGenerated={() => { setSelectedEmp(null); fetchLetters(); }}
          trigger={<span />}
        />
      )}

    </PortalShell>
  );
}
