import type { Metadata } from "next";
import { CompanyFrame, CompanyIntro, ContactStrip } from "../../components/CompanySite";

export const metadata: Metadata = {
  title: "Company",
  description: "NAZSATS Private Limited is an AI and software engineering company registered in Maharashtra, India.",
  alternates: { canonical: "/about" },
};

export default function CompanyPage() {
  return (
    <CompanyFrame active="/about">
      <CompanyIntro standalone />
      <ContactStrip />
    </CompanyFrame>
  );
}
