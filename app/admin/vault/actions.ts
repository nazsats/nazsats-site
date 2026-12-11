"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { emailIsValid, isUuid, readField } from "../../../lib/interns";
import { OWNER_EMAIL } from "../../../lib/supabase/admin-access";
import { getSiteAdmin } from "../../../lib/supabase/server";
import { getServiceClient } from "../../../lib/supabase/service";

type Invitation = { error?: string; url?: string };

export async function issueVaultInvitation(_: Invitation, form: FormData): Promise<Invitation> {
  if (!(await getSiteAdmin())) redirect("/admin/login");
  const email = readField(form, "email").toLowerCase();
  if (!emailIsValid(email) || email === OWNER_EMAIL) return { error: "Enter the HR reviewer’s email." };

  const db = getServiceClient();
  const { data: current, error } = await db.from("company_vault_access").select("reviewer_id,reviewer_email").eq("id", 1).maybeSingle();
  if (error) return { error: "The access settings could not be loaded." };

  const { data, error: linkError } = await db.auth.admin.generateLink({ type: "magiclink", email });
  const token = data?.properties?.hashed_token;
  const userId = data?.user?.id;
  if (linkError || !token || !userId || data.user.email?.toLowerCase() !== email) return { error: "The sign-in link could not be created." };

  if (current?.reviewer_email !== email || current.reviewer_id !== userId) {
    const { error: saveError } = await db.from("company_vault_access").upsert({
      id: 1, reviewer_id: userId, reviewer_email: email, approved_browser_id: null,
    });
    if (saveError) return { error: "The reviewer could not be saved." };
  }

  revalidatePath("/admin/vault");
  const url = new URL("/vault", process.env.NODE_ENV === "development" ? "http://localhost:3000" : "https://www.nazsats.com");
  url.hash = token;
  return { url: url.toString() };
}

export async function reviewVaultBrowser(form: FormData) {
  if (!(await getSiteAdmin())) redirect("/admin/login");
  const db = getServiceClient();
  const choice = readField(form, "choice");
  const { data: current, error } = await db.from("company_vault_access").select("reviewer_id,approved_browser_id").eq("id", 1).maybeSingle();
  if (error || !current) redirect("/admin/vault?result=error");

  if (choice === "revoke") {
    const { error: updateError } = await db.from("company_vault_access").update({ approved_browser_id: null })
      .eq("id", 1).eq("reviewer_id", current.reviewer_id);
    redirect(`/admin/vault?result=${updateError ? "error" : "revoked"}`);
  }

  if (!isUuid(choice)) redirect("/admin/vault?result=error");
  const { data: browser, error: lookupError } = await db.from("company_vault_browsers").select("id")
    .eq("id", choice).eq("user_id", current.reviewer_id).maybeSingle();
  if (lookupError || !browser) redirect("/admin/vault?result=error");
  const { data: updated, error: updateError } = await db.from("company_vault_access").update({ approved_browser_id: browser.id })
    .eq("id", 1).eq("reviewer_id", current.reviewer_id).select("id").maybeSingle();
  redirect(`/admin/vault?result=${updateError || !updated ? "error" : "approved"}`);
}
