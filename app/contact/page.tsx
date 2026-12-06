import type { Metadata } from "next";
import { CompanyFrame, ContactPageContent } from "../../components/CompanySite";

export const metadata: Metadata = {
  title: "Contact",
  description: "Talk with NAZSATS about a software, website or digital marketing project.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <CompanyFrame active="/contact">
      <ContactPageContent />
    </CompanyFrame>
  );
}
