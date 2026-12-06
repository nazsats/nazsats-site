export const company = {
  name: "NAZSATS",
  legalName: "NAZSATS Private Limited",
  url: "https://www.nazsats.com",
  email: "info@nazsats.com",
  github: "https://github.com/nazsats",
  description: "NAZSATS builds AI assistants, SaaS products, websites and blockchain apps, with digital marketing and data integrations.",
} as const;

export const services = [
  { id: "ai", title: "AI & automation", text: "AI assistants that search your documents, answer customers and take repetitive tasks off your plate." },
  { id: "saas", title: "SaaS & internal tools", text: "Subscription products, customer portals and dashboards for the way your business works." },
  { id: "blockchain", title: "Blockchain", text: "Smart contracts, wallet integrations and apps that use on-chain data." },
  { id: "websites", title: "Websites & ecommerce", text: "Company sites, online stores and landing pages you can update yourself." },
  { id: "marketing", title: "Digital marketing", text: "SEO, campaign landing pages and reporting that shows where inquiries come from." },
  { id: "integrations", title: "Data & integrations", text: "Connect the apps you already use and bring your data and reports together." },
] as const;

export const work = [
  { title: "NAZSATS AI Store Builder", type: "AI · Ecommerce", text: "Turns a plain-language brief into a storefront you can edit.", art: "store" },
  { title: "Flight Delay Intelligence", type: "Data · Machine learning", text: "A data pipeline and forecasting API for estimating flight delays.", art: "forecast" },
  { title: "Blood Lab", type: "AI · Health tech", text: "Reads blood test reports from photos or PDFs and explains the results in plain language.", art: "report" },
] as const;
