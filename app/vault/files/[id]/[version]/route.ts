import { canUseVault, VAULT_BUCKET, vaultAccess } from "../../../../../lib/company-vault";
import { isUuid } from "../../../../../lib/interns";
import { getServiceClient } from "../../../../../lib/supabase/service";

const privateHeaders = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex, nofollow" };

export async function GET(_: Request, { params }: { params: Promise<{ id: string; version: string }> }) {
  const missing = () => new Response("File unavailable", { status: 404, headers: privateHeaders });
  if (!canUseVault(await vaultAccess())) return missing();
  const { id, version } = await params;
  if (!isUuid(id) || !isUuid(version)) return missing();
  const db = getServiceClient();
  const { data: row } = await db.from("company_vault_versions").select("filename").eq("document_id", id).eq("id", version).maybeSingle();
  if (!row) return missing();
  const { data: file, error } = await db.storage.from(VAULT_BUCKET).download(`${id}/${version}`);
  if (!file || error) return missing();
  const filename = encodeURIComponent(row.filename.toWellFormed()).replace(/['()*]/g, (character) => `%${character.charCodeAt(0).toString(16)}`);
  return new Response(file, {
    headers: { ...privateHeaders, "Content-Type": "application/octet-stream", "Content-Disposition": `attachment; filename*=UTF-8''${filename}` },
  });
}
