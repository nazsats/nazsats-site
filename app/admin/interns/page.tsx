import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import AdminNav from "../AdminNav";
import { signOut } from "../actions";
import { getSiteAdmin } from "../../../lib/supabase/server";
import { getServiceClient } from "../../../lib/supabase/service";
import {
  type Profile, type Attendance, type DailyUpdate, type Leave, type Assignment,
  TASK_STATES, DOC_STATES, DOCUMENTS, attendanceLabel, dayIsValid, dayLabel,
  durationLabel, isUuid, shiftLabel, timeLabel, todayInIndia, wasLate,
} from "../../../lib/interns";
import styles from "../../interns/portal.module.css";
import { addAssignment, addIntern, decideLeave, editIntern, importInterns, recordWhatsAppUpdate, reviewAssignment } from "./actions";

export const metadata: Metadata = {
  title: "HR admin",
  robots: { index: false, follow: false },
  alternates: { canonical: "/admin/interns" },
  referrer: "no-referrer",
};
export const dynamic = "force-dynamic";

const messages: Record<string, string> = {
  invalid_profile: "Check the name, email, placement dates and shift hours.",
  duplicate: "An intern with that email already exists.",
  profile_saved: "Intern profile saved.",
  invalid_import: "Choose a valid roster JSON file with unique email addresses and schedules.",
  imported: "Roster imported. Existing profiles were preserved.",
  invalid: "Check the required fields and try again.",
  save_error: "The change could not be saved. Refresh and try again.",
  assignment_added: "Assignment created.",
  assignment_reviewed: "Assignment review saved.",
  leave_reviewed: "Leave decision saved.",
  outside_placement: "The update date must fall within the placement.",
  update_exists: "An update is already recorded for this intern and date.",
  whatsapp_saved: "WhatsApp update saved without creating attendance.",
};

function ProfileFields({ profile, today }: { profile?: Profile; today: string }) {
  return <>
    <div className={styles.fields}>
      <label>Full name<input name="full_name" required maxLength={120} defaultValue={profile?.full_name} /></label>
      {profile ? <label>Email<input value={profile.email} readOnly /></label>
        : <label>Joining email<input type="email" name="email" required maxLength={254} /></label>}
      <label>Internship role<input name="role_title" maxLength={120} defaultValue={profile?.role_title} /></label>
    </div>
    <div className={styles.fields}>
      <label>Joining date<input type="date" name="starts_on" required defaultValue={profile?.starts_on ?? today} /></label>
      <label>Last placement date<input type="date" name="ends_on" required defaultValue={profile?.ends_on} /></label>
      <label>Shift start (IST)<input type="time" name="shift_start" required defaultValue={profile?.shift_start.slice(0, 5) ?? "12:00"} /></label>
      <label>Shift end (IST)<input type="time" name="shift_end" required defaultValue={profile?.shift_end.slice(0, 5) ?? "16:00"} /></label>
    </div>
  </>;
}

function InternDetail({
  profile, today, shifts, updates, assignments, leaves,
}: { profile: Profile; today: string; shifts: Attendance[]; updates: DailyUpdate[]; assignments: Assignment[]; leaves: Leave[] }) {
  const dateMax = today <= profile.ends_on ? today : profile.ends_on;
  return <>
    <section className={styles.card}>
      <h2>{profile.full_name}</h2>
      <p className={styles.muted}>Monday–Friday · {shiftLabel(profile)} · {dayLabel(profile.starts_on)} – {dayLabel(profile.ends_on)}</p>
      <details className={styles.details}>
        <summary>Edit placement and onboarding status</summary>
        <form className={styles.form} action={editIntern}>
          <input type="hidden" name="id" value={profile.id} />
          <ProfileFields profile={profile} today={today} />
          <label className={styles.checkbox}><input type="checkbox" name="enabled" defaultChecked={profile.enabled} /> Allow portal access</label>
          <h3>Document checklist</h3>
          <p className={styles.muted}>Record receipt and review status. Store identity documents only in your approved private records.</p>
          <div className={styles.fields}>{(Object.entries(DOCUMENTS) as [keyof typeof DOCUMENTS, string][]).map(([name, label]) =>
            <label key={name}>{label}<select name={name} defaultValue={profile.document_status[name] ?? "pending"}>
              {DOC_STATES.map((status) => <option key={status} value={status}>{status[0].toUpperCase() + status.slice(1)}</option>)}
            </select></label>)}</div>
          <button className={styles.button}>Save profile</button>
        </form>
      </details>
    </section>
    <div className={styles.grid}>
      <div>
        <section className={styles.card}>
          <h2>Daily updates</h2>
          {dateMax >= profile.starts_on && <details className={styles.details}>
            <summary>Record a past WhatsApp update</summary>
            <form action={recordWhatsAppUpdate} className={styles.form}>
              <input type="hidden" name="intern_id" value={profile.id} />
              <label>Original update date (IST)<input name="work_date" type="date" required min={profile.starts_on} max={dateMax} /></label>
              <label>Work completed<textarea name="completed" required maxLength={3000} /></label>
              <label>Blockers<textarea name="blockers" maxLength={2000} /></label>
              <label>Next steps<textarea name="next_steps" maxLength={2000} /></label>
              <button className={styles.button}>Save WhatsApp update</button>
            </form>
          </details>}
          {updates.length ? <div className={styles.list}>{updates.map((update) => (
            <article key={update.work_date} className={styles.item}>
              <div className={styles.row}>
                <h3>{dayLabel(update.work_date)}</h3><span className={styles.status}>{update.source === "whatsapp" ? "WhatsApp" : "Portal"}</span>
              </div>
              <p>{update.completed}</p>
              {update.blockers && <p><strong>Blockers</strong> {update.blockers}</p>}
              {update.next_steps && <p><strong>Next steps</strong> {update.next_steps}</p>}
            </article>
          ))}</div> : <p className={styles.muted}>No updates recorded.</p>}
        </section>
        <section className={styles.card}>
          <h2>Attendance history</h2>
          {shifts.length ? <div className={styles.tableWrap}><table className={styles.table}>
            <thead><tr><th>Workday</th><th>In</th><th>Out</th><th>Duration</th></tr></thead>
            <tbody>{shifts.map((entry) => <tr key={entry.work_date}>
              <td>{dayLabel(entry.work_date)}</td>
              <td>{timeLabel(entry.checked_in_at)}{wasLate(entry) ? " · Late" : ""}</td>
              <td>{entry.checked_out_at ? timeLabel(entry.checked_out_at) : "Open"}</td>
              <td>{entry.checked_out_at ? durationLabel(entry.checked_in_at, entry.checked_out_at) : "—"}</td>
            </tr>)}</tbody>
          </table></div> : <p className={styles.muted}>No attendance recorded.</p>}
        </section>
      </div>
      <div>
        <section className={styles.card}>
          <h2>Assignments</h2>
          <details className={styles.details}>
            <summary>Assign a task</summary>
            <form action={addAssignment} className={styles.form}>
              <input name="intern_id" type="hidden" value={profile.id} />
              <label>Title<input name="title" required maxLength={160} /></label>
              <label>Instructions<textarea name="details" maxLength={3000} /></label>
              <label>Due date<input type="date" name="due_on" /></label>
              <button className={styles.button}>Add assignment</button>
            </form>
          </details>
          {assignments.length ? <ul className={styles.list}>{assignments.map((task) => <li className={styles.item} key={task.id}>
            <div className={styles.row}><h3>{task.title}</h3><span className={styles.status}>{TASK_STATES[task.status]}</span></div>
            {task.due_on && <p className={styles.muted}>Due {dayLabel(task.due_on)}</p>}{task.details && <p>{task.details}</p>}
            {task.status === "submitted" && <form className={styles.row} action={reviewAssignment}>
              <input name="intern_id" type="hidden" value={profile.id} /><input name="id" type="hidden" value={task.id} />
              <button name="status" value="done" className={styles.button}>Mark done</button>
              <button name="status" value="doing" className={styles.secondary}>Return to intern</button>
            </form>}
          </li>)}</ul> : <p className={styles.muted}>No assignments yet.</p>}
        </section>
        <section className={styles.card}>
          <h2>Leave</h2>
          {leaves.length ? <ul className={styles.list}>{leaves.map((leave) => <li className={styles.item} key={leave.id}>
            <div className={styles.row}><h3>{dayLabel(leave.start_date)} – {dayLabel(leave.end_date)}</h3><span className={styles.status}>{leave.status}</span></div>
            <p>{leave.reason}</p>
            {leave.status === "pending" && <form className={styles.row} action={decideLeave}>
              <input name="intern_id" type="hidden" value={profile.id} /><input name="id" type="hidden" value={leave.id} />
              <button name="status" value="approved" className={styles.button}>Approve</button>
              <button name="status" value="declined" className={styles.secondary}>Decline</button>
            </form>}
          </li>)}</ul> : <p className={styles.muted}>No leave requests.</p>}
        </section>
      </div>
    </div>
  </>;
}

export default async function HRDashboard({ searchParams }: { searchParams: Promise<{ date?: string; intern?: string; status?: string }> }) {
  if (!(await getSiteAdmin())) redirect("/admin/login");
  const params = await searchParams;
  const today = todayInIndia();
  const date = params.date && dayIsValid(params.date) ? params.date : today;
  const db = getServiceClient();
  const { data, error } = await db.from("intern_profiles").select("*").order("full_name").returns<Profile[]>();
  const roster = data ?? [];
  const profile = params.intern && isUuid(params.intern) ? roster.find((item) => item.id === params.intern) : undefined;
  const [attendance, updatesForDay, leaveForDay, pending] = error ? [] : await Promise.all([
    db.from("intern_attendance").select("*").eq("work_date", date).returns<Attendance[]>(),
    db.from("intern_daily_updates").select("intern_id,source").eq("work_date", date).returns<Pick<DailyUpdate, "intern_id" | "source">[]>(),
    db.from("intern_leave_requests").select("intern_id").eq("status", "approved").lte("start_date", date).gte("end_date", date).returns<Pick<Leave, "intern_id">[]>(),
    db.from("intern_leave_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);
  const detail = profile ? await Promise.all([
    db.from("intern_attendance").select("*").eq("intern_id", profile.id).order("work_date", { ascending: false }).returns<Attendance[]>(),
    db.from("intern_daily_updates").select("*").eq("intern_id", profile.id).order("work_date", { ascending: false }).returns<DailyUpdate[]>(),
    db.from("intern_assignments").select("*").eq("intern_id", profile.id).order("created_at", { ascending: false }).returns<Assignment[]>(),
    db.from("intern_leave_requests").select("*").eq("intern_id", profile.id).order("start_date", { ascending: false }).returns<Leave[]>(),
  ]) : null;
  const hasError = !!error || [attendance, updatesForDay, leaveForDay, pending, ...(detail ?? [])].some((item) => item?.error);
  const sessions = attendance?.data ?? [];
  const dayUpdates = updatesForDay?.data ?? [];
  const notice = params.status && messages[params.status];

  return <section className={styles.page}><div className={styles.shell}>
    <AdminNav signOut={signOut} />
    <header className={styles.hero}>
      <div><p className={styles.kicker}>NAZSATS HR</p><h1>Intern operations</h1><p>Attendance, daily work, onboarding, and leave.</p></div>
      <Link className={styles.secondary} href="/interns">Intern portal</Link>
    </header>
    {notice && <p className={styles.notice} role="status">{notice}</p>}
    {hasError ? <p className={styles.notice} role="status">
      {error?.code === "PGRST205" || error?.code === "42P01"
        ? "Run supabase/intern-portal.sql in this site's Supabase project to enable the HR dashboard."
        : "Some HR records could not be loaded. Check your Supabase configuration and try again."}
    </p> : <>
      <dl className={styles.metrics}>
        <div className={styles.metric}><dt>Enabled profiles</dt><dd>{roster.filter((item) => item.enabled).length}</dd></div>
        <div className={styles.metric}><dt>Open shifts on selected date</dt><dd>{sessions.filter((item) => !item.checked_out_at).length}</dd></div>
        <div className={styles.metric}><dt>Daily updates on selected date</dt><dd>{dayUpdates.length}</dd></div>
        <div className={styles.metric}><dt>Leave awaiting review</dt><dd>{pending?.count ?? 0}</dd></div>
      </dl>
      <section className={styles.card}>
        <h2>Team roster</h2>
        <form className={styles.row}>
          <label>Attendance date (IST)<input name="date" type="date" defaultValue={date} required /></label>
          {profile && <input type="hidden" name="intern" value={profile.id} />}
          <button className={styles.secondary}>Show day</button>
        </form>
        {roster.length ? <div className={styles.tableWrap}><table className={styles.table}>
          <thead><tr><th>Intern</th><th>Shift</th><th>Attendance</th><th>Time recorded</th><th>Daily update</th><th>Onboarding</th></tr></thead>
          <tbody>{roster.map((item) => {
            const shift = sessions.find((row) => row.intern_id === item.id);
            const update = dayUpdates.find((row) => row.intern_id === item.id);
            const state = attendanceLabel(item, date, shift, leaveForDay?.data?.some((row) => row.intern_id === item.id));
            const verified = Object.values(item.document_status).filter((value) => value === "verified").length;
            return <tr key={item.id}>
              <td><Link href={`/admin/interns?date=${date}&intern=${item.id}`}>{item.full_name}</Link></td>
              <td>{shiftLabel(item)}</td>
              <td><span className={styles.status} data-tone={state === "Checked in" ? "positive" : state === "No attendance" ? "attention" : undefined}>{state}</span>{shift && wasLate(shift) ? " · Late" : ""}</td>
              <td>{shift?.checked_out_at ? durationLabel(shift.checked_in_at, shift.checked_out_at) : "—"}</td>
              <td>{update ? update.source === "whatsapp" ? "WhatsApp" : "Portal" : "—"}</td>
              <td>{verified}/{Object.keys(DOCUMENTS).length} verified</td>
            </tr>;
          })}</tbody>
        </table></div> : <p className={styles.muted}>Import the prepared roster or add an intern below.</p>}
      </section>
      {profile && detail && <InternDetail profile={profile} today={today} shifts={detail[0].data ?? []} updates={detail[1].data ?? []}
        assignments={detail[2].data ?? []} leaves={detail[3].data ?? []} />}
      <section className={styles.card}>
        <h2>Manage roster</h2>
        <details className={styles.details}>
          <summary>Add an intern</summary>
          <form className={styles.form} action={addIntern}><ProfileFields today={today} /><button className={styles.button}>Add intern</button></form>
        </details>
        <details className={styles.details}>
          <summary>Import the private roster</summary>
          <form className={styles.form} action={importInterns}>
            <label>Roster JSON<input type="file" name="roster" accept=".json,application/json" required /></label>
            <p className={styles.muted}>Use the roster file prepared from the joining emails. Matching email addresses are skipped.</p>
            <button className={styles.button}>Import roster</button>
          </form>
        </details>
      </section>
    </>}
  </div></section>;
}
