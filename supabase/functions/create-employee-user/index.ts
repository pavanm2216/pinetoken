import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const json = (data: unknown, status: number, origin: string) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Content-Type": "application/json",
      "Vary": "Origin",
    },
  });

Deno.serve(async (req) => {
  const appSiteUrl = Deno.env.get("APP_SITE_URL")?.replace(/\/+$/, "");
  const requestOrigin = req.headers.get("Origin");
  if (!appSiteUrl) return new Response("Missing APP_SITE_URL configuration.", { status: 500 });

  let allowedOrigin: string;
  try {
    allowedOrigin = new URL(appSiteUrl).origin;
  } catch {
    return new Response("Invalid APP_SITE_URL configuration.", { status: 500 });
  }
  if (requestOrigin && requestOrigin !== allowedOrigin) {
    return new Response("Origin not allowed.", { status: 403 });
  }
  if (req.method === "OPTIONS") return new Response("ok", { status: 200, headers: {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  } });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405, allowedOrigin);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!supabaseUrl || !serviceRoleKey || !anonKey) {
      return json({ error: "Missing server-side Supabase configuration." }, 500, allowedOrigin);
    }

    const authorization = req.headers.get("Authorization");
    if (!authorization) return json({ error: "Authentication required." }, 401, allowedOrigin);

    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user: caller }, error: callerError } = await callerClient.auth.getUser();
    if (callerError || !caller) return json({ error: "Invalid session." }, 401, allowedOrigin);

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: callerProfile, error: profileError } = await adminClient
      .from("profiles").select("role").eq("id", caller.id).single();
    if (profileError || !callerProfile || !["admin", "hr"].includes(callerProfile.role)) {
      return json({ error: "Insufficient permission." }, 403, allowedOrigin);
    }

    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return json({ error: "Invalid request body." }, 400, allowedOrigin);
    }
    if (Object.prototype.hasOwnProperty.call(body, "password")) {
      return json({ error: "Client-supplied password operations are not allowed." }, 400, allowedOrigin);
    }

    const { action } = body;
    if (action === "listUsers") {
      if (callerProfile.role !== "admin") return json({ error: "Admin role required." }, 403, allowedOrigin);
      const { data, error } = await adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 });
      if (error) return json({ error: "Unable to load authentication accounts." }, 502, allowedOrigin);
      return json({
        users: data.users.map((user) => ({
          id: user.id,
          email: user.email,
          last_sign_in_at: user.last_sign_in_at,
          email_confirmed_at: user.email_confirmed_at,
        })),
      }, 200, allowedOrigin);
    }

    const redirectTo = `${appSiteUrl}/set-password`;
    if (action === "resetPassword") {
      const userId = typeof body.userId === "string" ? body.userId : "";
      if (!userId) return json({ error: "Missing userId." }, 400, allowedOrigin);
      const { data: target, error: targetError } = await adminClient.auth.admin.getUserById(userId);
      if (targetError || !target.user?.email) return json({ error: "User not found." }, 404, allowedOrigin);
      const { data: targetProfile } = await adminClient
        .from("profiles").select("role").eq("id", userId).maybeSingle();
      if (callerProfile.role !== "admin" && ["admin", "hr"].includes(targetProfile?.role ?? "")) {
        return json({ error: "Insufficient permission." }, 403, allowedOrigin);
      }

      const { error: emailError } = await callerClient.auth.resetPasswordForEmail(target.user.email, { redirectTo });
      if (emailError) return json({ error: "Unable to send password reset email." }, 502, allowedOrigin);
      const { error: updateError } = await adminClient.from("profiles")
        .update({ must_change_password: true }).eq("id", userId);
      if (updateError) return json({ error: "Reset email sent, but profile status could not be updated." }, 502, allowedOrigin);
      return json({ user_id: userId }, 200, allowedOrigin);
    }

    if (action !== "inviteUser") return json({ error: "Unsupported action." }, 400, allowedOrigin);
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const role = typeof body.role === "string" ? body.role : "employee";
    const department = typeof body.department === "string" ? body.department.trim() : "";
    const jobTitle = typeof body.jobTitle === "string" ? body.jobTitle.trim() : "";
    if (!email || !name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ error: "A valid email address and name are required." }, 400, allowedOrigin);
    }
    if (!["employee", "manager", "hr", "admin"].includes(role)) {
      return json({ error: "Unsupported account role." }, 400, allowedOrigin);
    }
    if (callerProfile.role === "hr" && role === "admin") {
      return json({ error: "HR cannot create an Admin account." }, 403, allowedOrigin);
    }

    const { data: invited, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
      redirectTo,
      data: { name, department, jobTitle },
    });
    if (inviteError || !invited.user) {
      return json({ error: inviteError?.message ?? "Unable to send invitation." }, 400, allowedOrigin);
    }

    const { error: upsertError } = await adminClient.from("profiles").upsert({
      id: invited.user.id,
      email,
      name,
      role,
      department: department || null,
      job_title: jobTitle || null,
      onboarded: false,
      hr_approved: false,
      must_change_password: true,
    }, { onConflict: "id" });
    if (upsertError) return json({ error: "Invitation sent, but the employee profile could not be saved." }, 502, allowedOrigin);

    return json({ user_id: invited.user.id, email }, 200, allowedOrigin);
  } catch (error) {
    console.error("create-employee-user request failed:", error instanceof Error ? error.message : "unknown error");
    return json({ error: "The account operation could not be completed." }, 500, allowedOrigin);
  }
});
