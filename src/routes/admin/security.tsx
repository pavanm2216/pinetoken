import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, Lock, Users, Clock, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { getAppMode } from "@/lib/demo-mode";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/security")({ component: AdminSecurity });

type Account = {
  id: string;
  name: string | null;
  role: string;
  onboarded: boolean;
  hr_approved: boolean;
  must_change_password: boolean;
  email?: string | null;
  lastSignIn?: string | null;
  confirmed?: string | null;
};

function AdminSecurity() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadAccounts = async () => {
      try {
        const { data: profiles, error: profilesError } = await supabase
          .from("profiles")
          .select("id,name,role,onboarded,hr_approved,must_change_password");
        if (profilesError) throw new Error(profilesError.message);

        const emailById: Record<string, string> = {};
        let authById: Record<string, { last_sign_in_at?: string; email_confirmed_at?: string }> = {};
        if (getAppMode() === "demo") {
          const { data: employees, error: employeesError } = await supabase
            .from("employees")
            .select("auth_user_id,email");
          if (employeesError) throw new Error(employeesError.message);
          for (const employee of employees ?? []) {
            if (employee.auth_user_id && employee.email) emailById[employee.auth_user_id] = employee.email;
          }
          authById = Object.fromEntries((profiles ?? []).map((profile, index) => [
            profile.id,
            {
              last_sign_in_at: new Date(Date.now() - index * 3_600_000).toISOString(),
              email_confirmed_at: new Date().toISOString(),
            },
          ]));
        } else {
          const { data, error } = await supabase.functions.invoke("create-employee-user", {
            body: { action: "listUsers" },
          });
          if (error) throw new Error(error.message);
          for (const account of data?.users ?? []) {
            if (account.id && account.email) emailById[account.id] = account.email;
            if (account.id) authById[account.id] = account;
          }
        }

        const rows = (profiles ?? []).map((profile) => ({
          ...profile,
          email: emailById[profile.id] ?? null,
          lastSignIn: authById[profile.id]?.last_sign_in_at ?? null,
          confirmed: authById[profile.id]?.email_confirmed_at ?? null,
        }));
        rows.sort((a, b) => (b.lastSignIn ?? "").localeCompare(a.lastSignIn ?? ""));
        if (active) setAccounts(rows);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Unable to load account security data.");
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadAccounts();
    return () => { active = false; };
  }, []);

  const recent = accounts.filter((account) =>
    account.lastSignIn && Date.now() - new Date(account.lastSignIn).getTime() < 86_400_000,
  ).length;
  const access = accounts.filter((account) => account.onboarded && account.hr_approved).length;
  const passwordReset = accounts.filter((account) => account.must_change_password).length;

  return (
    <PortalShell role="admin" title="Security" subtitle={getAppMode() === "demo" ? "Fictional demo account activity" : "Live account access and sign-in status"}>
      <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
        <StatCard label="Accounts" value={loading ? "…" : String(accounts.length)} icon={Users} />
        <StatCard label="Dashboard Access" value={loading ? "…" : String(access)} icon={ShieldCheck} />
        <StatCard label="Signed In (24h)" value={loading ? "…" : String(recent)} icon={Clock} />
        <StatCard label="Password Change Required" value={loading ? "…" : String(passwordReset)} icon={Lock} />
      </div>
      <Card>
        <CardHeader><CardTitle className="text-sm">Account Sign-in Activity</CardTitle></CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/30">
                {["Account", "Role", "Dashboard Access", "Email Status", "Last Sign-in", "Password"].map((heading) => (
                  <th key={heading} className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="py-12 text-center text-muted-foreground"><Loader2 className="inline h-4 w-4 animate-spin mr-2" />Loading account activity…</td></tr>
              ) : accounts.map((account) => (
                <tr key={account.id} className="border-b last:border-0">
                  <td className="px-4 py-3"><div className="font-medium">{account.name ?? account.email ?? account.id}</div><div className="text-xs text-muted-foreground">{account.email ?? account.id}</div></td>
                  <td className="px-4 py-3 capitalize">{account.role}</td>
                  <td className="px-4 py-3"><Badge variant="outline">{account.onboarded && account.hr_approved ? "Approved" : "No access"}</Badge></td>
                  <td className="px-4 py-3">{account.confirmed ? "Confirmed" : "Unconfirmed"}</td>
                  <td className="px-4 py-3">{account.lastSignIn ? new Date(account.lastSignIn).toLocaleString() : "Never signed in"}</td>
                  <td className="px-4 py-3">{account.must_change_password ? "Reset required" : "—"}</td>
                </tr>
              ))}
              {!loading && !accounts.length && <tr><td colSpan={6} className="py-12 text-center text-sm text-muted-foreground">No account records found.</td></tr>}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </PortalShell>
  );
}
