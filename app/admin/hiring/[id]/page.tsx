import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import AdminNav from "../../AdminNav";
import { signOut } from "../../actions";
import { updateHiringStatus } from "../actions";
import { engagements, hiringStatuses, linkFields, tracks, type Engagement, type HiringStatus, type HiringTrack } from "../../../../lib/hiring";
import { isUuid } from "../../../../lib/interns";
import { getSiteAdmin } from "../../../../lib/supabase/server";
import { getServiceClient } from "../../../../lib/supabase/service";
import styles from "../../../interns/portal.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Review application", robots: { index: false, follow: false }, referrer: "no-referrer" };

type Application = {
  id: string; name: string; email: string; phone: string; whatsapp: string | null;
  track: HiringTrack; engagement: Engagement; availability: string; salary: number | null; currency: string;
  created_at: string; updated_at: string; status: HiringStatus; experience: string; notes: string | null;
  links: Record<string, string>; responses: { question: string; answer: string }[];
};

const feedback: Record<string, string> = {
  saved: "Application status updated. The applicant can see it with their receipt.",
  stale: "The status changed in another tab. Review the latest status before updating it.",
  error: "The change could not be saved. Try again.",
};

export default async function ApplicationDetail({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ result?: string }>;
}) {
  if (!(await getSiteAdmin())) redirect("/admin/login");
  const [{ id }, { result }] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const { data, error } = await getServiceClient().from("hiring_applications")
    .select("id,name,email,phone,whatsapp,track,engagement,availability,salary,currency,created_at,updated_at,status,experience,notes,links,responses")
    .eq("id", id).maybeSingle();
  if (error) throw new Error("The application could not be loaded");
  if (!data) notFound();
  const item = data as Application;
  const pay = item.salary === null ? "Open to discuss" : `${item.currency} ${item.salary.toLocaleString("en-IN")} / month`;
  const submitted = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(new Date(item.created_at));

  return (
    <main className={styles.page}><div className={styles.shell}>
      <AdminNav signOut={signOut} />
      <header className={styles.hero}>
        <div><p className={styles.kicker}>Hiring application</p><h1>{item.name}</h1><p>{tracks[item.track].label} · {engagements[item.engagement]} · {submitted}</p></div>
        <Link href="/admin/hiring" className={styles.secondary}>All applications</Link>
      </header>
      {result && feedback[result] && <p className={styles.notice} role="status">{feedback[result]}</p>}
      <div className={styles.grid}>
        <section className={styles.card}>
          <h2>Contact & availability</h2>
          <dl className={styles.list}>
            <div><dt className={styles.muted}>Email</dt><dd><a href={`mailto:${item.email}`}>{item.email}</a></dd></div>
            <div><dt className={styles.muted}>Phone</dt><dd><a href={`tel:${item.phone}`}>{item.phone}</a></dd></div>
            {item.whatsapp && <div><dt className={styles.muted}>WhatsApp</dt><dd><a href={`https://wa.me/${item.whatsapp.slice(1)}`} target="_blank" rel="noopener noreferrer">{item.whatsapp}</a></dd></div>}
            <div><dt className={styles.muted}>Availability</dt><dd>{item.availability}</dd></div>
            <div><dt className={styles.muted}>Expected pay</dt><dd>{pay}</dd></div>
          </dl>
        </section>
        <section className={styles.card}>
          <h2>Review status</h2>
          <form action={updateHiringStatus} className={styles.form}>
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="updated_at" value={item.updated_at} />
            <label>Application status<select name="status" defaultValue={item.status}>
              {Object.entries(hiringStatuses).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
            </select></label>
            <p className={styles.muted}>The applicant sees the status through their receipt. Contact them separately.</p>
            <button className={styles.button}>Save status</button>
          </form>
        </section>
      </div>
      <section className={styles.card}>
        <h2>Work and résumé</h2>
        <p className="whitespace-pre-wrap break-words">{item.experience}</p>
        {Object.keys(item.links).length > 0 && <ul className={styles.row}>
          {Object.entries(linkFields).map(([key, label]) => item.links[key]?.startsWith("https://") && (
            <li key={key}><a href={item.links[key]} target="_blank" rel="noopener noreferrer">{label} ↗</a></li>
          ))}
        </ul>}
      </section>
      <section className={styles.card}>
        <h2>Role questions</h2>
        <ol className={styles.list}>{item.responses.map(({ question, answer }) => (
          <li key={question} className={styles.item}><h3>{question}</h3><p>{answer}</p></li>
        ))}</ol>
        {item.notes && <div className={styles.item}><h3>Additional information</h3><p>{item.notes}</p></div>}
      </section>
    </div></main>
  );
}
