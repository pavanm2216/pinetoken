import { createFileRoute } from "@tanstack/react-router";
import { PortalShell } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { FileText, Download, Search, Eye, Loader2, ShieldCheck, Clock, XCircle } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { generateOfferHTML, fetchOfferImages, downloadOfferHTMLPDF } from "@/lib/offer-letter-html";

import { toast } from "sonner";
import { getPrivateStorageUrl } from "@/lib/storage";

export const Route = createFileRoute("/employee/documents")({ component: EmployeeDocs });

type CandidateDoc = {
  id: string;
  doc_label: string;
  file_name: string;
  file_url: string;
  verified: boolean;
  rejected: boolean;
  created_at: string;
  isOffer?: boolean;
};

type OfferLetter = {
  id: string;
  offer_text: string | null;
  created_at: string;
  letter_date: string | null;
  status: string | null;
};

function StatusBadge({ doc }: { doc: CandidateDoc }) {
  if (doc.verified)
    return <Badge className="text-xs bg-emerald-100 text-emerald-700 shrink-0" variant="outline"><ShieldCheck className="h-3 w-3 mr-1" />Verified</Badge>;
  if (doc.rejected)
    return <Badge className="text-xs bg-rose-100 text-rose-700 shrink-0" variant="outline"><XCircle className="h-3 w-3 mr-1" />Rejected</Badge>;
  return <Badge className="text-xs bg-amber-100 text-amber-700 shrink-0" variant="outline"><Clock className="h-3 w-3 mr-1" />Pending</Badge>;
}

async function loadEmployeeOfferHTML(authUserId: string, offerId: string) {
  const { data: offer, error } = await supabase.from("offer_letters")
    .select("id, offer_text, created_at, letter_date, employee_id, salary_components")
    .eq("auth_user_id", authUserId).eq("id", offerId).eq("sent", true).single();
  if (error || !offer) throw new Error("Unable to load your offer letter.");
  const employeeQuery = supabase.from("employees").select("first_name, last_name, job_title, department, location, address, join_date, gross_salary, deductions");
  const { data: emp, error: employeeError } = offer.employee_id
    ? await employeeQuery.eq("id", offer.employee_id).single()
    : await employeeQuery.eq("auth_user_id", authUserId).single();
  if (employeeError || !emp) throw new Error("Unable to load the employee details for your offer.");
  const images = await fetchOfferImages();
  return generateOfferHTML({ created_at: offer.created_at, letter_date: offer.letter_date, offer_text: offer.offer_text, salary_components: offer.salary_components, employees: emp }, images);
}

function OfferLetterPreview({ authUserId, offerId }: { authUserId: string; offerId: string }) {
  const [html, setHtml] = useState<string | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setHtml(null); setError("");
    loadEmployeeOfferHTML(authUserId, offerId).then(value => { if (active) setHtml(value); }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [authUserId, offerId]);
  if (error) return <p role="alert" className="p-4 text-sm text-destructive">{error}</p>;
  if (!html) return <div className="py-10 flex items-center justify-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading offer letter…</div>;
  return <iframe srcDoc={html} className="w-full rounded-lg border bg-white" style={{ minHeight: "65vh" }} title="Offer Letter" />;
}

function EmployeeDocs() {
  const { user } = useAuth();
  const [docs, setDocs] = useState<CandidateDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [preview, setPreview] = useState<CandidateDoc | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState("");
  const downloadOffer = async (doc: CandidateDoc) => {
    if (!user || downloading) return;
    setDownloading(doc.id);
    setDownloadError("");
    try {
      const html = await loadEmployeeOfferHTML(user.id, doc.id);
      await downloadOfferHTMLPDF(html, "Offer-Letter.pdf");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to download the offer letter.";
      setDownloadError(message);
      toast.error(message);
    }
    finally { setDownloading(null); }
  };

  useEffect(() => {
    if (!user) return;
    async function load() {
      try {
        const { data: docRows, error: documentsError } = await supabase
          .from("candidate_documents")
          .select("*")
          .eq("auth_user_id", user!.id)
          .order("created_at", { ascending: false });
        if (documentsError) throw documentsError;

        const seen = new Set<string>();
        const deduped = await Promise.all(((docRows ?? []) as CandidateDoc[]).filter((d) => {
          if (seen.has(d.doc_label)) return false;
          seen.add(d.doc_label);
          return true;
        }).map(async (doc) => ({
          ...doc,
          file_url: await getPrivateStorageUrl("documents", doc.file_url) ?? "",
        })));

        const { data: offerRows, error: offersError } = await supabase
          .from("offer_letters")
          .select("id, offer_text, created_at, letter_date, status")
          .eq("auth_user_id", user!.id)
          .eq("sent", true)
          .order("created_at", { ascending: false })
          .limit(1);
        if (offersError) throw offersError;

        const offer = offerRows?.[0] as OfferLetter | undefined;
        const offerDoc: CandidateDoc | null = offer
          ? {
              id: offer.id,
              doc_label: "Offer Letter",
              file_name: "offer-letter",
              file_url: "",
              verified: offer.status === "accepted" || offer.status === "approved",
              rejected: offer.status === "rejected",
              created_at: offer.created_at,
              isOffer: true,
            }
          : null;
        setDocs(offerDoc ? [offerDoc, ...deduped] : deduped);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Unable to load your documents.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user]);

  const filtered = docs.filter((d) =>
    d.doc_label.toLowerCase().includes(search.toLowerCase()) ||
    d.file_name.toLowerCase().includes(search.toLowerCase())
  );

  const verified = docs.filter((d) => d.verified).length;
  const pending = docs.filter((d) => !d.verified && !d.rejected).length;
  const rejected = docs.filter((d) => d.rejected).length;

  return (
    <PortalShell
      role="employee"
      title="My Documents"
      subtitle="Documents you submitted during onboarding"
    >
      {/* Stats */}
      {downloadError && <p role="alert" className="rounded-lg border border-destructive p-3 text-sm text-destructive">Download failed: {downloadError}</p>}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Total", value: docs.length, color: "bg-blue-100 text-blue-700" },
          { label: "Verified", value: verified, color: "bg-emerald-100 text-emerald-700" },
          { label: "Pending", value: pending, color: "bg-amber-100 text-amber-700" },
          { label: "Rejected", value: rejected, color: "bg-rose-100 text-rose-700" },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="py-4 flex items-center gap-3">
              <div className={`h-9 w-9 rounded-lg grid place-items-center shrink-0 ${s.color}`}>
                <FileText className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xl font-bold leading-none">{s.value}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <CardTitle className="text-base">Submitted Documents</CardTitle>
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search…" className="pl-9 h-9" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              {docs.length === 0 ? "No documents submitted yet." : "No documents match your search."}
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/30">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Document</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">File</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Uploaded</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Status</th>
                  <th className="px-4 py-3 text-xs font-semibold text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((doc) => (
                  <tr key={doc.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-primary/10 grid place-items-center shrink-0">
                          <FileText className="h-4 w-4 text-primary" />
                        </div>
                        <span className="font-medium">{doc.doc_label}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground max-w-[180px] truncate">{doc.file_name}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {new Date(doc.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </td>
                    <td className="px-4 py-3"><StatusBadge doc={doc} /></td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1 justify-center">
                        <Button variant="ghost" size="icon" className="h-7 w-7" title="Preview" onClick={() => setPreview(doc)}>
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        {doc.isOffer ? (<Button variant="ghost" size="icon" className="h-7 w-7" title="Download offer letter PDF" aria-label="Download offer letter PDF" disabled={downloading !== null} onClick={() => downloadOffer(doc)}>{downloading === doc.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}</Button>) : (
                          <a href={doc.file_url} target="_blank" rel="noreferrer" download={doc.file_name}>
                            <Button variant="ghost" size="icon" className="h-7 w-7" title="Download">
                              <Download className="h-3.5 w-3.5" />
                            </Button>
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {/* Preview modal */}
      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setPreview(null)}>
          <div className="bg-background rounded-xl shadow-xl w-full max-w-3xl mx-4 max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b">
              <div>
                <p className="font-semibold text-sm">{preview.doc_label}</p>
                <p className="text-xs text-muted-foreground">{preview.isOffer ? "Generated by HR" : preview.file_name}</p>
              </div>
              <div className="flex gap-2">
                {preview.isOffer ? (<Button size="sm" variant="outline" className="gap-1.5 h-8" disabled={downloading !== null} onClick={() => downloadOffer(preview)}>{downloading === preview.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}{downloading === preview.id ? "Downloading…" : "Download PDF"}</Button>) : (
                  <a href={preview.file_url} target="_blank" rel="noreferrer" download={preview.file_name}>
                    <Button size="sm" variant="outline" className="gap-1.5 h-8"><Download className="h-3.5 w-3.5" /> Download</Button>
                  </a>
                )}
                <Button size="sm" variant="ghost" className="h-8" onClick={() => setPreview(null)}>Close</Button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-4 bg-muted/30">
              {preview.isOffer && downloadError && <p role="alert" className="mb-3 text-sm text-destructive">Download failed: {downloadError}</p>}
              {preview.isOffer ? (
                <OfferLetterPreview authUserId={user!.id} offerId={preview.id} />
              ) : /\.(jpg|jpeg|png|gif|webp)$/i.test(preview.file_name) ? (
                <img src={preview.file_url} alt={preview.doc_label} className="max-w-full mx-auto rounded-lg" />
              ) : (
                <iframe src={preview.file_url} className="w-full rounded-lg border bg-white" style={{ minHeight: "65vh" }} title={preview.doc_label} />
              )}
            </div>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
