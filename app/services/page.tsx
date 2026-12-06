import type { Metadata } from "next";
import { CompanyFrame, ContactStrip, ServicesGrid } from "../../components/CompanySite";

export const metadata: Metadata = {
  title: "Services",
  description: "AI automation, SaaS development, blockchain, websites, digital marketing and data integrations.",
  alternates: { canonical: "/services" },
};

export default function ServicesPage() {
  return (
    <CompanyFrame active="/services">
      <section className="company-container company-subpage">
        <h1>Services</h1>
        <ServicesGrid standalone />
      </section>
      <ContactStrip />
    </CompanyFrame>
  );
}
