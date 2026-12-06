import type { Metadata } from "next";
import Link from "next/link";
import { CompanyFrame } from "../../../components/CompanySite";
import HiringStatusLookup from "../../../components/HiringStatusLookup";

export const metadata: Metadata = {
  title: "Application status",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function HiringStatusPage() {
  return (
    <CompanyFrame showChat={false}>
      <section className="hiring-status-shell company-container">
        <p className="company-kicker">NAZSATS careers</p>
        <h1>Application status</h1>
        <p>Use the private code shown when you submitted your application.</p>
        <HiringStatusLookup />
        <Link className="company-plain-link" href="/careers">Back to careers</Link>
      </section>
    </CompanyFrame>
  );
}
