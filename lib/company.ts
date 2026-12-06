export const company = {
  name: "NAZSATS",
  legalName: "NAZSATS Private Limited",
  url: "https://www.nazsats.com",
  email: "info@nazsats.com",
  description: "NAZSATS Private Limited builds LLM applications, secure web platforms and data systems, and helps teams plan for post-quantum cryptography.",
} as const;

export const services = [
  {
    id: "ai",
    title: "LLM apps & agents",
    text: "Build document assistants with retrieval-augmented generation and agents that use approved tools. We work with OpenAI and Claude.",
    methods: ["RAG", "LangGraph", "MCP"],
  },
  {
    id: "security",
    title: "Encryption & app security",
    text: "Design how your app encrypts data, manages keys and limits what each user or service can access.",
    methods: ["Threat modeling", "Access controls"],
  },
  {
    id: "quantum",
    title: "Post-quantum readiness",
    text: "Identify where your website uses public-key cryptography, test compatibility and plan a phased migration.",
    methods: ["Crypto inventory", "Migration planning"],
  },
  {
    id: "integrations",
    title: "Data & machine learning",
    text: "Build data pipelines, forecasting models and APIs that make results available to the teams that use them.",
    methods: ["Spark", "LightGBM", "MLflow"],
  },
  {
    id: "saas",
    title: "SaaS & internal tools",
    text: "Ship customer portals, dashboards and subscription products with role-based access built into the backend.",
    methods: ["FastAPI", "PostgreSQL", "Supabase"],
  },
  {
    id: "websites",
    title: "Websites & ecommerce",
    text: "Build company sites, online stores and landing pages your team can update.",
    methods: ["Next.js", "React", "TypeScript"],
  },
  {
    id: "blockchain",
    title: "Blockchain engineering",
    text: "Develop smart contracts, wallet integrations and apps that use on-chain data.",
    methods: ["Solidity", "EVM", "Wallets"],
  },
  {
    id: "marketing",
    title: "Digital marketing",
    text: "Improve search visibility, build campaign pages and see where inquiries come from.",
    methods: ["SEO", "Analytics"],
  },
] as const;

export const work = [
  { title: "NAZSATS AI Store Builder", type: "AI · Ecommerce", text: "Turns a plain-language brief into an editable storefront using structured model output.", art: "store" },
  { title: "Flight Delay Intelligence", type: "Data · Machine learning", text: "A data pipeline and forecasting API for estimating flight delays.", art: "forecast" },
  { title: "Blood Lab", type: "AI · Health tech", text: "Reads blood test reports from photos or PDFs and explains the results in plain language.", art: "report" },
] as const;
