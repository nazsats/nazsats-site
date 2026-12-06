import type { Metadata } from "next";
import Link from "next/link";
import { getServerSupabase } from "../../lib/supabase/server";
import { isSiteAdmin } from "../../lib/supabase/admin-access";
import {
  type Assignment, type Attendance, type DailyUpdate, type Leave, type Profile, TASK_STATES,
  dayLabel, durationLabel, isWorkDay, shiftLabel, timeLabel, todayInIndia, wasLate,
} from "../../lib/interns";
import { recordAttendance, requestLeave, saveDailyUpdate, sendLoginLink, signOutIntern, updateAssignment } from "./actions";
import styles from "./portal.module.css";

export const metadata: Metadata = {
  title: "Intern portal",
  robots: { index: false, follow: false },
  alternates: { canonical: "/interns" },
  referrer: "no-referrer",
};
export const dynamic = "force-dynamic";

const notices: Record<string, string> = {
  link_sent: "If that address is on the roster, check your email for a sign-in link. Open it in this browser.",
  invalid_email: "Enter a valid email address.",
  invalid_link: "This sign-in link could not be used. Request a fresh link and open it in this browser.",
  no_access: "Your email is not linked to an active placement. Contact your reporting manager.",
  checked_in: "Check-in recorded.",
  checked_out: "Check-out recorded.",
  no_open_shift: "There’s no open check-in to close.",
  already_open: "Check out of your open shift first.",
  already_done: "You already checked in and out for this workday.",
  outside_schedule: "Check-in is available on Monday to Friday during your placement dates.",
  on_leave: "Approved leave covers this workday.",
  update_saved: "Daily update saved.",
  update_needs_attendance: "Check in before saving an update for that workday.",
  assignment_saved: "Assignment status updated.",
  leave_sent: "Leave request sent to your reporting manager.",
  invalid_leave: "Use dates within your placement and avoid overlapping a pending or approved request.",
  invalid: "Check the required fields and try again.",
  save_error: "The portal could not complete the request. Please try again or contact your reporting manager.",
  setup: "The portal is awaiting setup by your reporting manager.",
};

function DailyForm({ entry, update }: { entry: Attendance; update?: DailyUpdate }) {
  if (update?.source === "whatsapp") return <p>Saved from WhatsApp. Contact your reporting manager to correct this record.</p>;
  return (
    <form className={styles.form} action={saveDailyUpdate}>
      <input type="hidden" name="day" value={entry.work_date} />
      <label>Work completed<textarea name="completed" required maxLength={3000} defaultValue={update?.completed} /></label>
      <label>Blockers<textarea name="blockers" maxLength={2000} defaultValue={update?.blockers} /></label>
      <label>Next steps<textarea name="next_steps" maxLength={2000} defaultValue={update?.next_steps} /></label>
      <button className={styles.button}>Save daily update</button>
    </form>
  );
}

export default async function InternPortal({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const supabase = await getServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  const profileResult = user ? await supabase.from("intern_profiles").select("*").maybeSingle<Profile>() : null;
  const profile = profileResult?.data;
  const notice = (status && notices[status]) || (profileResult?.error ? notices.setup : "");
  if (!profile) return (
    <section className={styles.page}><div className={styles.shell}>
      <header className={styles.hero}><div><p className={styles.kicker}>NAZSATS</p><h1>Intern portal</h1><p>Manage your shift, report your work, and request leave.</p></div></header>
      {notice && <p className={styles.notice} role="status">{notice}</p>}
      <div className={`${styles.card} ${styles.signin}`}>
        <h2>{user ? "Your sign-in" : "Sign in"}</h2>
        {user ? <>
          <p className={styles.muted}>{isSiteAdmin(user) ? "Open the owner dashboard to manage the intern team." : notices.no_access}</p>
          <div className={styles.row}>{isSiteAdmin(user) && <Link href="/admin/interns">Owner dashboard</Link>}
            <form action={signOutIntern}><button className={styles.secondary}>Sign out</button></form></div>
        </> : <form action={sendLoginLink} className={styles.form}>
          <label>Email from your joining letter<input type="email" name="email" autoComplete="email" required maxLength={254} placeholder="you@example.com" /></label>
          <button className={styles.button}>Email me a sign-in link</button>
          <Link className={styles.muted} href="/admin/login">Owner sign-in</Link>
        </form>}
      </div>
    </div></section>
  );

  const today = todayInIndia();
  const [shifts, daily, leave, tasks, openShift] = await Promise.all([
    supabase.from("intern_attendance").select("*").order("work_date", { ascending: false }).limit(14).returns<Attendance[]>(),
    supabase.from("intern_daily_updates").select("*").order("work_date", { ascending: false }).limit(14).returns<DailyUpdate[]>(),
    supabase.from("intern_leave_requests").select("*").order("start_date", { ascending: false }).returns<Leave[]>(),
    supabase.from("intern_assignments").select("*").order("created_at", { ascending: false }).returns<Assignment[]>(),
    supabase.from("intern_attendance").select("*").is("checked_out_at", null).maybeSingle<Attendance>(),
  ]);
  if ([shifts, daily, leave, tasks, openShift].some((item) => item.error)) {
    throw new Error("Intern records could not be loaded.");
  }
  const active = openShift.data;
  const entries = shifts.data ?? [];
  const current = entries.find((entry) => entry.work_date === today);
  const updateEntry = current ?? active ?? entries[0];
  const onLeave = (leave.data ?? []).some((item) => item.status === "approved" && item.start_date <= today && item.end_date >= today);
  const canCheckIn = !active && !current && !onLeave && isWorkDay(profile, today);
  const firstLeaveDay = today > profile.starts_on ? today : profile.starts_on;

  return (
    <section className={styles.page}><div className={styles.shell}>
      <header className={styles.hero}>
        <div><p className={styles.kicker}>NAZSATS Intern Portal</p><h1>Hello, {profile.full_name.split(/\s+/)[0]}.</h1>
          <p>{profile.role_title || "Remote internship"} · {dayLabel(profile.starts_on)} – {dayLabel(profile.ends_on)}</p></div>
        <form action={signOutIntern}><button className={styles.secondary}>Sign out</button></form>
      </header>
      {notice && <p className={styles.notice} role="status">{notice}</p>}
      <dl className={styles.metrics}>
        <div className={styles.metric}><dt>Schedule · Monday–Friday</dt><dd>{shiftLabel(profile)}</dd></div>
        <div className={styles.metric}><dt>Today · {dayLabel(today)}</dt><dd>{active ? "Checked in" : current ? "Checked out" : onLeave ? "Approved leave" : isWorkDay(profile, today) ? "Ready to check in" : "Off schedule"}</dd></div>
        <div className={styles.metric}><dt>Reporting manager</dt><dd>Nazrul Ansari</dd></div>
      </dl>
      <div className={styles.grid}>
        <div>
          <section className={styles.card}>
            <h2>Attendance</h2>
            {active ? <p>Checked in at {timeLabel(active.checked_in_at)} IST for {dayLabel(active.work_date)}.</p>
              : current?.checked_out_at ? <p>{timeLabel(current.checked_in_at)} to {timeLabel(current.checked_out_at)} IST · {durationLabel(current.checked_in_at, current.checked_out_at)}</p>
              : <p className={styles.muted}>{canCheckIn ? "Check in when you start work. Check out when your shift ends." : "No check-in is needed today."}</p>}
            {(active || canCheckIn) && <form action={recordAttendance} className={styles.form}>
              <button name="event" value={active ? "out" : "in"} className={styles.button}>{active ? "Check out" : "Check in"}</button>
            </form>}
            <p className={styles.muted}>Signing out of your account does not end your shift.</p>
          </section>
          <section className={styles.card}>
            <h2>Daily update</h2>
            {updateEntry ? <><p className={styles.muted}>{dayLabel(updateEntry.work_date)}</p>
              <DailyForm entry={updateEntry} update={daily.data?.find((item) => item.work_date === updateEntry.work_date)} />
            </> : <p className={styles.muted}>Your update form opens after your first check-in.</p>}
          </section>
        </div>
        <div>
          <section className={styles.card}>
            <h2>Assignments</h2>
            {tasks.data?.length ? <ul className={styles.list}>{tasks.data.map((task) => <li className={styles.item} key={task.id}>
              <div className={styles.row}><h3>{task.title}</h3><span className={styles.status}>{TASK_STATES[task.status]}</span></div>
              {task.due_on && <p className={styles.muted}>Due {dayLabel(task.due_on)}</p>}
              {task.details && <p>{task.details}</p>}
              {(task.status === "todo" || task.status === "doing") && <form action={updateAssignment} className={styles.row}>
                <input name="assignment_id" type="hidden" value={task.id} />
                {task.status === "todo" && <button className={styles.secondary} name="progress" value="doing">Start</button>}
                <button className={styles.secondary} name="progress" value="submitted">Submit for review</button>
              </form>}
            </li>)}</ul> : <p className={styles.muted}>No assignments yet.</p>}
          </section>
          <section className={styles.card}>
            <h2>Leave requests</h2>
            {firstLeaveDay <= profile.ends_on && <form action={requestLeave} className={styles.form}>
              <div className={styles.fields}>
                <label>From<input name="first_day" type="date" required min={firstLeaveDay} max={profile.ends_on} /></label>
                <label>Through<input name="last_day" type="date" required min={firstLeaveDay} max={profile.ends_on} /></label>
              </div>
              <label>Reason<textarea name="reason" required maxLength={1000} /></label>
              <button className={styles.secondary}>Request leave</button>
            </form>}
            {leave.data?.length ? <ul className={styles.list}>{leave.data.map((item) => <li className={styles.item} key={item.id}>
              <div className={styles.row}><span>{dayLabel(item.start_date)} – {dayLabel(item.end_date)}</span><span className={styles.status}>{item.status}</span></div>
            </li>)}</ul> : <p className={styles.muted}>No requests submitted.</p>}
          </section>
        </div>
      </div>
      <section className={styles.card}>
        <h2>Recent attendance</h2>
        {entries.length ? <div className={styles.tableWrap}><table className={styles.table}>
          <thead><tr><th>Date</th><th>Check-in</th><th>Check-out</th><th>Time recorded</th><th>Daily update</th></tr></thead>
          <tbody>{entries.map((entry) => <tr key={entry.work_date}>
            <td>{dayLabel(entry.work_date)}</td>
            <td>{timeLabel(entry.checked_in_at)}{wasLate(entry) ? " · Late" : ""}</td>
            <td>{entry.checked_out_at ? timeLabel(entry.checked_out_at) : "Open"}</td>
            <td>{entry.checked_out_at ? durationLabel(entry.checked_in_at, entry.checked_out_at) : "—"}</td>
            <td>{daily.data?.some((item) => item.work_date === entry.work_date) ? "Saved" : "Pending"}</td>
          </tr>)}</tbody>
        </table></div> : <p className={styles.muted}>Attendance will appear here after check-in.</p>}
      </section>
      {daily.data?.some((entry) => entry.source === "whatsapp") && <section className={styles.card}>
        <h2>Updates recorded from WhatsApp</h2>
        <div className={styles.list}>{daily.data.filter((entry) => entry.source === "whatsapp").map((entry) => (
          <article key={entry.work_date} className={styles.item}>
            <h3>{dayLabel(entry.work_date)}</h3><p>{entry.completed}</p>
            {entry.blockers && <p><strong>Blockers</strong> {entry.blockers}</p>}
            {entry.next_steps && <p><strong>Next steps</strong> {entry.next_steps}</p>}
          </article>
        ))}</div>
      </section>}
      <section className={styles.card}>
        <h2>Internship guidelines</h2>
        <p>Be punctual, meet assignment deadlines, and keep company and team information confidential. Request leave in advance.</p>
        <p className={styles.muted}>For onboarding documents or your completion certificate, coordinate privately with your reporting manager.</p>
      </section>
    </div></section>
  );
}
