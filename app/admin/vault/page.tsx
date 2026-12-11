import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import AdminNav from "../AdminNav";
import { signOut } from "../actions";
import { getSiteAdmin } from "../../../lib/supabase/server";
import { getServiceClient } from "../../../lib/supabase/service";
import { todayInIndia } from "../../../lib/interns";
import { reviewerExpiry, reviewerWindowActive } from "../../../lib/company-vault";
import styles from "../../interns/portal.module.css";
import InvitationForm from "./InvitationForm";
import { reviewVaultBrowser } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Vault access", robots: { index: false, follow: false }, referrer: "no-referrer" };
const timestamp = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export default async function VaultAdmin({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  if (!(await getSiteAdmin())) redirect("/admin/login");
  const db = getServiceClient();
  const { result } = await searchParams;
  const { data: settings, error } = await db.from("company_vault_access")
    .select("reviewer_id,reviewer_email,approved_browser_id").eq("id", 1).maybeSingle();
  const reviewer = settings ? await db.auth.admin.getUserById(settings.reviewer_id) : null;
  const expiry = reviewerExpiry(reviewer?.data.user);
  const expires = expiry === null ? null : new Date(expiry - 1);
  const expired = !!settings && !reviewerWindowActive(expiry);
  const requests = settings ? await db.from("company_vault_browsers").select("id,label,agent,ip,requested_at")
    .eq("user_id", settings.reviewer_id).order("requested_at", { ascending: false }).limit(40) : null;

  return <main className={styles.page}><div className={styles.shell}>
    <AdminNav signOut={signOut} />
    <header className={styles.hero}><div><p className={styles.kicker}>Owner access</p><h1>Document vault</h1><p>Approve one HR browser and public IP address.</p></div><Link className={styles.secondary} href="/vault">Open files</Link></header>
    {(result === "approved" || result === "revoked" || result === "error") && <p className={styles.notice} role="status">{result === "approved" ? "This browser and IP are now approved." : result === "revoked" ? "HR file access has been revoked." : "The access change could not be saved."}</p>}
    {error || reviewer?.error ? <p className={styles.notice} role="alert">Vault access settings are unavailable.</p> : <>
      <section className={styles.card}><h2>HR account</h2>
        <p className={styles.muted}>Changing the address removes the previous reviewer’s access. Send the sign-in link privately. The reviewer must then request approval from the browser and network she will use.</p>
        {expires && <p>Access {expired ? "expired" : "ends"} {timestamp.format(expires)} IST.</p>}
        <InvitationForm email={settings?.reviewer_email ?? ""} lastDay={expires && !expired ? todayInIndia(expires) : ""} today={todayInIndia()} />
      </section>
      <section className={styles.card}><h2>Browser requests</h2>
        <p className={styles.muted}>Confirm the browser label and public IP with your reviewer. Approving another pair replaces the current approval.</p>
        {settings?.approved_browser_id && <form className={styles.form} action={reviewVaultBrowser}><button className={styles.secondary} name="choice" value="revoke">Revoke current access</button></form>}
        {requests?.error ? <p role="alert">Browser requests could not be loaded.</p> : !requests?.data?.length ? <p>No browser requests yet.</p> : <ul className={styles.list}>{requests.data.map((row) => {
          const active = !expired && row.id === settings?.approved_browser_id;
          return <li className={styles.item} key={row.id}><div className={styles.row}><strong>{row.label}</strong><span className={styles.status} data-tone={active ? "positive" : "attention"}>{expired ? "Access expired" : active ? "Approved" : "Awaiting approval"}</span></div>
            <p>IP address <code>{row.ip}</code></p><p className={styles.muted}>{row.agent}</p><p className={styles.muted}>{timestamp.format(new Date(row.requested_at))} IST</p>
            {!active && !expired && <form className={styles.form} action={reviewVaultBrowser}><button className={styles.secondary} name="choice" value={row.id}>Approve this browser and IP</button></form>}
          </li>;
        })}</ul>}
      </section>
    </>}
  </div></main>;
}
