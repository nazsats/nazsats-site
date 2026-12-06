export const company = {
  name: "NAZSATS",
  legalName: "NAZSATS Private Limited",
  url: "https://www.nazsats.com",
  email: "info@nazsats.com",
  github: "https://github.com/nazsats",
  description: "NAZSATS builds websites, SaaS products and AI tools, and provides blockchain development and digital marketing.",
} as const;

export const services = [
  { id: "ai", icon: "spark", title: "AI & automation", text: "Build AI assistants, search company documents and automate repetitive work." },
  { id: "saas", icon: "layers", title: "SaaS & internal tools", text: "Build customer portals, dashboards and subscription products." },
  { id: "blockchain", icon: "link", title: "Blockchain", text: "Develop smart contracts, wallet integrations and on-chain applications." },
  { id: "websites", icon: "web", title: "Websites & ecommerce", text: "Launch company websites, storefronts and landing pages that are easy to maintain." },
  { id: "marketing", icon: "signal", title: "Digital marketing", text: "Help customers find you with SEO, landing pages and campaign measurement." },
  { id: "integrations", icon: "data", title: "Data & integrations", text: "Connect your apps, clean up data and put the reports you need in one place." },
] as const;

export const work = [
  { title: "NAZSATS AI Store Builder", type: "AI · Ecommerce", text: "Turns a plain-language brief into a storefront you can edit.", art: "store" },
  { title: "Flight Delay Intelligence", type: "Data · Machine learning", text: "A data pipeline and forecasting API for estimating flight delays.", art: "forecast" },
  { title: "OTTER Protocol", type: "Blockchain", text: "A web app for connecting wallets, minting NFTs and community voting.", art: "protocol" },
] as const;
