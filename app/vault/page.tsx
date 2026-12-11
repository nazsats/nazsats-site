import Link from "next/link";
import { vaultAccess } from "../../lib/company-vault";
import { getServiceClient } from "../../lib/supabase/service";
import styles from "../interns/portal.module.css";
import { requestVaultApproval, signOutVault } from "./actions";
import { VaultFeedback, VaultFileForm, VaultReportForm } from "./FileForms";
import VaultSignIn from "./VaultSignIn";

const dates = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

export default async function VaultPage({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const access = await vaultAccess();
  const { result } = await searchParams;
  const allowed = access.state === "owner" || access.state === "reviewer";
  const records = allowed ? await getServiceClient().from("company_vault_documents")
    .select("id,title,updated_at").order("updated_at", { ascending: false }) : null;

  return <>
    <header className={styles.hero}><div><p className={styles.kicker}>NAZSATS Private Limited</p><h1>Document vault</h1><p>Company files and reports.</p></div>
      <div className={styles.row}>{access.state === "owner" && <Link className={styles.secondary} href="/admin/vault">Manage access</Link>}
        {access.state !== "signed-out" && <form action={signOutVault}><button className={styles.secondary}>Sign out</button></form>}</div>
    </header>
    <VaultFeedback result={result} />
    {access.state === "signed-out" && <section className={`${styles.card} ${styles.signin}`}><h2>Reviewer sign-in</h2><VaultSignIn /><p><Link href="/admin/login">Owner sign-in</Link></p></section>}
    {access.state === "request" && <section className={`${styles.card} ${styles.signin}`}><h2>Request access for this browser</h2>
      <p>Your request shares your browser details and public IP address with the owner.</p>
      <p>Detected IP <code>{access.ip}</code></p>
      <form className={styles.form} action={requestVaultApproval}><label>Browser label<input name="label" placeholder="Work laptop on office Wi-Fi" required maxLength={100} /></label><button className={styles.button}>Send approval request</button></form></section>}
    {access.state === "pending" && <section className={styles.card}><h2>Waiting for owner approval</h2><p>This browser and IP address must be approved together. After approval, reopen this page from the same browser and network.</p></section>}
    {access.state === "network" && <section className={styles.card}><h2>IP address unavailable</h2><p>Open the company site directly from your regular work network.</p></section>}
    {access.state === "denied" && <section className={styles.card}><h2>Access unavailable for this account</h2><p>Ask the company owner for the one-time reviewer sign-in link.</p></section>}
    {access.state === "expired" && <section className={styles.card}><h2>Reviewer access expired</h2><p>Contact the company owner if you need renewed access.</p></section>}
    {access.state === "unavailable" && <section className={styles.card}><h2>Vault temporarily unavailable</h2><p>Try again later.</p></section>}
    {allowed && <>
      <section className={styles.card}><h2>Files and reports</h2>
        {records?.error ? <p role="alert">The file list could not be loaded.</p> : records?.data?.length ? <ul className={styles.list}>
          {records.data.map((doc) => <li key={doc.id} className={styles.item}><Link href={`/vault/${doc.id}`}>{doc.title}</Link><p className={styles.muted}>Updated {dates.format(new Date(doc.updated_at))}</p></li>)}
        </ul> : <p>No files yet.</p>}
      </section>
      <div className={styles.grid}><section className={styles.card}><h2>Upload a file</h2><VaultFileForm /></section>
        <section className={styles.card}><h2>Write a report</h2><VaultReportForm /></section></div>
    </>}
  </>;
}
