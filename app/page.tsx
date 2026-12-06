import type { Metadata } from "next";
import {
  CompanyFrame, CompanyHero, CompanyIntro, ContactStrip, ServicesGrid, WorkGrid,
} from "../components/CompanySite";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <CompanyFrame>
      <CompanyHero />
      <section className="company-container company-section" aria-labelledby="services-heading">
        <div className="company-section-heading">
          <h2 id="services-heading">What we <span className="gradient-text">do</span></h2>
        </div>
        <ServicesGrid />
      </section>
      <section className="company-banded" aria-labelledby="work-heading">
        <div className="company-container company-section">
          <div className="company-section-heading">
            <h2 id="work-heading">Selected <span className="gradient-text">work</span></h2>
          </div>
          <WorkGrid />
        </div>
      </section>
      <CompanyIntro />
      <ContactStrip />
    </CompanyFrame>
  );
}
