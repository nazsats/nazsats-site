"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isHiringStatus } from "../../../lib/hiring";
import { isUuid, readField } from "../../../lib/interns";
import { getSiteAdmin } from "../../../lib/supabase/server";
import { getServiceClient } from "../../../lib/supabase/service";

export async function updateHiringStatus(form: FormData) {
  if (!(await getSiteAdmin())) redirect("/admin/login");
  const id = readField(form, "id");
  const status = readField(form, "status");
  const previous = readField(form, "updated_at");
  if (!isUuid(id)) redirect("/admin/hiring");
  const path = `/admin/hiring/${id}`;
  if (!isHiringStatus(status) || !previous || previous.length > 40) redirect(`${path}?result=error`);

  const { data, error } = await getServiceClient().from("hiring_applications")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id).eq("updated_at", previous).select("id").maybeSingle();
  revalidatePath("/admin/hiring");
  revalidatePath(path);
  redirect(`${path}?result=${error ? "error" : data ? "saved" : "stale"}`);
}
