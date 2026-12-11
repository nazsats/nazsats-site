import type { Metadata } from "next";
import type { ReactNode } from "react";
import styles from "../interns/portal.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Private document vault", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function VaultLayout({ children }: { children: ReactNode }) {
  return <main className={styles.page}><div className={styles.shell}>{children}</div></main>;
}
