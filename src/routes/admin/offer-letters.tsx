import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FileText, Clock, Plus, Search, MoreHorizontal, Eye, Download, ThumbsUp, ThumbsDown, UserCheck, FolderOpen, Loader2, ShieldCheck, CheckCircle } from "lucide-react";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { toast } from "sonner";
import { EmployeeMasterData } from "@/components/employee-master-data";
import { generateOfferHTML, fetchOfferImages } from "@/lib/offer-letter-html";
import { getPrivateStorageUrl } from "@/lib/storage";

export const Route = createFileRoute("/admin/offer-letters")({ component: AdminOfferLetters });

type OfferLetterRow = {
  id: string;
  employee_id: string;
  employee_email: string | null;
  auth_user_id: string | null;
  offer_text: string | null;
  sent: boolean;
  sent_at: string | null;
  sent_by: string | null;
  verified_by: string | null;
  created_at: string;
  status: string | null;
  employees: { first_name: string; last_name: string; job_title: string | null; department: string | null } | null;
  _sentByName?: string | null;
  _verifiedByName?: string | null;
};

type CandidateDoc = { id: string; doc_label: string; file_name: string; file_url: string; verified: boolean };

const statusColor: Record<string, string> = {
  Pending: "bg-amber-100 text-amber-700",
  Sent: "bg-blue-100 text-blue-700",
  Active: "bg-emerald-100 text-emerald-700",
  Draft: "bg-muted text-muted-foreground",
  accepted: "bg-emerald-100 text-emerald-700",
  approved: "bg-emerald-100 text-emerald-700",
  rejected: "bg-rose-100 text-rose-700",
  pending: "bg-amber-100 text-amber-700",
};

const normalizedStatus = (status: string | null | undefined) => status?.toLowerCase() ?? "";

const templates = [
  { id: "OT-01", name: "Software Engineer Offer", dept: "Engineering", variables: 12, lastUsed: "2 days ago", status: "Active" },
  { id: "OT-02", name: "Senior Engineer Offer", dept: "Engineering", variables: 14, lastUsed: "1 week ago", status: "Active" },
  { id: "OT-03", name: "Design Lead Offer", dept: "Design", variables: 11, lastUsed: "3 weeks ago", status: "Active" },
  { id: "OT-04", name: "Sales Executive Offer", dept: "Sales", variables: 10, lastUsed: "Yesterday", status: "Active" },
  { id: "OT-05", name: "Internship Offer", dept: "All", variables: 8, lastUsed: "Never", status: "Draft" },
];

function OfferLetterIframe({ letter }: { letter: OfferLetterRow }) {
  const [html, setHtml] = useState<string | null>(null);
  useEffect(() => {
    async function load() {
      const images = await fetchOfferImages();
      const emp = letter.employees;
      if (!emp) { setHtml(`<pre style="padding:16px;font-family:sans-serif">${letter.offer_text ?? "No offer text."}</pre>`); return; }
      // Fetch full employee data for salary
      let fullEmp = { first_name: emp.first_name, last_name: emp.last_name, job_title: emp.job_title, department: emp.department, location: null as string | null, address: null as string | null, join_date: null as string | null, gross_salary: null as number | null, deductions: null as unknown };
      if (letter.employee_id) {
        const { data } = await supabase.from("employees").select("location, address, join_date, gross_salary, deductions").eq("id", letter.employee_id).single();
        if (data) fullEmp = { ...fullEmp, ...data };
      }
      setHtml(generateOfferHTML({ created_at: letter.created_at, letter_date: null, offer_text: letter.offer_text, employees: fullEmp as Parameters<typeof generateOfferHTML>[0]["employees"] }, images));
    }
    load();
  }, [letter.id]);
  if (!html) return <div className="py-10 flex items-center justify-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>;
  return <iframe srcDoc={html} className="w-full rounded-lg border bg-white" style={{ minHeight: "75vh" }} title="Offer Letter" />;
}

function CandidateDocsDialog({ offer, onApproved }: { offer: OfferLetterRow; onApproved: () => void }) {
  const offerStatus = normalizedStatus(offer.status);
  const [open, setOpen] = useState(false);
  const [docs, setDocs] = useState<CandidateDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState<string | null>(null);
  const [approving, setApproving] = useState(false);

  const fetchDocs = async () => {
    setLoading(true);
    const { data, error } = await supabase.from("candidate_documents").select("*").eq("auth_user_id", offer.auth_user_id).order("created_at", { ascending: true });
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

  const verifyDoc = async (docId: string, verified: boolean) => {
    setVerifying(docId);
    const { error } = await supabase.from("candidate_documents").update({ verified }).eq("id", docId);
    if (error) toast.error(error.message);
    else setDocs((prev) => prev.map((d) => d.id === docId ? { ...d, verified } : d));
    setVerifying(null);
  };

  const approveEmployee = async () => {
    if (!offer.auth_user_id) return toast.error("No auth user linked.");
    setApproving(true);
    try {
      // Generate emp_id if not already set
      if (offer.employee_id) {
        const { data: existing } = await supabase.from("employees").select("emp_id").eq("id", offer.employee_id).single();
        if (!existing?.emp_id) {
          const { count } = await supabase.from("employees").select("*", { count: "exact", head: true });
          const empId = `EMP-${String((count ?? 0) + 1).padStart(4, "0")}`;
          await supabase.from("employees").update({ emp_id: empId }).eq("id", offer.employee_id);
        }
      }
      const { error } = await supabaseAdmin.from("profiles").update({ onboarded: true, hr_approved: true }).eq("id", offer.auth_user_id);
      if (error) throw new Error(error.message);
      await supabase.from("offer_letters").update({ status: "approved" }).eq("id", offer.id);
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
      <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => { setOpen(true); fetchDocs(); }}>
        <FolderOpen className="h-3.5 w-3.5" /> View Docs
        {offerStatus === "docs_submitted" && <span className="ml-1 h-2 w-2 rounded-full bg-blue-500 inline-block" />}
      </Button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setOpen(false)}>
          <div className="bg-background rounded-xl shadow-xl w-full max-w-xl mx-4 max-h-[85vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b">
              <div>
                <div className="font-semibold text-sm">Documents — {offer.employees ? `${offer.employees.first_name} ${offer.employees.last_name}` : offer.employee_email}</div>
                <div className="text-xs text-muted-foreground">{offer.employee_email}</div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>Close</Button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {loading ? (
                <div className="py-8 flex items-center justify-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>
              ) : docs.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">No documents uploaded yet.</div>
              ) : docs.map((doc) => (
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
                    <Badge className="text-xs bg-emerald-100 text-emerald-700 shrink-0" variant="outline"><ShieldCheck className="h-3 w-3 mr-1" />Verified</Badge>
                  ) : (
                    <Button size="sm" variant="outline" className="h-7 text-xs shrink-0 gap-1 border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                      disabled={verifying === doc.id} onClick={() => verifyDoc(doc.id, true)}>
                      {verifying === doc.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle className="h-3 w-3" />} Verify
                    </Button>
                  )}
                </div>
              ))}
            </div>
            <div className="border-t px-5 py-3 flex items-center justify-between gap-3">
              <div className="text-xs text-muted-foreground">{docs.filter((d) => d.verified).length} / {docs.length} verified</div>
              <Button className="bg-emerald-600 hover:bg-emerald-700 gap-1.5" size="sm"
                disabled={!allVerified || approving || offer.status === "approved"} onClick={approveEmployee}>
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

function AdminOfferLetters() {
  const [search, setSearch] = useState("");
  const [letters, setLetters] = useState<OfferLetterRow[]>([]);
  const [loadingLetters, setLoadingLetters] = useState(true);
  const [viewLetter, setViewLetter] = useState<OfferLetterRow | null>(null);

  const fetchLetters = async () => {
    setLoadingLetters(true);
    const { data, error } = await supabase.from("offer_letters").select("*").order("created_at", { ascending: false });
    if (error) { toast.error(error.message); setLoadingLetters(false); return; }

    const { data: allEmps } = await supabase.from("employees").select("id, auth_user_id, email, first_name, last_name, job_title, department");
    const { data: allCandidates } = await supabase.from("candidate_users").select("id, email, name");
    const { data: allProfiles } = await supabase.from("profiles").select("id, name");

    type EmpInfo = { first_name: string; last_name: string; job_title: string | null; department: string | null };
    const byId: Record<string, EmpInfo> = {};
    const byAuthId: Record<string, EmpInfo> = {};
    const byEmail: Record<string, EmpInfo> = {};
    for (const e of (allEmps ?? [])) {
      const emp = e as { id: string; auth_user_id: string | null; email: string | null; first_name: string; last_name: string; job_title: string | null; department: string | null };
      byId[emp.id] = emp;
      if (emp.auth_user_id) byAuthId[emp.auth_user_id] = emp;
      if (emp.email) byEmail[emp.email.toLowerCase()] = emp;
    }
    const byCandidateId: Record<string, EmpInfo> = {};
    const byCandidateEmail: Record<string, EmpInfo> = {};
    for (const c of (allCandidates ?? [])) {
      const cu = c as { id: string; email: string; name: string };
      const parts = cu.name.trim().split(" ");
      const info: EmpInfo = { first_name: parts[0] ?? cu.name, last_name: parts.slice(1).join(" ") || "", job_title: null, department: null };
      byCandidateId[cu.id] = info;
      byCandidateEmail[cu.email.toLowerCase()] = info;
    }
    const profileMap: Record<string, string> = {};
    for (const p of (allProfiles ?? [])) {
      const pr = p as { id: string; name: string };
      if (pr.name) profileMap[pr.id] = pr.name;
    }

    setLetters((data ?? []).map((o: OfferLetterRow) => ({
      ...o,
      employees:
        (o.employee_id ? byId[o.employee_id] : null) ??
        (o.auth_user_id ? byAuthId[o.auth_user_id] : null) ??
        (o.auth_user_id ? byCandidateId[o.auth_user_id] : null) ??
        (o.employee_email ? byEmail[o.employee_email.toLowerCase()] : null) ??
        (o.employee_email ? byCandidateEmail[o.employee_email.toLowerCase()] : null) ??
        null,
      _sentByName: o.sent_by ? (profileMap[o.sent_by] ?? "HR") : null,
      _verifiedByName: o.verified_by ? (profileMap[o.verified_by] ?? "HR") : null,
    })) as OfferLetterRow[]);
    setLoadingLetters(false);
  };

  useEffect(() => { fetchLetters(); }, []);

  const totalAccepted = letters.filter((l) => ["accepted", "approved"].includes(normalizedStatus(l.status))).length;
  const totalRejected = letters.filter((l) => normalizedStatus(l.status) === "rejected").length;

  const filtered = letters.filter((l) => {
    const name = l.employees ? `${l.employees.first_name} ${l.employees.last_name}` : l.employee_email ?? "";
    return name.toLowerCase().includes(search.toLowerCase()) || (l.employee_email ?? "").toLowerCase().includes(search.toLowerCase());
  });

  return (
    <PortalShell
      role="admin"
      title="Offer Letters"
      subtitle="Track and manage all offer letters"
      actions={
        <div className="flex gap-2">
          <Button variant="outline" size="sm"><FileText className="h-4 w-4 mr-1.5" />New Template</Button>
          <Button size="sm"><Plus className="h-4 w-4 mr-1.5" />Generate Offer</Button>
        </div>
      }
    >
      <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
        <StatCard label="Total Letters" value={String(letters.length)} icon={FileText} color="bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400" />
        <StatCard label="Accepted" value={String(totalAccepted)} tone="up" icon={ThumbsUp} color="bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400" />
        <StatCard label="Rejected" value={String(totalRejected)} tone="down" icon={ThumbsDown} color="bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400" />
        <StatCard label="Awaiting" value={String(letters.filter(l => ["", "pending"].includes(normalizedStatus(l.status))).length)} icon={Clock} color="bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400" />
      </div>

      <Tabs defaultValue="tracking">
        <TabsList>
          <TabsTrigger value="tracking">Offer Tracking</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
        </TabsList>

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
                <div className="py-10 flex items-center justify-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>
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
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Offer By</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Docs Verified By</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Response</th>
                      <th className="px-4 py-3 text-xs font-semibold text-muted-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((o) => {
                      const status = normalizedStatus(o.status);
                      const name = o.employees
                        ? `${o.employees.first_name} ${o.employees.last_name}`
                        : o.employee_email ?? "—";
                      return (
                        <tr key={o.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                          <td className="px-4 py-3 font-medium"><EmployeeMasterData authUserId={o.auth_user_id} name={name} defaultTab="documents" /></td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">
                            <div>{o.employees?.job_title ?? "—"}</div>
                            <div>{o.employees?.department ?? "—"}</div>
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">{o.employee_email ?? "—"}</td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">{o.created_at.slice(0, 10)}</td>
                          <td className="px-4 py-3">
                            <Badge className={`text-xs ${o.sent ? statusColor.Sent : statusColor.Pending}`} variant="outline">{o.sent ? "Sent" : "Pending"}</Badge>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {o._sentByName
                              ? <span className="font-medium text-fuchsia-700 dark:text-fuchsia-400">{o._sentByName}</span>
                              : <span className="text-muted-foreground">—</span>}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {o._verifiedByName
                              ? <span className="font-medium text-emerald-700 dark:text-emerald-400">{o._verifiedByName}</span>
                              : <span className="text-muted-foreground">—</span>}
                          </td>
                          <td className="px-4 py-3">
                            {status === "approved" && <Badge className="text-xs bg-emerald-100 text-emerald-700" variant="outline"><CheckCircle className="h-3 w-3 mr-1" />Approved</Badge>}
                            {status === "accepted" && <Badge className={`text-xs ${statusColor.accepted}`} variant="outline"><ThumbsUp className="h-3 w-3 mr-1" />Accepted</Badge>}
                            {status === "rejected" && <Badge className={`text-xs ${statusColor.rejected}`} variant="outline"><ThumbsDown className="h-3 w-3 mr-1" />Rejected</Badge>}
                            {status === "docs_submitted" && <Badge className="text-xs bg-blue-100 text-blue-700" variant="outline"><FolderOpen className="h-3 w-3 mr-1" />Docs Submitted</Badge>}
                            {["", "pending"].includes(status) && <Badge className={`text-xs ${statusColor.pending}`} variant="outline">Awaiting</Badge>}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex gap-1 items-center">
                              <Button variant="ghost" size="icon" className="h-7 w-7" title="View offer letter" onClick={() => setViewLetter(o)}>
                                <Eye className="h-3.5 w-3.5" />
                              </Button>
                              {["docs_submitted", "accepted", "approved"].includes(status) && (
                                <CandidateDocsDialog offer={o} onApproved={() => { fetchLetters(); }} />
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
                  <div className="font-semibold text-sm">
                    Offer Letter — {viewLetter.employees ? `${viewLetter.employees.first_name} ${viewLetter.employees.last_name}` : viewLetter.employee_email}
                  </div>
                  <Button size="sm" variant="ghost" className="h-8" onClick={() => setViewLetter(null)}>Close</Button>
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
                    <div className="h-10 w-10 rounded-xl bg-violet-100 dark:bg-violet-900/30 grid place-items-center text-violet-600 dark:text-violet-400">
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
    </PortalShell>
  );
}
