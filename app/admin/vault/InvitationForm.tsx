"use client";

import { useActionState } from "react";
import { issueVaultInvitation } from "./actions";
import styles from "../../interns/portal.module.css";

export default function InvitationForm({ email, lastDay, today }: { email: string; lastDay: string; today: string }) {
  const [result, action, pending] = useActionState(issueVaultInvitation, {});
  return <form className={styles.form} action={action}>
    <label>HR account email<input type="email" name="email" defaultValue={email} maxLength={254} required /></label>
    <label>Last day of access (IST)<input type="date" name="last_day" defaultValue={lastDay} min={today} required /></label>
    <button className={styles.button} disabled={pending}>{pending ? "Creating…" : "Create one-time sign-in link"}</button>
    {result.error && <p role="alert">{result.error}</p>}
    {result.url && <label>Copy and share privately<input readOnly value={result.url} onFocus={(event) => event.target.select()} /></label>}
  </form>;
}
