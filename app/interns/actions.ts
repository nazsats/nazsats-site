"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { dayIsValid, emailIsValid, isUuid, readField } from "../../lib/interns";
import { isSiteAdmin, OWNER_EMAIL } from "../../lib/supabase/admin-access";
import { portalBrowserProof, setNewPortalBrowser } from "../../lib/supabase/portal-browser";
import { getPortalSupabase, getServerSupabase } from "../../lib/supabase/server";
import { getServiceClient } from "../../lib/supabase/service";

function result(status: string): never {
  revalidatePath("/interns");
  revalidatePath("/admin/interns");
  redirect(`/interns?status=${status}`);
}

export async function sendLoginLink(form: FormData) {
  const email = readField(form, "email").toLowerCase();
  if (!emailIsValid(email)) result("invalid_email");
  if (email !== OWNER_EMAIL) {
    const { data, error } = await getServiceClient().from("intern_profiles").select("id")
      .eq("email", email).eq("enabled", true).maybeSingle();
    if (error) result(error.code === "PGRST205" ? "setup" : "save_error");
    if (!data) result("link_sent");
  }
  await emailLoginLink(email);
}

export async function sendOwnerLoginLink() {
  await emailLoginLink(OWNER_EMAIL);
}

async function emailLoginLink(email: string) {
  const supabase = await getServerSupabase();
  const origin = process.env.INTERN_PORTAL_ORIGIN ??
    (process.env.NODE_ENV === "development" ? "http://localhost:3000" : "https://www.nazsats.com");
  const { error: mailError } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: new URL("/interns/auth/callback", origin).toString() },
  });
  if (mailError) {
    console.error("[interns] sign-in email", mailError.code);
  }
  result("link_sent");
}

export async function requestBrowserApproval(form: FormData) {
  let supabase = await getPortalSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email_confirmed_at) result("no_access");
  if (isSiteAdmin(user)) redirect("/admin/interns");
  const { data: status, error } = await supabase.rpc("portal_browser_status");
  if (error) result("setup");
  if (status === "unavailable") result("no_access");
  if (status === "approved" || status === "pending_account" || status === "pending_browser") redirect("/interns");
  const label = readField(form, "label");
  if (!label || label.length > 100) result("invalid_browser_label");
  if (status === "revoked" || !(await portalBrowserProof())) {
    await setNewPortalBrowser();
    supabase = await getPortalSupabase();
  }
  const details = (await headers()).get("user-agent")?.slice(0, 300) ?? "";
  const requested = await supabase.rpc("register_portal_browser", { device_label: label, device_details: details });
  result(requested.error || requested.data === "unavailable" ? "save_error" : "browser_requested");
}

export async function signOutIntern() {
  const supabase = await getServerSupabase();
  await supabase.auth.signOut();
  redirect("/interns");
}

async function requireApprovedBrowser() {
  const supabase = await getPortalSupabase();
  const { data, error } = await supabase.rpc("portal_browser_status");
  if (error || data !== "approved") result("no_access");
  return supabase;
}

export async function recordAttendance(form: FormData) {
  const event = readField(form, "event");
  if (event !== "in" && event !== "out") result("invalid");
  const { data, error } = await (await requireApprovedBrowser()).rpc("record_intern_attendance", { event });
  if (error || typeof data !== "string") result("save_error");
  result(data);
}

export async function saveDailyUpdate(form: FormData) {
  const day = readField(form, "day");
  const work_done = readField(form, "completed");
  const work_blockers = readField(form, "blockers");
  const work_next = readField(form, "next_steps");
  if (!dayIsValid(day) || !work_done || work_done.length > 3000 || work_blockers.length > 2000 || work_next.length > 2000) result("invalid");
  const { data, error } = await (await requireApprovedBrowser()).rpc("record_intern_update", { day, work_done, work_blockers, work_next });
  result(error ? "save_error" : data ? "update_saved" : "update_needs_attendance");
}

export async function requestLeave(form: FormData) {
  const first_day = readField(form, "first_day");
  const last_day = readField(form, "last_day");
  const explanation = readField(form, "reason");
  if (!dayIsValid(first_day) || !dayIsValid(last_day) || first_day > last_day || !explanation || explanation.length > 1000) result("invalid_leave");
  const { data, error } = await (await requireApprovedBrowser()).rpc("request_intern_leave", { first_day, last_day, explanation });
  result(error ? "save_error" : data ? "leave_sent" : "invalid_leave");
}

export async function updateAssignment(form: FormData) {
  const assignment_id = readField(form, "assignment_id");
  const progress = readField(form, "progress");
  if (!isUuid(assignment_id) || (progress !== "doing" && progress !== "submitted")) result("invalid");
  const { data, error } = await (await requireApprovedBrowser()).rpc("progress_intern_assignment", { assignment_id, progress });
  result(error || !data ? "save_error" : "assignment_saved");
}
