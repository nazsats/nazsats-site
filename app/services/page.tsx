import type { Metadata } from "next";
import { CompanyFrame, ContactStrip, ServicesGrid } from "../../components/CompanySite";

export const metadata: Metadata = {
  title: "Services",
  description: "LLM applications, agent workflows, encryption, post-quantum readiness, SaaS, websites and data engineering.",
  alternates: { canonical: "/services" },
};

export default function ServicesPage() {
  return (
    <CompanyFrame active="/services">
      <section className="company-container company-subpage">
        <p className="company-kicker">Capabilities</p>
        <h1>What we build.</h1>
        <p>LLM systems, secure web platforms and the data pipelines that support them.</p>
        <ServicesGrid standalone />
      </section>
      <ContactStrip />
    </CompanyFrame>
  );
}
