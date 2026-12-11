"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isUuid, readField } from "../../lib/interns";
import { VAULT_BUCKET, VAULT_FILE_TYPES, VAULT_MAX_BYTES, VAULT_TEXT_LIMIT, reviewerExpiry, reviewerWindowActive, vaultAccess, vaultBrowserHash } from "../../lib/company-vault";
import { getServerSupabase } from "../../lib/supabase/server";
import { getServiceClient } from "../../lib/supabase/service";

function finish(result: string, id?: string): never {
  redirect(`/vault${id ? `/${id}` : ""}?result=${result}`);
}

export async function signInToVault(form: FormData) {
  const token_hash = readField(form, "token");
  if (!/^[A-Za-z0-9_-]{32,150}$/.test(token_hash)) finish("invalid_link");
  const db = getServiceClient();
  const { data: settings, error } = await db.from("company_vault_access").select("reviewer_id,reviewer_email").eq("id", 1).maybeSingle();
  if (error || !settings) finish("invalid_link");
  const supabase = await getServerSupabase();
  const { data, error: authError } = await supabase.auth.verifyOtp({ token_hash, type: "email" });
  if (authError || !data.user) finish("invalid_link");
  if (data.user.id !== settings.reviewer_id || data.user.email?.toLowerCase() !== settings.reviewer_email || !reviewerWindowActive(reviewerExpiry(data.user))) {
    await supabase.auth.signOut({ scope: "local" });
    finish("invalid_link");
  }
  redirect("/vault");
}

export async function signOutVault() {
  await (await getServerSupabase()).auth.signOut({ scope: "local" });
  redirect("/vault");
}

export async function requestVaultApproval(form: FormData) {
  const access = await vaultAccess();
  if (access.state !== "request") redirect("/vault");
  const label = readField(form, "label");
  if (!label || label.length > 100) finish("invalid_label");
  const hash = await vaultBrowserHash(true);
  const agent = (await headers()).get("user-agent")?.slice(0, 240) ?? "Unknown browser";
  const { error } = await getServiceClient().from("company_vault_browsers").upsert({
    user_id: access.user.id, proof_hash: hash, ip: access.ip, label, agent,
  }, { onConflict: "user_id,proof_hash,ip", ignoreDuplicates: true });
  finish(error ? "request_error" : "requested");
}

export async function saveVaultFile(form: FormData) {
  const access = await vaultAccess();
  if (access.state !== "owner" && access.state !== "reviewer") redirect("/vault");
  const id = readField(form, "id");
  const previous = readField(form, "version");
  const title = readField(form, "title");
  const kind = readField(form, "kind");
  if (id && (!isUuid(id) || !isUuid(previous))) finish("invalid_file");
  if (!title || title.length > 180) finish("invalid_file", id);

  let filename: string;
  let payload: Blob;
  if (kind === "report") {
    const body = String(form.get("body") ?? "");
    if (!body.trim() || body.length > VAULT_TEXT_LIMIT) finish("invalid_file", id);
    filename = `${title}.txt`;
    payload = new Blob([body], { type: "text/plain;charset=utf-8" });
  } else {
    const file = form.get("file");
    if (!(file instanceof File)) finish("invalid_file", id);
    const ext = file.name.toLowerCase().match(/\.[a-z0-9]+$/)?.[0] ?? "";
    if (!VAULT_FILE_TYPES.split(",").includes(ext)) finish("invalid_file", id);
    filename = file.name;
    payload = file;
  }
  if (!payload.size || payload.size > VAULT_MAX_BYTES) finish("invalid_file", id);
  filename = filename.replace(/[\u0000-\u001f\u007f/\\]/g, "_").slice(-220).toWellFormed();

  const db = getServiceClient();
  const documentId = id || randomUUID();
  const versionId = randomUUID();
  const path = `${documentId}/${versionId}`;
  const { error } = await db.storage.from(VAULT_BUCKET).upload(path, payload, { contentType: "application/octet-stream", upsert: false });
  if (error) finish("file_error", id);

  if (access.state === "reviewer" && !reviewerWindowActive(access.expiry)) {
    await db.storage.from(VAULT_BUCKET).remove([path]);
    finish("file_changed", id);
  }

  const committed = await db.rpc("commit_company_vault_version", {
    doc: documentId, version: versionId, previous_version: previous || null, doc_title: title,
    file_name: filename, file_size: payload.size, actor: access.user.id, browser: access.browser,
  });
  if (committed.data !== true) {
    if (!committed.error) await db.storage.from(VAULT_BUCKET).remove([path]);
    finish(committed.error ? "file_error" : "file_changed", id);
  }
  finish("file_saved", documentId);
}
