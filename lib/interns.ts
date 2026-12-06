export const TIME_ZONE = "Asia/Kolkata";
export const DOCUMENTS = {
  resume: "Updated résumé",
  pan: "PAN card",
  aadhaar: "Aadhaar card",
  college_id: "College ID",
  photo: "Passport-size photo",
} as const;
export const DOC_STATES = ["pending", "received", "verified"] as const;
export const TASK_STATES = { todo: "To do", doing: "In progress", submitted: "Submitted", done: "Done" } as const;
export const STAFF_TYPES = { intern: "Intern", employee: "Employee", hr_intern: "HR intern" } as const;

export type Profile = {
  id: string;
  full_name: string;
  email: string;
  role_title: string;
  starts_on: string;
  ends_on: string | null;
  shift_start: string;
  shift_end: string;
  enabled: boolean;
  worker_type: keyof typeof STAFF_TYPES;
  access_approved_at: string | null;
  auth_user_id: string | null;
  document_status: Partial<Record<keyof typeof DOCUMENTS, typeof DOC_STATES[number]>>;
};
export type PortalBrowser = {
  id: string;
  intern_id: string;
  label: string;
  browser_details: string;
  status: "pending" | "approved" | "revoked";
  requested_at: string;
  reviewed_at: string | null;
  last_used_at: string | null;
};
export type Attendance = {
  intern_id: string;
  work_date: string;
  checked_in_at: string;
  checked_out_at: string | null;
  scheduled_start: string;
  scheduled_end: string;
};
export type DailyUpdate = {
  intern_id: string;
  work_date: string;
  completed: string;
  blockers: string;
  next_steps: string;
  source: "portal" | "whatsapp";
};
export type Leave = {
  id: string;
  intern_id: string;
  start_date: string;
  end_date: string;
  reason: string;
  status: "pending" | "approved" | "declined";
};
export type Assignment = {
  id: string;
  intern_id: string;
  title: string;
  details: string;
  due_on: string | null;
  status: keyof typeof TASK_STATES;
};

const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
});
const clockFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit", hour12: true,
});
const dayLabelFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "UTC", day: "numeric", month: "short", year: "numeric",
});

export function todayInIndia(now = new Date()) {
  const fields = Object.fromEntries(dayFormatter.formatToParts(now).map(({ type, value }) => [type, value]));
  return `${fields.year}-${fields.month}-${fields.day}`;
}

export function dayLabel(day: string) {
  return dayLabelFormatter.format(new Date(`${day}T00:00:00Z`));
}

export function timeLabel(value: string) {
  return clockFormatter.format(new Date(value));
}

export function shiftLabel(profile: Pick<Profile, "shift_start" | "shift_end">) {
  return `${timeLabel(`2000-01-01T${profile.shift_start}+05:30`)} – ${timeLabel(`2000-01-01T${profile.shift_end}+05:30`)} IST`;
}

export function dayIsValid(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const stamp = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(stamp.getTime()) && stamp.toISOString().slice(0, 10) === value;
}

export function isWorkDay(profile: Pick<Profile, "starts_on" | "ends_on" | "enabled">, day: string) {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  return profile.enabled && day >= profile.starts_on && (!profile.ends_on || day <= profile.ends_on) && weekday >= 1 && weekday <= 5;
}

export function durationLabel(inTime: string, outTime: string) {
  const minutes = Math.max(0, Math.floor((Date.parse(outTime) - Date.parse(inTime)) / 60000));
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export function attendanceLabel(profile: Profile, day: string, entry?: Attendance, onLeave = false, now = new Date()) {
  if (entry?.checked_out_at) return "Checked out";
  if (entry) return "Checked in";
  if (onLeave) return "On leave";
  if (!isWorkDay(profile, day)) return "Off schedule";
  const start = new Date(`${day}T${profile.shift_start}+05:30`);
  const end = new Date(`${day}T${profile.shift_end}+05:30`);
  if (now < start) return "Upcoming";
  return now >= end ? "No attendance" : "Awaiting check-in";
}

export function wasLate(entry: Attendance) {
  return Date.parse(entry.checked_in_at) > Date.parse(`${entry.work_date}T${entry.scheduled_start}+05:30`);
}

export function emailIsValid(value: string) {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function readField(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

type ProfileInput = Pick<Profile, "email" | "full_name" | "role_title" | "starts_on" | "ends_on" | "shift_start" | "shift_end" | "document_status" | "worker_type">;

export function parseProfile(input: Record<string, unknown>): ProfileInput | null {
  const val = (key: string, fallback = "") => typeof input[key] === "string" ? input[key].trim() : fallback;
  const email = val("email").toLowerCase();
  const full_name = val("full_name");
  const role_title = val("role_title");
  const starts_on = val("starts_on");
  const ends_on = val("ends_on") || null;
  const shift_start = val("shift_start", "12:00");
  const shift_end = val("shift_end", "16:00");
  const worker_type = val("worker_type", "intern");
  const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
  if (!emailIsValid(email) || !full_name || full_name.length > 120 || role_title.length > 120
    || !dayIsValid(starts_on) || (ends_on ? !dayIsValid(ends_on) || starts_on > ends_on : worker_type !== "employee")
    || !clock.test(shift_start) || !clock.test(shift_end) || shift_start >= shift_end
    || (worker_type !== "intern" && worker_type !== "employee" && worker_type !== "hr_intern")) return null;

  const document_status: ProfileInput["document_status"] = {};
  if (input.document_status && typeof input.document_status === "object") {
    for (const key of Object.keys(DOCUMENTS) as (keyof typeof DOCUMENTS)[]) {
      const status = (input.document_status as Record<string, unknown>)[key];
      if (status === "pending" || status === "received" || status === "verified") document_status[key] = status;
    }
  }
  return { email, full_name, role_title, starts_on, ends_on, shift_start, shift_end, document_status, worker_type };
}
