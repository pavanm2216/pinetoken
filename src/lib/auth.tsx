import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { getPrivateStorageUrl } from "@/lib/storage";
import type { User as SBUser } from "@supabase/supabase-js";
import { getAppMode, getDemoRole, isSupabaseConfigured, saveAppMode, saveDemoRole, type AppMode, type DemoRole } from "@/lib/demo-mode";
import { getDemoIdentity } from "@/lib/demo-store";

export type Role = DemoRole;
export type AccountRole = Role | "candidate";
export type User = {
  id: string;
  name: string;
  email: string;
  role: AccountRole;
  avatar?: string;
  department?: string;
  jobTitle?: string;
  mustChangePassword?: boolean;
  onboarded?: boolean;
  hrApproved?: boolean;
};

type Ctx = {
  user: User | null;
  hydrated: boolean;
  loggingOut: boolean;
  mode: AppMode;
  demoRole: DemoRole;
  setMode: (mode: AppMode) => void;
  setDemoRole: (role: DemoRole) => void;
  login: (email: string, password: string) => Promise<User>;
  register: (data: { name: string; email: string; password: string }) => Promise<{ user: User; authenticated: boolean }>;
  logout: () => Promise<void>;
};

const AuthCtx = createContext<Ctx | null>(null);

async function fetchProfile(sbUser: SBUser): Promise<User> {
  const { data, error: profileError } = await supabase
    .from("profiles")
    .select("name, role, department, job_title, avatar_url, onboarded, hr_approved, must_change_password")
    .eq("id", sbUser.id)
    .single();
  if (profileError) throw new Error(profileError.message);
  if (!data) throw new Error("The signed-in account has no Pinex Token profile.");

  // Also fetch first_name + last_name from employees table — always the most accurate name
  const { data: emp, error: employeeError } = await supabase
    .from("employees")
    .select("first_name, last_name")
    .eq("auth_user_id", sbUser.id)
    .maybeSingle();
  if (employeeError) throw new Error(employeeError.message);

  const meta = sbUser.user_metadata ?? {};
  const roles: AccountRole[] = ["admin", "hr", "manager", "employee", "candidate"];
  if (!roles.includes(data.role as AccountRole)) throw new Error("The account has an unsupported Pinex Token role.");
  const role = data.role as AccountRole;

  // Priority: employees table full name > profiles.name > user_metadata.name > email
  const empName = emp?.first_name && emp?.last_name
    ? `${emp.first_name} ${emp.last_name}`.trim()
    : emp?.first_name?.trim() || null;
  const name = empName || data?.name || meta.name || sbUser.email || "User";

  return {
    id: sbUser.id,
    email: sbUser.email ?? "",
    name,
    role,
    department: data?.department ?? undefined,
    jobTitle: data?.job_title ?? undefined,
    avatar: await getPrivateStorageUrl("avatars", data.avatar_url) ?? undefined,
    mustChangePassword: data?.must_change_password ?? false,
    onboarded: data?.onboarded ?? false,
    hrApproved: data?.hr_approved ?? false,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [mode, setModeState] = useState<AppMode>(getAppMode);
  const [demoRole, setDemoRoleState] = useState<DemoRole>(getDemoRole);

  useEffect(() => {
    if (mode === "demo") {
      setUser(getDemoIdentity(demoRole));
      setHydrated(true);
      return;
    }

    let disposed = false;
    let revision = 0;
    let profileTimer: ReturnType<typeof setTimeout> | undefined;

    // INITIAL_SESSION also arrives here, so initialization uses the same path.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentRevision = ++revision;
      clearTimeout(profileTimer);
      if (!session?.user) {
        setUser(null);
        setHydrated(true);
        return;
      }
      // Return before querying: Supabase holds its auth lock during this callback.
      // Awaiting fetchProfile here can deadlock every subsequent database request.
      profileTimer = setTimeout(() => {
        void fetchProfile(session.user).then(profile => {
          if (disposed || currentRevision !== revision) return;
          setUser(profile);
          setHydrated(true);
        }).catch(error => {
          if (disposed || currentRevision !== revision) return;
          console.error("Unable to load signed-in profile", error);
          setUser(null);
          setHydrated(true);
        });
      }, 0);
    });

    return () => {
      disposed = true;
      clearTimeout(profileTimer);
      subscription.unsubscribe();
    };
  }, [mode, demoRole]);

  const setMode = (nextMode: AppMode) => {
    if (nextMode === "live" && !isSupabaseConfigured()) {
      throw new Error("Live Mode needs VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment.");
    }
    saveAppMode(nextMode);
    queryClient.clear();
    setModeState(nextMode);
    if (nextMode === "demo") {
      setUser(getDemoIdentity(demoRole));
      setHydrated(true);
    } else {
      setUser(null);
      setHydrated(false);
    }
  };

  const setSelectedDemoRole = (role: DemoRole) => {
    saveDemoRole(role);
    queryClient.clear();
    setDemoRoleState(role);
    if (mode === "demo") setUser(getDemoIdentity(role));
  };

  const login = async (email: string, password: string): Promise<User> => {
    if (mode !== "live") throw new Error("Choose Live Mode to sign in with Supabase.");
    if (!isSupabaseConfigured()) throw new Error("Live Mode needs VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.");
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    const u = await fetchProfile(data.user);
    setUser(u);
    return u;
  };

  const register = async (data: { name: string; email: string; password: string }): Promise<{ user: User; authenticated: boolean }> => {
    if (mode !== "live") throw new Error("Choose Live Mode to create a Supabase account.");
    if (!isSupabaseConfigured()) throw new Error("Live Mode needs VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.");
    const { data: res, error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: { data: { name: data.name, account_type: "employee" } },
    });
    if (error) throw new Error(error.message);
    if (!res.user) throw new Error("Registration failed");
    if (!res.session) {
      return {
        user: { id: res.user.id, email: data.email, name: data.name, role: "employee" },
        authenticated: false,
      };
    }
    const profile = await fetchProfile(res.user);
    setUser(profile);
    return { user: profile, authenticated: true };
  };

  const logout = async () => {
    setLoggingOut(true);
    try {
      if (mode === "live") {
        const { error } = await supabase.auth.signOut();
        if (error) throw new Error(error.message);
      } else {
        saveAppMode("live");
      }
    } catch (error) {
      setLoggingOut(false);
      throw error;
    }
    queryClient.clear();
    setUser(null);
    window.location.replace("/");
  };

  return (
    <AuthCtx.Provider value={{ user, hydrated, loggingOut, mode, demoRole, setMode, setDemoRole: setSelectedDemoRole, login, register, logout }}>
      {children}
    </AuthCtx.Provider>
  );
}

export const useAuth = () => {
  const c = useContext(AuthCtx);
  if (!c) throw new Error("useAuth outside provider");
  return c;
};

export const roleHome: Record<AccountRole, string> = {
  employee: "/employee/dashboard",
  manager: "/manager/dashboard",
  hr: "/hr/dashboard",
  admin: "/admin/dashboard",
  candidate: "/candidate/dashboard",
};

export function getLoginRedirect(user: User): string {
  if (user.mustChangePassword) return "/set-password";
  if (user.role === "candidate") return roleHome.candidate;
  if (!user.onboarded || !user.hrApproved) return "/review-offer";
  return roleHome[user.role];
}
