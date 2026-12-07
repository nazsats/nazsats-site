import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AdminNav from "../AdminNav";
import { signOut } from "../actions";
import { getSiteAdmin } from "../../../lib/supabase/server";
import { getServiceClient } from "../../../lib/supabase/service";
import styles from "../../interns/portal.module.css";
import { revokeReviewLink } from "./actions";
import IssueReviewLink from "./IssueReviewLink";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Company review access", robots: { index: false, follow: false }, referrer: "no-referrer" };
const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export default async function ComplianceAdmin({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  if (!(await getSiteAdmin())) redirect("/admin/login");
  const { result } = await searchParams;
  const { data: active, error } = await getServiceClient().from("compliance_review_links")
    .select("id,created_at,expires_at,claimed_at").is("revoked_at", null).gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });
  return <main className={styles.page}><div className={styles.shell}>
    <AdminNav signOut={signOut} />
    <header className={styles.hero}><div><p className={styles.kicker}>Owner access</p><h1>Company review</h1><p>Issue or revoke access to the company compliance handover.</p></div></header>
    {result === "revoked" && <p className={styles.notice} role="status">Reviewer access revoked.</p>}
    {result === "error" && <p className={styles.notice} role="alert">The link could not be revoked. Try again.</p>}
    <section className={styles.card}><h2>Share access</h2>
      <p className={styles.muted}>Share the link only with your reviewer. It can be claimed in one browser and expires seven days after creation.</p>
      <IssueReviewLink />
    </section>
    <section className={styles.card}><h2>Active links</h2>
      {error ? <p role="alert">Reviewer links could not be loaded.</p> : active.length ? <ul className={styles.list}>
        {active.map((link) => <li key={link.id} className={styles.item}>
          <div className={styles.row}><strong>{link.claimed_at ? "Claimed" : "Unclaimed"}</strong>
            <span className={styles.muted}>Issued {date.format(new Date(link.created_at))} · Expires {date.format(new Date(link.expires_at))} IST</span>
            <form action={revokeReviewLink}><input type="hidden" name="id" value={link.id} /><button className={styles.secondary}>Revoke access</button></form>
          </div>
        </li>)}
      </ul> : <p>No active reviewer links.</p>}
    </section>
  </div></main>;
}
