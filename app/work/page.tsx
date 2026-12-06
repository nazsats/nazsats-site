import type { Metadata } from "next";
import { CompanyFrame, ContactStrip, WorkGrid } from "../../components/CompanySite";

export const metadata: Metadata = {
  title: "Work",
  description: "Selected NAZSATS projects in ecommerce, machine learning and health tech.",
  alternates: { canonical: "/work" },
};

export default function WorkPage() {
  return (
    <CompanyFrame active="/work">
      <section className="company-container company-subpage">
        <h1>Selected work</h1>
        <WorkGrid standalone />
      </section>
      <ContactStrip />
    </CompanyFrame>
  );
}
