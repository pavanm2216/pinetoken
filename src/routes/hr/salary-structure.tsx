import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { PortalShell } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { calculateSalary } from "@/lib/salary-calculator";
export const Route = createFileRoute("/hr/salary-structure")({ component: OfferSalaryPreview });
const fmt = (n: number) => n.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
function OfferSalaryPreview() {
  const [ctc, setCTC] = useState(0);
  let result, error = "";
  try { if (ctc > 0) result = calculateSalary({ annualCTC: ctc, state: "Telangana" }); }
  catch (e) { error = e instanceof Error ? e.message : String(e); }
  return <PortalShell role="hr" title="Offer Letter Salary Breakup" subtitle="Salary preview for offer letter generation">
    <Card><CardHeader><CardTitle>Annual CTC</CardTitle></CardHeader><CardContent className="space-y-4">
      <Input aria-label="Annual CTC" type="number" min="0.01" step="0.01" placeholder="Enter annual CTC" value={ctc || ""} onChange={e => setCTC(Number(e.target.value))} />
      {error && <p role="alert">{error}</p>}
      {result && <><p>Monthly CTC: ₹{fmt(result.monthlyCTC)}</p><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr><th className="text-left p-2">Particulars</th><th>Monthly (₹)</th><th>Annual (₹)</th></tr></thead><tbody>{result.components.map(c => <tr key={c.code} className="border-t"><td className="p-2">{c.label}</td><td className="p-2 text-right">{fmt(c.monthly)}</td><td className="p-2 text-right">{fmt(c.annual)}</td></tr>)}</tbody></table></div><p className="text-xs text-muted-foreground">Reference estimate. Review statutory rates and component amounts before issuing the offer. Enter CTC in Offer Letters to generate and edit the salary rows.</p></>}
      <Button asChild><Link to="/hr/offer-letters">Generate offer letter</Link></Button>
    </CardContent></Card>
  </PortalShell>;
}
