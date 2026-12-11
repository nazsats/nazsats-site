import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { canUseVault, VAULT_BUCKET, VAULT_TEXT_LIMIT, vaultAccess } from "../../../lib/company-vault";
import { isUuid } from "../../../lib/interns";
import { getServiceClient } from "../../../lib/supabase/service";
import styles from "../../interns/portal.module.css";
import { VaultFeedback, VaultFileForm, VaultReportForm } from "../FileForms";

const dates = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export default async function VaultDocumentPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ result?: string }> }) {
  if (!canUseVault(await vaultAccess())) redirect("/vault");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const db = getServiceClient();
  const [{ data: doc }, { data: versions, error }, { result }] = await Promise.all([
    db.from("company_vault_documents").select("id,title,current_version").eq("id", id).maybeSingle(),
    db.from("company_vault_versions").select("id,filename,size_bytes,created_at").eq("document_id", id).order("created_at", { ascending: false }),
    searchParams,
  ]);
  if (!doc) notFound();
  const current = versions?.find((version) => version.id === doc.current_version);
  let report: string | undefined;
  if (current?.filename.toLowerCase().endsWith(".txt") && current.size_bytes <= VAULT_TEXT_LIMIT * 4) {
    const { data: file } = await db.storage.from(VAULT_BUCKET).download(`${id}/${current.id}`);
    if (file) {
      try {
        const text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
        if (text.length <= VAULT_TEXT_LIMIT) report = text;
      } catch {
        // Files with a different text encoding can still be downloaded and replaced.
      }
    }
  }

  return <>
    <p className={styles.item}><Link className={styles.link} href="/vault">← All files</Link></p>
    <header className={styles.hero}><div><p className={styles.kicker}>Private document</p><h1 style={{ overflowWrap: "anywhere" }}>{doc.title}</h1></div></header>
    <VaultFeedback result={result} />
    <section className={styles.card}><h2>Version history</h2>
      {error ? <p role="alert">Version history could not be loaded.</p> : <ul className={styles.list}>{versions?.map((version) => <li key={version.id} className={styles.item}>
        <div className={styles.row}><a href={`/vault/files/${id}/${version.id}`}>{version.filename}</a>{version.id === doc.current_version && <span className={styles.status} data-tone="positive">Current</span>}</div>
        <p className={styles.muted}>{dates.format(new Date(version.created_at))} IST</p>
      </li>)}</ul>}
    </section>
    {report !== undefined && <section className={styles.card}><h2>Edit report</h2><VaultReportForm doc={doc} body={report} /></section>}
    <section className={styles.card}><h2>Upload a new version</h2><p className={styles.muted}>Edit PDFs, spreadsheets and Word documents in their usual app, then upload the revised file here.</p><VaultFileForm doc={doc} /></section>
  </>;
}
