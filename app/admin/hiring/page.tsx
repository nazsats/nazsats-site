import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import AdminNav from "../AdminNav";
import { signOut } from "../actions";
import { engagements, hiringStatuses, isHiringStatus, tracks, type Engagement, type HiringStatus, type HiringTrack } from "../../../lib/hiring";
import { getSiteAdmin } from "../../../lib/supabase/server";
import { getServiceClient } from "../../../lib/supabase/service";
import styles from "../../interns/portal.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Hiring admin", robots: { index: false, follow: false }, referrer: "no-referrer" };

const statuses = Object.entries(hiringStatuses) as [HiringStatus, string][];
const pageSize = 25;
const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

type ApplicationRow = { id: string; name: string; email: string; track: HiringTrack; engagement: Engagement; status: HiringStatus; created_at: string };

export default async function HiringAdmin({
  searchParams,
}: { searchParams: Promise<{ status?: string; page?: string }> }) {
  if (!(await getSiteAdmin())) redirect("/admin/login");
  const params = await searchParams;
  const filter = isHiringStatus(params.status) ? params.status : undefined;
  const page = /^\d{1,4}$/.test(params.page ?? "") ? Math.max(1, Number(params.page)) : 1;
  const offset = (page - 1) * pageSize;
  const db = getServiceClient();
  const query = db.from("hiring_applications").select("id,name,email,track,engagement,status,created_at", { count: "exact" });
  if (filter) query.eq("status", filter);
  const [applications, ...counts] = await Promise.all([
    query.order("created_at", { ascending: false }).order("id", { ascending: false }).range(offset, offset + pageSize - 1),
    ...statuses.map(([status]) => db.from("hiring_applications").select("id", { count: "exact", head: true }).eq("status", status)),
  ]);
  const total = counts.every((count) => !count.error) ? counts.reduce((sum, count) => sum + (count.count ?? 0), 0) : null;
  const rows = (applications.data ?? []) as ApplicationRow[];
  const href = (next: number) => `/admin/hiring?${new URLSearchParams({ ...(filter ? { status: filter } : {}), page: String(next) })}`;

  return (
    <main className={styles.page}><div className={styles.shell}>
      <AdminNav signOut={signOut} />
      <header className={styles.hero}>
        <div><p className={styles.kicker}>NAZSATS hiring</p><h1>Applications</h1><p>Review applications and update the status applicants can see.</p></div>
        <Link href="/careers" className={styles.secondary}>View application form</Link>
      </header>
      <dl className={styles.metrics}>
        <div className={styles.metric}><dt>Total submitted</dt><dd>{total ?? "—"}</dd></div>
        {statuses.map(([status, label], index) => (
          <div key={status} className={styles.metric}><dt>{label}</dt><dd>{counts[index].error ? "—" : counts[index].count}</dd></div>
        ))}
      </dl>
      <section className={styles.card}>
        <div className={styles.row}>
          <h2>{filter ? hiringStatuses[filter] : "All applicants"}</h2>
          <span className={styles.status}>{applications.error ? "Unavailable" : `${applications.count ?? 0} results`}</span>
        </div>
        <form className={styles.form}>
          <div className={styles.fields}>
            <label>Status<select name="status" defaultValue={filter ?? ""}>
              <option value="">All statuses</option>
              {statuses.map(([status, label]) => <option key={status} value={status}>{label}</option>)}
            </select></label>
          </div>
          <button className={styles.secondary}>Filter applications</button>
        </form>
        {applications.error ? <p role="alert" className={styles.notice}>Applications could not be loaded. Try refreshing.</p>
          : rows.length === 0 ? <p className={styles.muted}>No applications match this view.</p>
          : <div className={styles.tableWrap}><table className={styles.table}>
            <thead><tr><th>Applicant</th><th>Work area</th><th>Engagement</th><th>Status</th><th>Submitted</th></tr></thead>
            <tbody>{rows.map((item) => <tr key={item.id}>
              <td><Link href={`/admin/hiring/${item.id}`}>{item.name}</Link><br /><span className={styles.muted}>{item.email}</span></td>
              <td>{tracks[item.track].label}</td><td>{engagements[item.engagement]}</td>
              <td><span className={styles.status}>{hiringStatuses[item.status]}</span></td>
              <td>{date.format(new Date(item.created_at))}</td>
            </tr>)}</tbody>
          </table></div>}
        {(page > 1 || offset + pageSize < (applications.count ?? 0)) && (
          <nav aria-label="Application pages" className={`${styles.row} mt-3`}>
            {page > 1 && <Link className={styles.secondary} href={href(page - 1)}>Previous page</Link>}
            {offset + pageSize < (applications.count ?? 0) && <Link className={styles.secondary} href={href(page + 1)}>Next page</Link>}
          </nav>
        )}
      </section>
    </div></main>
  );
}
