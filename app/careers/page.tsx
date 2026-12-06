import type { Metadata } from "next";
import Link from "next/link";
import { CompanyFrame } from "../../components/CompanySite";
import { CompanyArrow } from "../../components/CompanyIcon";
import HiringApplication from "../../components/HiringApplication";

export const metadata: Metadata = {
  title: "Careers",
  description: "Apply to NAZSATS Private Limited for internships, employment, freelance work or an ambassador role.",
  alternates: { canonical: "/careers" },
};

export default function CareersPage() {
  return (
    <CompanyFrame active="/careers" showChat={false}>
      <div className="hiring-shell company-container">
        <aside className="hiring-sidebar">
          <p className="company-kicker">Careers at NAZSATS</p>
          <h1>Build with us.</h1>
          <p>Apply for an internship, employment, freelance work or an ambassador role at NAZSATS Private Limited.</p>
          <div className="hiring-circuit" aria-hidden="true">
            <svg viewBox="0 0 280 156" fill="none">
              <path d="M30 34h57l28 44h51l27 44h57M30 122h57l28-44m51 0 27-44h57" stroke="currentColor" strokeWidth="1.2" />
              <path d="M58 34v88m164-88v88" stroke="currentColor" strokeOpacity=".45" strokeDasharray="4 6" />
              <rect x="118" y="56" width="44" height="44" rx="9" fill="#2e1d22" stroke="currentColor" strokeWidth="1.5" />
              <path d="m130 78 10-10 10 10-10 10z" stroke="currentColor" />
              <g fill="#ff907d"><circle cx="30" cy="34" r="3" /><circle cx="30" cy="122" r="3" /><circle cx="250" cy="34" r="3" /><circle cx="250" cy="122" r="3" /></g>
            </svg>
          </div>
          <p>After you submit, you’ll get a private code to follow your application.</p>
          <Link className="company-plain-link" href="/careers/status">Already applied? Check status <CompanyArrow /></Link>
        </aside>
        <HiringApplication />
      </div>
    </CompanyFrame>
  );
}
