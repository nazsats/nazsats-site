"use client";

import { useActionState } from "react";
import { issueReviewLink } from "./actions";
import styles from "../../interns/portal.module.css";

export default function IssueReviewLink() {
  const [state, issue, pending] = useActionState(issueReviewLink, {});
  return <>
    <form action={issue} className={styles.form}>
      <button className={styles.button} disabled={pending}>{pending ? "Creating…" : "Create reviewer link"}</button>
    </form>
    {state.error && <p className={styles.notice} role="alert">{state.error}</p>}
    {state.url && <label className="mt-3">Copy this link for your reviewer<input readOnly value={state.url} onFocus={(event) => event.target.select()} /></label>}
  </>;
}
