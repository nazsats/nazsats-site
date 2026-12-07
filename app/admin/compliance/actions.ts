"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { company } from "../../../lib/company";
import { newReviewLink } from "../../../lib/compliance-review";
import { isUuid, readField } from "../../../lib/interns";
import { getSiteAdmin } from "../../../lib/supabase/server";
import { getServiceClient } from "../../../lib/supabase/service";

export type LinkResult = { url?: string; error?: string };

export async function issueReviewLink(): Promise<LinkResult> {
  if (!(await getSiteAdmin())) redirect("/admin/login");
  try {
    const { token } = await newReviewLink();
    revalidatePath("/admin/compliance");
    return { url: `${company.url}/review#${token}` };
  } catch { return { error: "The reviewer link could not be created." }; }
}

export async function revokeReviewLink(form: FormData) {
  if (!(await getSiteAdmin())) redirect("/admin/login");
  const id = readField(form, "id");
  if (!isUuid(id)) redirect("/admin/compliance");
  const { error } = await getServiceClient().from("compliance_review_links")
    .update({ revoked_at: new Date().toISOString() }).eq("id", id).is("revoked_at", null);
  revalidatePath("/admin/compliance");
  redirect(`/admin/compliance?result=${error ? "error" : "revoked"}`);
}
