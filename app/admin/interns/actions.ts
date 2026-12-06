"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { dayIsValid, DOCUMENTS, isUuid, parseProfile, readField, todayInIndia } from "../../../lib/interns";
import { getServerSupabase, getSiteAdmin } from "../../../lib/supabase/server";
import { getServiceClient } from "../../../lib/supabase/service";

async function requireOwner() {
  if (!(await getSiteAdmin())) redirect("/admin/login");
  return getServiceClient();
}

function finish(status: string, intern = ""): never {
  revalidatePath("/admin/interns");
  revalidatePath("/interns");
  const params = new URLSearchParams({ status });
  if (isUuid(intern)) params.set("intern", intern);
  redirect(`/admin/interns?${params}`);
}

export async function addIntern(form: FormData) {
  const db = await requireOwner();
  const profile = parseProfile(Object.fromEntries(form));
  if (!profile) finish("invalid_profile");
  const { data, error } = await db.from("intern_profiles").insert(profile).select("id").single();
  finish(error?.code === "23505" ? "duplicate" : error ? "save_error" : "profile_saved", data?.id);
}

export async function importInterns(form: FormData) {
  const db = await requireOwner();
  const file = form.get("roster");
  if (!(file instanceof File) || file.size > 100_000 || file.size === 0) finish("invalid_import");
  let data: unknown;
  try { data = JSON.parse((await file.text()).replace(/^\uFEFF/, "")); }
  catch { finish("invalid_import"); }
  if (!Array.isArray(data) || !data.length || data.length > 100) finish("invalid_import");
  const profiles = data.map((item) => item && typeof item === "object" ? parseProfile(item) : null);
  const valid = profiles.filter((item) => item !== null);
  if (valid.length !== profiles.length || new Set(valid.map((item) => item.email)).size !== valid.length) finish("invalid_import");
  const { error } = await db.from("intern_profiles").upsert(valid, { onConflict: "email", ignoreDuplicates: true });
  finish(error ? "save_error" : "imported");
}

export async function editIntern(form: FormData) {
  const db = await requireOwner();
  const id = readField(form, "id");
  if (!isUuid(id)) finish("invalid_profile");
  const { data: current, error: readError } = await db.from("intern_profiles").select("email").eq("id", id).maybeSingle();
  if (readError || !current) finish("save_error", id);
  const fields = Object.fromEntries(form);
  const docs = Object.fromEntries(Object.keys(DOCUMENTS).map((key) => [key, fields[key]]));
  const profile = parseProfile({ ...fields, email: current.email, document_status: docs });
  if (!profile) finish("invalid_profile", id);
  const { error } = await db.from("intern_profiles").update({ ...profile, enabled: form.get("enabled") === "on" }).eq("id", id);
  finish(error ? "save_error" : "profile_saved", id);
}

export async function reviewPortalAccount(form: FormData) {
  await requireOwner();
  const target_intern = readField(form, "intern_id");
  const decision = readField(form, "decision");
  if (!isUuid(target_intern) || (decision !== "approve" && decision !== "suspend")) finish("invalid", target_intern);
  const { data, error } = await (await getServerSupabase()).rpc("review_portal_account", {
    target_intern, allow_access: decision === "approve",
  });
  finish(error || !data ? "save_error" : decision === "approve" ? "account_approved" : "account_suspended", target_intern);
}

export async function reviewPortalBrowser(form: FormData) {
  await requireOwner();
  const target_intern = readField(form, "intern_id");
  const target_browser = readField(form, "browser_id");
  const decision = readField(form, "decision");
  if (!isUuid(target_intern) || !isUuid(target_browser) || (decision !== "approved" && decision !== "revoked")) {
    finish("invalid", target_intern);
  }
  const { data, error } = await (await getServerSupabase()).rpc("review_portal_browser", {
    target_intern, target_browser, decision,
  });
  finish(error || !data ? "save_error" : decision === "approved" ? "browser_approved" : "browser_revoked", target_intern);
}

export async function addAssignment(form: FormData) {
  const db = await requireOwner();
  const intern_id = readField(form, "intern_id");
  const title = readField(form, "title");
  const details = readField(form, "details");
  const due_on = readField(form, "due_on");
  if (!isUuid(intern_id) || !title || title.length > 160 || details.length > 3000 || (due_on && !dayIsValid(due_on))) {
    finish("invalid", intern_id);
  }
  const { error } = await db.from("intern_assignments").insert({ intern_id, title, details, due_on: due_on || null });
  finish(error ? "save_error" : "assignment_added", intern_id);
}

export async function reviewAssignment(form: FormData) {
  const db = await requireOwner();
  const id = readField(form, "id");
  const intern = readField(form, "intern_id");
  const status = readField(form, "status");
  if (!isUuid(id) || !isUuid(intern) || (status !== "done" && status !== "doing")) finish("invalid", intern);
  const { data, error } = await db.from("intern_assignments").update({ status, updated_at: new Date().toISOString() })
    .eq("id", id).eq("intern_id", intern).eq("status", "submitted").select("id").maybeSingle();
  finish(error || !data ? "save_error" : "assignment_reviewed", intern);
}

export async function decideLeave(form: FormData) {
  const db = await requireOwner();
  const id = readField(form, "id");
  const intern = readField(form, "intern_id");
  const status = readField(form, "status");
  if (!isUuid(id) || !isUuid(intern) || (status !== "approved" && status !== "declined")) finish("invalid", intern);
  const { data, error } = await db.from("intern_leave_requests").update({ status, reviewed_at: new Date().toISOString() })
    .eq("id", id).eq("intern_id", intern).eq("status", "pending").select("id").maybeSingle();
  finish(error || !data ? "save_error" : "leave_reviewed", intern);
}

export async function recordWhatsAppUpdate(form: FormData) {
  const db = await requireOwner();
  const intern_id = readField(form, "intern_id");
  const work_date = readField(form, "work_date");
  const completed = readField(form, "completed");
  const blockers = readField(form, "blockers");
  const next_steps = readField(form, "next_steps");
  if (!isUuid(intern_id) || !dayIsValid(work_date) || work_date > todayInIndia()
    || !completed || completed.length > 3000 || blockers.length > 2000 || next_steps.length > 2000) finish("invalid", intern_id);
  const { data: profile } = await db.from("intern_profiles").select("starts_on, ends_on").eq("id", intern_id).maybeSingle();
  if (!profile || work_date < profile.starts_on || (profile.ends_on && work_date > profile.ends_on)) finish("outside_placement", intern_id);
  const { error } = await db.from("intern_daily_updates").insert({
    intern_id, work_date, completed, blockers, next_steps, source: "whatsapp",
  });
  finish(error?.code === "23505" ? "update_exists" : error ? "save_error" : "whatsapp_saved", intern_id);
}
