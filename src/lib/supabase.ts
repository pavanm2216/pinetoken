import { createClient } from "@supabase/supabase-js";
import { getAppMode, isSupabaseConfigured } from "@/lib/demo-mode";
import { createDemoQuery } from "@/lib/demo-store";

const configuredUrl = import.meta.env.VITE_SUPABASE_URL;
const configuredAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabaseUrl = configuredUrl || "http://127.0.0.1:54321";
const supabaseAnonKey = configuredAnonKey || "demo-anon-key";

if (getAppMode() === "live" && !isSupabaseConfigured()) {
  console.warn("Live Mode requires VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.");
}

const supabaseClient = createClient(supabaseUrl, supabaseAnonKey);

export const supabase = new Proxy(supabaseClient, {
  get(target, property, receiver) {
    if (property === "from") {
      return (table: string) => {
        if (getAppMode() === "demo") {
          return createDemoQuery(table) as unknown as ReturnType<typeof target.from>;
        }
        return target.from(table);
      };
    }
    if (property === "storage" && getAppMode() === "demo") {
      return new Proxy(target.storage, {
        get(storage, storageProperty, storageReceiver) {
          if (storageProperty === "from") {
            return () => {
              throw new Error("File storage is unavailable in Demo Mode.");
            };
          }
          return Reflect.get(storage, storageProperty, storageReceiver);
        },
      });
    }
    return Reflect.get(target, property, receiver);
  },
});

// Keep older call sites compatible without ever shipping a service-role key.
export const supabaseAdmin = supabase;
