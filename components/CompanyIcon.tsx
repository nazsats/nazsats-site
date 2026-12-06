import type { ReactNode } from "react";
import type { services } from "../lib/company";

type Service = (typeof services)[number]["id"];

const serviceIcons: Record<Service, ReactNode> = {
  ai: (
    <>
      <rect x="7.5" y="7.5" width="17" height="17" rx="4" fill="currentColor" fillOpacity=".12" />
      <path d="M12 4v3.5m8-3.5v3.5M12 24.5V28m8-3.5V28M4 12h3.5m-3.5 8h3.5m17-8H28m-3.5 8H28" />
      <path d="M16 11c.7 3 2 4.3 5 5-3 .7-4.3 2-5 5-.7-3-2-4.3-5-5 3-.7 4.3-2 5-5Z" fill="currentColor" stroke="none" />
    </>
  ),
  saas: (
    <>
      <rect x="10" y="4" width="18" height="17" rx="3" fill="currentColor" fillOpacity=".12" />
      <path d="M10 9h18" />
      <rect x="4" y="11" width="18" height="17" rx="3" className="company-glyph-cutout" />
      <path d="M4 16h18m-13 4h4v4H9z" fill="currentColor" fillOpacity=".16" />
      <path d="M16 20h2m-2 4h2" />
    </>
  ),
  blockchain: (
    <>
      <path d="M16 3.5 23 7.5v8L16 19.5l-7-4v-8Z" fill="currentColor" fillOpacity=".13" />
      <path d="m9 7.5 7 4 7-4m-7 4v8m0 0v3m-8 0h16" />
      <path d="m7 21 3 1.75v3.5L7 28l-3-1.75v-3.5Zm18 0 3 1.75v3.5L25 28l-3-1.75v-3.5Z" className="company-glyph-cutout" />
    </>
  ),
  websites: (
    <>
      <rect x="3.5" y="5.5" width="25" height="21" rx="4" />
      <path d="M7.5 5.5h17a4 4 0 0 1 4 4v2h-25v-2a4 4 0 0 1 4-4Z" fill="currentColor" fillOpacity=".13" />
      <path d="M8 8.5h.1m3 0h.1m.6 7-3.5 3 3.5 3m8.4-6 3.5 3-3.5 3m-3-6.4-2.4 6.8" />
    </>
  ),
  marketing: (
    <>
      <path d="M4 29h24" />
      <path d="M6 29v-6h4v6m4 0V19h4v10m4 0V15h4v14" fill="currentColor" fillOpacity=".14" />
      <path d="M6 16c6.5 0 13-3.3 18-9.5m-4.5 0H24V11" />
    </>
  ),
  integrations: (
    <>
      <rect x="3.5" y="5.5" width="6" height="6" rx="1.5" fill="currentColor" fillOpacity=".16" />
      <rect x="3.5" y="20.5" width="6" height="6" rx="1.5" fill="currentColor" fillOpacity=".16" />
      <path d="M9.5 8.5h3a2.5 2.5 0 0 1 2.5 2.5v10a2.5 2.5 0 0 1-2.5 2.5h-3M15 16h4" />
      <path d="M19 10v12c0 1.7 2.2 3 5 3s5-1.3 5-3V10" fill="currentColor" fillOpacity=".12" />
      <ellipse cx="24" cy="10" rx="5" ry="3" className="company-glyph-cutout" />
      <path d="M19 16c0 1.7 2.2 3 5 3s5-1.3 5-3" />
    </>
  ),
};

export function CompanyIcon({ name }: { name: Service }) {
  return (
    <svg className="company-glyph" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {serviceIcons[name]}
    </svg>
  );
}

export function CompanyArrow({ down = false }: { down?: boolean }) {
  return (
    <svg className="company-arrow" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={down ? "M10 4v12m-4-4 4 4 4-4" : "M5 15 15 5M7 5h8v8"} />
    </svg>
  );
}
