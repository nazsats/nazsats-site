export const tracks = {
  engineering: {
    label: "Software & AI engineering",
    questions: [
      "What did you build on a recent project, and which part did you own?",
      "Why did you choose that implementation over another option?",
      "How did you test that your work did what it needed to do?",
      "What would you improve if you had one more day on the project?",
    ],
  },
  design: {
    label: "Product & visual design",
    questions: [
      "Which piece of work best shows your design skills, and what did you own?",
      "Who was it for and what problem were you solving?",
      "How did feedback or testing change one of your design decisions?",
      "What would you improve if you had one more day on the project?",
    ],
  },
  marketing: {
    label: "Marketing & social media",
    questions: [
      "Describe a campaign, content series or account you worked on. What did you own?",
      "Who was the audience and why did you choose that channel?",
      "What did you measure, and what did you learn from it?",
      "What would you change for the next campaign or piece of content?",
    ],
  },
  data: {
    label: "Data & analytics",
    questions: [
      "Describe a data project or analysis. What did you own?",
      "What data did you work with and how did you check its quality?",
      "How did you check that your conclusion or model was reliable?",
      "What would you improve if you had one more day on the project?",
    ],
  },
  operations: {
    label: "Operations, community & partnerships",
    questions: [
      "Describe a team, community or project you supported. What was your role?",
      "How did you organize the work or communicate with the people involved?",
      "How did you know your approach was working?",
      "What would you do differently next time?",
    ],
  },
  other: {
    label: "Another area",
    questions: [
      "What kind of work would you like to do with NAZSATS?",
      "Describe a recent project or practice exercise and your contribution.",
      "How did you judge whether the work met its goal?",
      "What would you improve if you did it again?",
    ],
  },
} as const;

export const engagements = {
  internship: "Internship",
  full_time: "Full-time employment",
  part_time: "Part-time employment",
  freelance: "Freelance / side project",
  ambassador: "Ambassador",
} as const;

export const hiringStatuses = {
  pending: "Pending review",
  reviewing: "Under review",
  shortlisted: "Shortlisted",
  selected: "Selected",
  rejected: "Not selected",
} as const;

export const linkFields = {
  linkedin: "LinkedIn",
  github: "GitHub",
  portfolio: "Portfolio or work samples",
  website: "Personal website",
  resume: "Résumé link",
} as const;

export type HiringTrack = keyof typeof tracks;
export type HiringStatus = keyof typeof hiringStatuses;
export type Engagement = keyof typeof engagements;

export const questionCount = 4;
export const maxAnswerLength = 1000;
export const receiptPattern = /^[A-Za-z0-9_-]{43}$/;

export function isTrack(value: unknown): value is HiringTrack {
  return typeof value === "string" && Object.hasOwn(tracks, value);
}

export function isEngagement(value: unknown): value is Engagement {
  return typeof value === "string" && Object.hasOwn(engagements, value);
}

export function isHiringStatus(value: unknown): value is HiringStatus {
  return typeof value === "string" && Object.hasOwn(hiringStatuses, value);
}

const topicWords = {
  "web applications": /\b(?:react|next\.?js|frontend|web app|html|css)\b/i,
  "backend and APIs": /\b(?:backend|api|fastapi|node\.?js|postgresql|supabase)\b/i,
  "LLM tools": /\b(?:llm|rag|chatbot|openai|langgraph|ai agent)\b/i,
  "security and access": /\b(?:encryption|auth|security|permissions)\b/i,
  "interface design": /\b(?:figma|wireframe|user interface|ui|ux|prototype)\b/i,
  "brand and visual design": /\b(?:design|brand|logo|illustration|photoshop)\b/i,
  "content and social": /\b(?:social media|instagram|video|content|copywriting)\b/i,
  "campaigns and SEO": /\b(?:seo|marketing|campaign|ads|growth)\b/i,
  "data and reporting": /\b(?:data|sql|python|analytics|reporting|dashboard)\b/i,
  "community and operations": /\b(?:operations|community|events|partnerships|support)\b/i,
} as const;

export function getHiringTopics(text: string) {
  return Object.entries(topicWords).filter(([, match]) => match.test(text)).map(([topic]) => topic).slice(0, 4);
}

export function filterHiringTopics(value: unknown) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((topic): topic is string =>
    typeof topic === "string" && Object.hasOwn(topicWords, topic)))].slice(0, 4);
}
