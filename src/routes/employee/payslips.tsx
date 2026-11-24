import { createFileRoute } from "@tanstack/react-router";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Wallet, TrendingUp, Landmark, Download, FileText } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { usePayslips, useEmployeePayslipData } from "@/lib/queries";
import { PayslipDownloadButton } from "@/components/payslip-download-button";

export const Route = createFileRoute("/employee/payslips")({ component: EmployeePayroll });

function parseComponents(raw: any): { label: string; monthly: number; type?: "earning" | "deduction" }[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    try { const p = JSON.parse(raw); return Array.isArray(p) ? p : []; } catch { return []; }
  }
  return [];
}

const EARNING_LABELS = [
  "Basic Salary",
  "Dearness Allowance (DA)",
  "Conveyance Allowance (CA)",
  "House Rent Allowance (HRA)",
  "Other Allowances",
  "Base Compensation",
  "Gross Compensation",
  "Variable Pay",
];
const DEDUCTION_LABELS = [
  "Employee Provident Fund (EPF)",
  "Health Insurance",
  "Gratuity Fund",
  "Employer Provident Fund",
];

function EmployeePayroll() {
  const { user } = useAuth();
  const { data: payslips = [], isLoading } = usePayslips(user?.id);
  const { data: empData } = useEmployeePayslipData(user?.id);

  const ytd = payslips.reduce((s: number, p: any) => s + Number(p.net), 0);
  const lastSlip = payslips[0];

  // Use latest payslip's components for salary breakdown; fallback to employee record
  const latestComponents = lastSlip
    ? parseComponents(lastSlip.components)
    : parseComponents(empData?.deductions ?? null);

  const earnings = latestComponents.filter((c) => c.type === "earning" || EARNING_LABELS.includes(c.label));
  const deductionItems = latestComponents.filter((c) => c.type === "deduction" || DEDUCTION_LABELS.includes(c.label));
  const knownLabels = [...EARNING_LABELS, ...DEDUCTION_LABELS];
  const otherItems = latestComponents.filter((c) => !knownLabels.includes(c.label) && !c.type && !/^total$/i.test(c.label.trim()));
  const totalRow = latestComponents.find((c) => /^total$/i.test(c.label.trim()));
  const latestGross = lastSlip ? Number(lastSlip.gross) : 0;
  const latestNet = lastSlip ? Number(lastSlip.net) : 0;

  const pfMonthly = Math.round(latestGross * 0.12);
  const pfBalance = pfMonthly * 2 * Math.max(payslips.length, 1);

  const pfRows = payslips.slice(0, 4).map((p: any) => ({
    month: p.period,
    employee: Math.round(Number(p.gross) * 0.12),
    employer: Math.round(Number(p.gross) * 0.12),
    total: Math.round(Number(p.gross) * 0.24),
  }));

  return (
    <PortalShell role="employee" title="Payroll" subtitle="Salary slips, PF, ESI, tax and reimbursements">
      {isLoading ? (
        <div className="py-12 text-center text-sm text-muted-foreground">Loading payroll data…</div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-4">
            <StatCard label="YTD Net Pay" value={ytd > 0 ? `₹${ytd.toLocaleString("en-IN")}` : "—"} delta={`${payslips.length} payslip${payslips.length !== 1 ? "s" : ""}`} icon={Wallet} tone="up" />
            <StatCard label="Last Payslip" value={latestNet > 0 ? `₹${latestNet.toLocaleString("en-IN")}` : "—"} delta={lastSlip?.period ?? "Not generated yet"} icon={TrendingUp} />
            <StatCard label="PF Balance" value={pfBalance > 0 ? `₹${pfBalance.toLocaleString("en-IN")}` : "—"} delta="Employee + Employer" icon={Landmark} tone="up" />
            <StatCard label="Next Payout" value="End of Month" delta="Direct deposit" icon={Wallet} />
          </div>

          <Tabs defaultValue="slips">
            <TabsList>
              <TabsTrigger value="slips">Salary Slips</TabsTrigger>
              <TabsTrigger value="components">Salary Components</TabsTrigger>
              <TabsTrigger value="pf">PF</TabsTrigger>
            </TabsList>

            <TabsContent value="slips">
              <div className="grid gap-6 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                  <CardHeader><CardTitle>Payslip History</CardTitle></CardHeader>
                  <CardContent className="overflow-x-auto">
                    {payslips.length === 0 ? (
                      <p className="text-sm text-muted-foreground py-4">No payslips generated yet. Please contact HR.</p>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Period</TableHead>
                            <TableHead>Gross</TableHead>
                            <TableHead>Deductions</TableHead>
                            <TableHead>Net</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Action</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {payslips.map((p: any) => (
                            <TableRow key={p.id}>
                              <TableCell className="font-medium">{p.period}</TableCell>
                              <TableCell>₹{Number(p.gross).toLocaleString("en-IN")}</TableCell>
                              <TableCell className="text-muted-foreground">₹{Number(p.deductions).toLocaleString("en-IN")}</TableCell>
                              <TableCell className="font-semibold">₹{Number(p.net).toLocaleString("en-IN")}</TableCell>
                              <TableCell><Badge>{p.status}</Badge></TableCell>
                              <TableCell className="text-right">
                                <PayslipDownloadButton
                                  payslip={p}
                                  employee={{
                                    name: [empData?.first_name, empData?.last_name].filter(Boolean).join(" ") || user?.name || "Employee",
                                    id: empData?.emp_id,
                                    department: empData?.department,
                                    jobTitle: empData?.job_title,
                                  }}
                                />
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle>Tax Documents</CardTitle></CardHeader>
                  <CardContent className="space-y-2">
                    {["Form 16 · FY 2025-26", "Investment Declaration", "Rent Receipts", "Section 80C Proofs", "Form 12BB"].map((d) => (
                      <div key={d} className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted transition-colors">
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                          <div className="text-sm truncate">{d}</div>
                        </div>
                        <Button variant="ghost" size="icon"><Download className="h-4 w-4" /></Button>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="components">
              <Card>
                <CardHeader><CardTitle>Monthly Salary Breakdown{lastSlip ? ` — ${lastSlip.period}` : ""}</CardTitle></CardHeader>
                <CardContent className="overflow-x-auto">
                  {latestComponents.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-4">No salary component data available.</p>
                  ) : (
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b bg-muted/30">
                          <th className="text-left px-4 py-3 text-xs font-semibold">Component</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold">Type</th>
                          <th className="text-right px-4 py-3 text-xs font-semibold">Monthly (₹)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {earnings.map((c) => (
                          <tr key={c.label} className="border-b hover:bg-muted/20">
                            <td className="px-4 py-2 font-medium">{c.label}</td>
                            <td className="px-4 py-2"><Badge variant="outline" className="text-xs text-emerald-700 border-emerald-200">Earning</Badge></td>
                            <td className="px-4 py-2 text-right font-mono">{c.monthly.toLocaleString("en-IN")}</td>
                          </tr>
                        ))}
                        {deductionItems.map((c) => (
                          <tr key={c.label} className="border-b hover:bg-muted/20">
                            <td className="px-4 py-2 font-medium">{c.label}</td>
                            <td className="px-4 py-2"><Badge variant="outline" className="text-xs text-rose-700 border-rose-200">Deduction</Badge></td>
                            <td className="px-4 py-2 text-right font-mono text-rose-600">{c.monthly.toLocaleString("en-IN")}</td>
                          </tr>
                        ))}
                        {otherItems.map((c) => (
                          <tr key={c.label} className="border-b hover:bg-muted/20">
                            <td className="px-4 py-2 font-medium">{c.label}</td>
                            <td className="px-4 py-2"><Badge variant="outline" className="text-xs">Other</Badge></td>
                            <td className="px-4 py-2 text-right font-mono">{c.monthly.toLocaleString("en-IN")}</td>
                          </tr>
                        ))}
                        {totalRow && (
                          <tr className="border-b bg-emerald-50 dark:bg-emerald-950/30">
                            <td className="px-4 py-2 font-bold text-emerald-700 dark:text-emerald-400">Total CTC</td>
                            <td className="px-4 py-2"><Badge variant="outline" className="text-xs text-emerald-700 border-emerald-300">Total</Badge></td>
                            <td className="px-4 py-2 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">{totalRow.monthly.toLocaleString("en-IN")}</td>
                          </tr>
                        )}
                        {latestGross > 0 && (
                          <>
                            <tr className="border-b bg-muted/20">
                              <td className="px-4 py-2 font-semibold">Gross</td>
                              <td className="px-4 py-2"><Badge variant="secondary" className="text-xs">Summary</Badge></td>
                              <td className="px-4 py-2 text-right font-mono font-semibold">{latestGross.toLocaleString("en-IN")}</td>
                            </tr>
                            {totalRow && (
                              <tr className="border-b bg-emerald-50 dark:bg-emerald-950/30">
                                <td className="px-4 py-2 font-bold text-emerald-700 dark:text-emerald-400">Total CTC</td>
                                <td className="px-4 py-2"><Badge variant="outline" className="text-xs text-emerald-700 border-emerald-300">Total</Badge></td>
                                <td className="px-4 py-2 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">{totalRow.monthly.toLocaleString("en-IN")}</td>
                              </tr>
                            )}
                            <tr className="bg-muted/40">
                              <td className="px-4 py-2 font-bold">Net Take-Home</td>
                              <td className="px-4 py-2"><Badge variant="secondary" className="text-xs">Summary</Badge></td>
                              <td className="px-4 py-2 text-right font-mono font-bold text-emerald-600">{latestNet.toLocaleString("en-IN")}</td>
                            </tr>
                          </>
                        )}
                      </tbody>
                    </table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="pf">
              <div className="grid gap-6 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                  <CardHeader><CardTitle>PF Contribution History</CardTitle></CardHeader>
                  <CardContent className="overflow-x-auto">
                    {pfRows.length === 0 ? (
                      <p className="text-sm text-muted-foreground py-4">No PF data available yet.</p>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Month</TableHead>
                            <TableHead>Employee (12%)</TableHead>
                            <TableHead>Employer (12%)</TableHead>
                            <TableHead>Total</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {pfRows.map((p) => (
                            <TableRow key={p.month}>
                              <TableCell className="font-medium">{p.month}</TableCell>
                              <TableCell>₹{p.employee.toLocaleString("en-IN")}</TableCell>
                              <TableCell>₹{p.employer.toLocaleString("en-IN")}</TableCell>
                              <TableCell className="font-semibold">₹{p.total.toLocaleString("en-IN")}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle>PF Summary</CardTitle></CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    {[
                      ["UAN Number", empData?.emp_id ? `100${empData.emp_id}` : "—"],
                      ["Total Balance", pfBalance > 0 ? `₹${pfBalance.toLocaleString("en-IN")}` : "—"],
                      ["Employee Share", pfBalance > 0 ? `₹${(pfBalance / 2).toLocaleString("en-IN")}` : "—"],
                      ["Employer Share", pfBalance > 0 ? `₹${(pfBalance / 2).toLocaleString("en-IN")}` : "—"],
                      ["Monthly Contribution", pfMonthly > 0 ? `₹${pfMonthly.toLocaleString("en-IN")}` : "—"],
                      ["Interest Rate", "8.15% p.a."],
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between border-b pb-2 last:border-0">
                        <span className="text-muted-foreground">{k}</span>
                        <span className="font-medium">{v}</span>
                      </div>
                    ))}
                    <Button variant="outline" className="w-full mt-2">Download PF Passbook</Button>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>

        </>
      )}
    </PortalShell>
  );
}
