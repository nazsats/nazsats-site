import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { company } from "../lib/company";
import "./globals.css";
import "./company.css";
import "./company-interactions.css";

export const metadata: Metadata = {
  metadataBase: new URL(company.url),
  title: {
    default: "NAZSATS | Software & Digital Services",
    template: "%s | NAZSATS",
  },
  description: company.description,
  openGraph: {
    type: "website",
    siteName: company.name,
    title: "NAZSATS | Software & Digital Services",
    description: company.description,
  },
  twitter: { card: "summary_large_image" },
};

const organization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: company.name,
  legalName: company.legalName,
  url: company.url,
  logo: `${company.url}/brand/nazsats-mark.svg`,
  email: company.email,
  sameAs: [company.github],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="bg-dark-950 text-slate-400 antialiased">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organization) }} />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
