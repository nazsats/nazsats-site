"use client";

import { useSyncExternalStore } from "react";
import { signInToVault } from "./actions";
import styles from "../interns/portal.module.css";

const tokenFromUrl = () => window.location.hash.slice(1);
function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export default function VaultSignIn() {
  const token = useSyncExternalStore(subscribe, tokenFromUrl, () => "");
  return token ? <form className={styles.form} action={signInToVault} onSubmit={() => window.history.replaceState(null, "", window.location.pathname)}>
    <input type="hidden" name="token" value={token} /><button className={styles.button}>Sign in with invitation</button>
  </form> : <p>Open the one-time sign-in link from the company owner.</p>;
}
