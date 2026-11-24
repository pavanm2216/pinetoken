import { createFileRoute } from "@tanstack/react-router";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FolderOpen, FileCheck, AlertCircle, Download, Eye, FileText, Search, Loader2, ShieldCheck, Clock, XCircle, ChevronDown, ChevronRight } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { EmployeeMasterData } from "@/components/employee-master-data";
import { getPrivateStorageUrl } from "@/lib/storage";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/documents")({ component: AdminDocuments });

type CandidateDoc = {
  id: string;
  auth_user_id: string;
  doc_label: string;
  file_name: string;
  file_url: string;
  verified: boolean;
  rejected: boolean;
  created_at: string;
};

type OfferLetter = {
  id: string;
  auth_user_id: string;
  offer_text: string | null;
  created_at: string;
  letter_date: string | null;
  status: string | null;
};

type EmployeeInfo = {
  auth_user_id: string;
  name: string;
  email: string;
  job_title: string | null;
  department: string | null;
};

type EmployeeGroup = {
  info: EmployeeInfo;
  docs: CandidateDoc[];
  offer: OfferLetter | null;
};

function StatusBadge({ doc }: { doc: CandidateDoc }) {
  if (doc.verified) return <Badge className="text-xs bg-emerald-100 text-emerald-700" variant="outline"><ShieldCheck className="h-3 w-3 mr-1" />Verified</Badge>;
  if (doc.rejected) return <Badge className="text-xs bg-rose-100 text-rose-700" variant="outline"><XCircle className="h-3 w-3 mr-1" />Rejected</Badge>;
  return <Badge className="text-xs bg-amber-100 text-amber-700" variant="outline"><Clock className="h-3 w-3 mr-1" />Pending</Badge>;
}

function EmployeeDocRow({ group }: { group: EmployeeGroup }) {
  const [expanded, setExpanded] = useState(false);
  const [preview, setPreview] = useState<{ url: string; name: string; isImage: boolean } | null>(null);

  const allDocs = [
    ...group.docs,
    ...(group.offer ? [{
      id: group.offer.id,
      auth_user_id: group.offer.auth_user_id,
      doc_label: "Offer Letter",
      file_name: "offer-letter.html",
      file_url: "",
      verified: group.offer.status === "accepted" || group.offer.status === "approved",
      rejected: group.offer.status === "rejected",
      created_at: group.offer.created_at,
      isOffer: true,
      offer: group.offer,
    }] : []),
  ];

  const verified = allDocs.filter((d) => d.verified).length;

  return (
    <>
      <tr
        className="border-b hover:bg-muted/20 transition-colors cursor-pointer"
        onClick={() => setExpanded((p) => !p)}
      >
        <td className="px-4 py-3">
          <div className="flex items-center gap-2">
            {expanded ? <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" /> : <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />}
            <div>
              <EmployeeMasterData authUserId={group.info.auth_user_id} name={group.info.name} defaultTab="documents" />
              <div className="text-xs text-muted-foreground">{group.info.email}</div>
            </div>
          </div>
        </td>
        <td className="px-4 py-3 text-xs text-muted-foreground">
          <div>{group.info.job_title ?? "—"}</div>
          <div>{group.info.department ?? "—"}</div>
        </td>
        <td className="px-4 py-3">
          <Badge variant="outline" className={`text-xs ${verified === allDocs.length && allDocs.length > 0 ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
            {verified}/{allDocs.length} verified
          </Badge>
        </td>
        <td className="px-4 py-3">
          {group.offer ? (
            <Badge variant="outline" className={`text-xs ${
              group.offer.status === "approved" ? "bg-emerald-100 text-emerald-700" :
              group.offer.status === "accepted" ? "bg-blue-100 text-blue-700" :
              group.offer.status === "rejected" ? "bg-rose-100 text-rose-700" :
              "bg-amber-100 text-amber-700"
            }`}>
              {group.offer.status === "approved" ? "Approved" :
               group.offer.status === "accepted" ? "Accepted" :
               group.offer.status === "rejected" ? "Rejected" : "Pending"}
            </Badge>
          ) : (
            <Badge variant="outline" className="text-xs bg-muted text-muted-foreground">No Offer</Badge>
          )}
        </td>
        <td className="px-4 py-3 text-xs text-muted-foreground">
          {new Date(group.docs[0]?.created_at ?? group.offer?.created_at ?? "").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
        </td>
      </tr>

      {expanded && allDocs.map((doc) => (
        <tr key={doc.id} className="border-b bg-muted/10 hover:bg-muted/20 transition-colors">
          <td className="pl-12 pr-4 py-2.5" colSpan={1}>
            <div className="flex items-center gap-2">
              <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <div>
                <div className="text-sm font-medium">{doc.doc_label}</div>
                <div className="text-xs text-muted-foreground">{doc.file_name}</div>
              </div>
            </div>
          </td>
          <td className="px-4 py-2.5 text-xs text-muted-foreground">
            {new Date(doc.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
          </td>
          <td className="px-4 py-2.5"><StatusBadge doc={doc} /></td>
          <td className="px-4 py-2.5" />
          <td className="px-4 py-2.5">
            <div className="flex gap-1">
              {doc.file_url && (
                <>
                  <Button variant="ghost" size="icon" className="h-7 w-7" title="Preview"
                    onClick={() => setPreview({ url: doc.file_url, name: doc.doc_label, isImage: /\.(jpg|jpeg|png|gif|webp)$/i.test(doc.file_name) })}>
                    <Eye className="h-3.5 w-3.5" />
                  </Button>
                  <a href={doc.file_url} target="_blank" rel="noreferrer" download={doc.file_name}>
                    <Button variant="ghost" size="icon" className="h-7 w-7" title="Download">
                      <Download className="h-3.5 w-3.5" />
                    </Button>
                  </a>
                </>
              )}
            </div>
          </td>
        </tr>
      ))}

      {preview && (
        <tr>
          <td colSpan={5}>
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setPreview(null)}>
              <div className="bg-background rounded-xl shadow-xl w-full max-w-3xl mx-4 max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between px-5 py-3 border-b">
                  <p className="font-semibold text-sm">{preview.name}</p>
                  <div className="flex gap-2">
                    <a href={preview.url} target="_blank" rel="noreferrer" download>
                      <Button size="sm" variant="outline" className="gap-1.5 h-8"><Download className="h-3.5 w-3.5" />Download</Button>
                    </a>
                    <Button size="sm" variant="ghost" className="h-8" onClick={() => setPreview(null)}>Close</Button>
                  </div>
                </div>
                <div className="flex-1 overflow-auto p-4 bg-muted/30">
                  {preview.isImage
                    ? <img src={preview.url} alt={preview.name} className="max-w-full mx-auto rounded-lg" />
                    : <iframe src={preview.url} className="w-full rounded-lg border bg-white" style={{ minHeight: "65vh" }} title={preview.name} />
                  }
                </div>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

function AdminDocuments() {
  const [groups, setGroups] = useState<EmployeeGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function load() {
      const [{ data: docs }, { data: offers }, { data: emps }] = await Promise.all([
        supabase.from("candidate_documents").select("*").order("created_at", { ascending: false }),
        supabase.from("offer_letters").select("id, auth_user_id, offer_text, created_at, letter_date, status").eq("sent", true),
        supabase.from("employees").select("auth_user_id, email, first_name, last_name, job_title, department"),
      ]);

      const empMap: Record<string, { name: string; email: string; job_title: string | null; department: string | null }> = {};
      for (const e of (emps ?? [])) {
        const emp = e as { auth_user_id: string; email: string; first_name: string; last_name: string; job_title: string | null; department: string | null };
        empMap[emp.auth_user_id] = { name: `${emp.first_name} ${emp.last_name}`, email: emp.email, job_title: emp.job_title, department: emp.department };
      }

      const offerMap: Record<string, OfferLetter> = {};
      for (const o of (offers ?? [])) {
        const ol = o as OfferLetter;
        if (ol.auth_user_id) offerMap[ol.auth_user_id] = ol;
      }

      // Group docs by auth_user_id, deduplicate by doc_label
      const grouped: Record<string, CandidateDoc[]> = {};
      let signedDocs: CandidateDoc[];
      try {
        signedDocs = await Promise.all(((docs ?? []) as CandidateDoc[]).map(async (doc) => ({
          ...doc,
          file_url: await getPrivateStorageUrl("documents", doc.file_url) ?? "",
        })));
      } catch (signError) {
        toast.error(signError instanceof Error ? signError.message : "Unable to open candidate documents.");
        setLoading(false);
        return;
      }
      for (const d of signedDocs) {
        if (!grouped[d.auth_user_id]) grouped[d.auth_user_id] = [];
        grouped[d.auth_user_id].push(d);
      }

      // Deduplicate per user per label — keep latest
      const result: EmployeeGroup[] = Object.entries(grouped).map(([uid, userDocs]) => {
        const seen = new Set<string>();
        const deduped = userDocs.filter((d) => { if (seen.has(d.doc_label)) return false; seen.add(d.doc_label); return true; });
        const info = empMap[uid] ?? { name: uid, email: uid, job_title: null, department: null };
        return { info: { auth_user_id: uid, ...info }, docs: deduped, offer: offerMap[uid] ?? null };
      });

      // Also include users who only have an offer letter but no docs
      for (const [uid, offer] of Object.entries(offerMap)) {
        if (!grouped[uid]) {
          const info = empMap[uid] ?? { name: uid, email: uid, job_title: null, department: null };
          result.push({ info: { auth_user_id: uid, ...info }, docs: [], offer });
        }
      }

      setGroups(result);
      setLoading(false);
    }
    load();
  }, []);

  const filtered = groups.filter((g) =>
    g.info.name.toLowerCase().includes(search.toLowerCase()) ||
    g.info.email.toLowerCase().includes(search.toLowerCase())
  );

  const totalDocs = groups.reduce((s, g) => s + g.docs.length + (g.offer ? 1 : 0), 0);
  const totalVerified = groups.reduce((s, g) => s + g.docs.filter((d) => d.verified).length + (g.offer?.status === "approved" || g.offer?.status === "accepted" ? 1 : 0), 0);
  const totalPending = groups.reduce((s, g) => s + g.docs.filter((d) => !d.verified && !d.rejected).length, 0);
  const totalRejected = groups.reduce((s, g) => s + g.docs.filter((d) => d.rejected).length, 0);

  return (
    <PortalShell
      role="admin"
      title="Documents"
      subtitle="Onboarding documents and offer letters for all employees"
    >
      <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
        <StatCard label="Total Documents" value={String(totalDocs)} icon={FolderOpen} color="bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400" />
        <StatCard label="Verified" value={String(totalVerified)} tone="up" icon={FileCheck} color="bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400" />
        <StatCard label="Pending" value={String(totalPending)} icon={AlertCircle} color="bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400" />
        <StatCard label="Rejected" value={String(totalRejected)} tone="down" icon={AlertCircle} color="bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400" />
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search by name or email…" className="pl-9 h-9" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">No documents found.</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/30">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Employee</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Role / Dept</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Documents</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Offer Status</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Submitted</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((g) => <EmployeeDocRow key={g.info.auth_user_id} group={g} />)}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </PortalShell>
  );
}
