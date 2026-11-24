import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Eye, ExternalLink, Loader2 } from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase";
import { toast } from "sonner";
import { getPrivateStorageUrl } from "@/lib/storage";

type Props = { employeeId?: string | null; authUserId?: string | null; name: string; children?: ReactNode; defaultTab?: "overview" | "attendance" | "leave" | "payroll" | "documents" };
const hiddenFields = new Set(["temp_password", "password", "password_hash", "plain_password", "created_at", "updated_at", "auth_user_id"]);
const label = (key: string) => key.replaceAll("_", " ").replace(/\b\w/g, c => c.toUpperCase());
const display = (value: any): string => {
  if (value == null || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.length ? value.map(item => typeof item === "object" ? Object.entries(item).map(([key, val]) => `${label(key)}: ${display(val)}`).join(" · ") : display(item)).join(", ") : "None";
  if (typeof value === "object") return Object.entries(value).map(([key, val]) => `${label(key)}: ${display(val)}`).join(" · ") || "—";
  return String(value);
};

function flattenFields(input: Record<string, any>, prefix = ""): [string, any][] {
  return Object.entries(input).flatMap(([key, value]) => {
    if (hiddenFields.has(key) || key === "deductions" || value == null || value === "") return [];
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object" && !Array.isArray(value) && !(value instanceof Date)) return flattenFields(value, path);
    return [[path, value] as [string, any]];
  });
}

const fieldGroup = (path: string) => {
  const key = path.split(".").at(-1)?.toLowerCase() ?? path.toLowerCase();
  if (path.startsWith("dashboard_profile.")) return "Dashboard Access";
  if (["gross_salary", "net_salary", "salary", "deductions", "currency"].includes(key)) return "Compensation";
  if (["status", "is_in_training", "allocation_status", "attendance_start_date"].includes(key)) return "Employment Status";
  if (["department", "job_title", "location", "join_date", "employee_code", "manager_id"].includes(key)) return "Work Details";
  return "Personal Details";
};
const formatMoney = (value: any) => typeof value === "number" ? `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}` : value;

function DataRows({ rows, empty }: { rows: any[]; empty: string }) {
  if (!rows.length) return <p className="py-8 text-center text-sm text-muted-foreground">{empty}</p>;
  return <div className="space-y-2">{rows.map((row, i) => <div key={row.id ?? i} className="rounded-lg border p-3"><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">{row.period ?? row.type ?? row.name ?? row.document_type ?? row.title ?? `Record ${i + 1}`}</strong>{row.status && <Badge variant="outline">{row.status}</Badge>}</div><div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">{Object.entries(row).filter(([key]) => !hiddenFields.has(key) && key !== "id" && key !== "status").map(([key, value]) => <div key={key} className="flex gap-2 text-xs"><span className="shrink-0 text-muted-foreground">{label(key)}:</span><span className="break-all">{display(value)}</span></div>)}</div></div>)}</div>;
}

function DocumentRecords({ rows }: { rows: any[] }) {
  const [preview, setPreview] = useState<any | null>(null);
  const urlFor = (doc: any) => doc.file_url ?? doc.storage_url ?? doc.url ?? doc.public_url ?? null;
  if (!rows.length) return <p className="py-8 text-center text-sm text-muted-foreground">No documents found.</p>;
  const url = preview ? urlFor(preview) : null;
  const isImage = /\.(png|jpe?g|gif|webp|bmp)(\?|$)/i.test(url ?? "") || /image/i.test(preview?.mime_type ?? "");
  const isPdf = /\.pdf(\?|$)/i.test(url ?? "") || /pdf/i.test(preview?.mime_type ?? "");
  return <>
    <div className="space-y-2">{rows.map((doc, i) => <div key={doc.id ?? i} className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0"><div className="font-medium text-sm">{doc.doc_label ?? doc.document_type ?? doc.name ?? `Document ${i + 1}`}</div><div className="mt-0.5 truncate text-xs text-muted-foreground">{doc.file_name ?? "File name unavailable"}</div><div className="mt-2 flex flex-wrap gap-2 text-xs"><Badge variant={doc.verified ? "default" : "secondary"}>{doc.verified ? "Verified" : "Pending verification"}</Badge>{doc.rejected && <Badge variant="destructive">Rejected</Badge>}{(doc.created_at || doc.uploaded_at) && <span className="self-center text-muted-foreground">Uploaded {(doc.created_at ?? doc.uploaded_at).slice(0, 10)}</span>}</div></div>
      {url ? <Button size="sm" variant="outline" onClick={() => setPreview(doc)}><Eye className="mr-1.5 h-4 w-4"/>View</Button> : <Button size="sm" variant="outline" disabled>File unavailable</Button>}
    </div>)}</div>
    <Dialog open={!!preview} onOpenChange={open => !open && setPreview(null)}><DialogContent className="max-w-5xl max-h-[92vh] overflow-y-auto"><DialogHeader><DialogTitle>{preview?.doc_label ?? preview?.document_type ?? preview?.file_name ?? "Document Preview"}</DialogTitle></DialogHeader>{url && isImage ? <img src={url} alt={preview?.doc_label ?? "Employee document"} className="mx-auto max-h-[75vh] max-w-full rounded-md object-contain"/> : url && isPdf ? <iframe src={url} title={preview?.file_name ?? "PDF preview"} className="h-[75vh] w-full rounded-md border"/> : url ? <div className="py-8 text-center"><p className="mb-4 text-sm text-muted-foreground">Preview is not available for this file type.</p><Button asChild><a href={url} target="_blank" rel="noreferrer"><ExternalLink className="mr-2 h-4 w-4"/>Open File</a></Button></div> : null}</DialogContent></Dialog>
  </>;
}

function OfferLetterRecords({ rows }: { rows: any[] }) {
  const [selected, setSelected] = useState<any | null>(null);
  if (!rows.length) return <p className="py-8 text-center text-sm text-muted-foreground">No offer letters found.</p>;
  return <>
    <div className="space-y-2">{rows.map((offer, i) => <div key={offer.id ?? i} className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"><div><div className="font-medium text-sm">Offer Letter {offer.letter_date ? `· ${offer.letter_date}` : ""}</div><div className="mt-1 flex gap-2"><Badge variant="outline">{offer.status ?? (offer.sent ? "Sent" : "Draft")}</Badge>{offer.created_at && <span className="self-center text-xs text-muted-foreground">Created {offer.created_at.slice(0, 10)}</span>}</div></div><Button size="sm" variant="outline" onClick={() => setSelected(offer)}><Eye className="mr-1.5 h-4 w-4"/>View</Button></div>)}</div>
    <Dialog open={!!selected} onOpenChange={open => !open && setSelected(null)}><DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto"><DialogHeader><DialogTitle>Offer Letter</DialogTitle></DialogHeader>{selected?.template_url ? <iframe title="Offer Letter" src={selected.template_url} className="h-[75vh] w-full rounded-md border"/> : selected?.offer_text ? /<\s*[a-z][\s\S]*>/i.test(selected.offer_text) ? <iframe title="Offer Letter" srcDoc={selected.offer_text} className="h-[75vh] w-full rounded-md border bg-white"/> : <pre className="whitespace-pre-wrap rounded-md border bg-muted/20 p-4 text-sm">{selected.offer_text}</pre> : <DataRows rows={[selected].filter(Boolean)} empty="No offer content is stored for this letter."/>}</DialogContent></Dialog>
  </>;
}

export function EmployeeMasterData({ employeeId, authUserId, name, children, defaultTab = "overview" }: Props) {
  const [open, setOpen] = useState(false); const [loading, setLoading] = useState(false); const [employee, setEmployee] = useState<any | null>(null); const [related, setRelated] = useState<Record<string, any[]>>({ attendance: [], leave: [], payroll: [], documents: [], offers: [] });
  useEffect(() => {
    if (!open || (!employeeId && !authUserId)) return;
    let live = true; setLoading(true);
    const load = async () => {
      const employeeQuery = supabaseAdmin.from("employees").select("*");
      const [{ data: emp, error }] = await Promise.all([employeeId ? employeeQuery.eq("id", employeeId).maybeSingle() : employeeQuery.eq("auth_user_id", authUserId!).maybeSingle()]);
      if (error) { toast.error(`Unable to load employee master data: ${error.message}`); if (live) setLoading(false); return; }
      if (!live) return;
      setEmployee(emp);
      const uid = authUserId ?? emp?.auth_user_id;
      if (!uid) { setLoading(false); return; }
      const results = await Promise.all([
        supabaseAdmin.from("profiles").select("*").eq("id", uid).maybeSingle(),
        supabaseAdmin.from("attendance_logs").select("*").eq("auth_user_id", uid).order("logged_at", { ascending: false }),
        supabaseAdmin.from("leave_requests").select("*").eq("auth_user_id", uid).order("created_at", { ascending: false }),
        supabaseAdmin.from("payslips").select("*").eq("auth_user_id", uid).order("period_year", { ascending: false }).order("period_month", { ascending: false }),
        supabaseAdmin.from("candidate_documents").select("*").eq("auth_user_id", uid).order("created_at", { ascending: false }),
        supabaseAdmin.from("offer_letters").select("*").eq("auth_user_id", uid).order("created_at", { ascending: false }),
      ]);
      if (!live) return;
      if (results[0].data) setEmployee({ ...emp, dashboard_profile: results[0].data });
      const [documents, offers] = await Promise.all([
        Promise.all((results[4].data ?? []).map(async (doc) => ({
          ...doc,
          file_url: await getPrivateStorageUrl("documents", doc.file_url) ?? "",
        }))),
        Promise.all((results[5].data ?? []).map(async (offer) => ({
          ...offer,
          template_url: await getPrivateStorageUrl("documents", offer.template_url) ?? null,
        }))),
      ]);
      setRelated({ attendance: results[1].data ?? [], leave: results[2].data ?? [], payroll: results[3].data ?? [], documents, offers });
      setLoading(false);
    };
    load(); return () => { live = false; };
  }, [open, employeeId, authUserId]);

  const fields = employee ? flattenFields(employee) : [];
  const groupedFields = fields.reduce<Record<string, [string, any][]>>((groups, field) => {
    const group = fieldGroup(field[0]);
    (groups[group] ??= []).push(field);
    return groups;
  }, {});
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild>{children ?? <Button variant="link" className="h-auto p-0 font-medium">{name}</Button>}</DialogTrigger>
    <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
      <DialogHeader><DialogTitle>{employee ? `${employee.first_name ?? ""} ${employee.last_name ?? ""}`.trim() || name : name} — Master Data</DialogTitle></DialogHeader>
      {loading ? <div className="py-16 text-center text-sm text-muted-foreground"><Loader2 className="inline h-4 w-4 animate-spin mr-2"/>Loading employee records…</div> : !employee ? <p className="py-10 text-center text-sm text-muted-foreground">No employee master record was found.</p> : <Tabs defaultValue={defaultTab}>
        <TabsList className="flex h-auto flex-wrap"><TabsTrigger value="overview">Employee Profile</TabsTrigger><TabsTrigger value="attendance">Attendance ({related.attendance.length})</TabsTrigger><TabsTrigger value="leave">Leave ({related.leave.length})</TabsTrigger><TabsTrigger value="payroll">Payroll ({related.payroll.length})</TabsTrigger><TabsTrigger value="documents">Documents & Offers</TabsTrigger></TabsList>
        <TabsContent value="overview" className="mt-4 space-y-5">{["Personal Details", "Work Details", "Compensation", "Employment Status", "Dashboard Access"].map(group => { const groupFields = groupedFields[group] ?? []; if (!groupFields.length && !(group === "Compensation" && Array.isArray(employee.deductions) && employee.deductions.length)) return null; return <section key={group}><h3 className="mb-2 text-sm font-semibold">{group}</h3><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{groupFields.map(([key,value]) => { const field = key.split(".").at(-1) ?? key; const shown = group === "Compensation" && /salary|compensation/i.test(field) ? formatMoney(value) : value; return <div key={key} className="rounded-lg border bg-card p-3"><div className="text-xs text-muted-foreground">{key.split(".").map(label).join(" · ")}</div><div className="mt-1 break-words text-sm font-medium">{display(shown)}</div></div>; })}</div>{group === "Compensation" && Array.isArray(employee.deductions) && employee.deductions.length > 0 && <div className="mt-3 overflow-hidden rounded-lg border"><div className="border-b bg-muted/40 px-3 py-2 text-xs font-medium text-muted-foreground">Salary components (monthly)</div><div className="divide-y">{employee.deductions.map((item: any, i: number) => <div key={i} className="flex items-center justify-between gap-4 px-3 py-2 text-sm"><span>{item.label ?? item.name ?? `Component ${i + 1}`}</span><span className="font-medium tabular-nums">{formatMoney(item.monthly ?? item.amount ?? 0)}</span></div>)}</div></div>}</section>; })}</TabsContent>
        <TabsContent value="attendance" className="mt-4"><DataRows rows={related.attendance} empty="No attendance records found."/></TabsContent>
        <TabsContent value="leave" className="mt-4"><DataRows rows={related.leave} empty="No leave records found."/></TabsContent>
        <TabsContent value="payroll" className="mt-4"><DataRows rows={related.payroll} empty="No payroll records found."/></TabsContent>
        <TabsContent value="documents" className="mt-4 space-y-5"><section><h3 className="mb-2 text-sm font-semibold">Documents</h3><DocumentRecords rows={related.documents}/></section><section><h3 className="mb-2 text-sm font-semibold">Offer Letters</h3><OfferLetterRecords rows={related.offers}/></section></TabsContent>
      </Tabs>}
    </DialogContent>
  </Dialog>;
}
