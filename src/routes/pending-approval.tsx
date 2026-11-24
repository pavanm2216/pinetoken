import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth, roleHome } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle, Clock, LogOut } from "lucide-react";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/pending-approval")({ component: PendingApprovalPage });

function PendingApprovalPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Poll every 10s — if HR approves, redirect to dashboard
  useEffect(() => {
    if (!user) return;
    const check = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("hr_approved, onboarded")
        .eq("id", user.id)
        .single();
      if (data?.hr_approved && data?.onboarded) {
        navigate({ to: roleHome[user.role], replace: true });
      }
    };
    check();
    const interval = setInterval(check, 10000);
    return () => clearInterval(interval);
  }, [user]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardContent className="py-12 flex flex-col items-center text-center space-y-5">
          <div className="relative">
            <div className="h-20 w-20 rounded-full bg-emerald-100 dark:bg-emerald-900/30 grid place-items-center">
              <CheckCircle className="h-10 w-10 text-emerald-600" />
            </div>
            <div className="absolute -bottom-1 -right-1 h-7 w-7 rounded-full bg-amber-100 dark:bg-amber-900/30 grid place-items-center border-2 border-background">
              <Clock className="h-3.5 w-3.5 text-amber-600" />
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-bold">Offer Accepted!</h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              You've accepted the offer. Your account is now pending HR approval before you can access the dashboard.
            </p>
          </div>

          <div className="w-full rounded-xl border bg-muted/40 p-4 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Offer status</span>
              <span className="font-medium text-emerald-600">✓ Accepted</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">HR approval</span>
              <span className="font-medium text-amber-600 flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" /> Pending
              </span>
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            This page refreshes automatically. You'll be redirected once HR approves your account.
          </p>

          <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground" onClick={logout}>
            <LogOut className="h-4 w-4" /> Sign out
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
