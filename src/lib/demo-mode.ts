export type AppMode = "demo" | "live";
export type DemoRole = "employee" | "manager" | "hr" | "admin";

const MODE_KEY = "people-hub-mode";
const ROLE_KEY = "people-hub-demo-role";

export function isSupabaseConfigured() {
  return Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);
}

export function getAppMode(): AppMode {
  if (typeof window === "undefined") return "live";
  const saved = window.localStorage.getItem(MODE_KEY);
  if (saved === "demo") return "demo";
  return "live";
}

export function saveAppMode(mode: AppMode) {
  if (typeof window !== "undefined") window.localStorage.setItem(MODE_KEY, mode);
}

export function getDemoRole(): DemoRole {
  if (typeof window === "undefined") return "admin";
  const role = window.localStorage.getItem(ROLE_KEY);
  return role === "employee" || role === "manager" || role === "hr" || role === "admin"
    ? role
    : "admin";
}

export function saveDemoRole(role: DemoRole) {
  if (typeof window !== "undefined") window.localStorage.setItem(ROLE_KEY, role);
}
