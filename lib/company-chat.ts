import { services } from "./company";

export const maxQuestionLength = 320;
export const maxContextLength = 140;

const topics = [
  {
    label: "AI services",
    question: "What AI services do you offer?",
    match: /^(?:ai(?: services)?|what ai services do you (?:offer|provide)|can you build an ai (?:assistant|chatbot))$/,
    answer: "We build AI assistants, searchable knowledge bases and automations for repetitive work. Tell us which task takes the most time today and we can suggest a starting point.",
  },
  {
    label: "Websites",
    question: "Can you build my website?",
    match: /^(?:websites?|can you build (?:my|a) website|do you (?:build|make) websites)$/,
    answer: "Yes. We build company websites, online stores and landing pages. Share what the site needs to do, any examples you like and when you'd like to launch.",
  },
  {
    label: "Pricing",
    question: "How do I get a quote?",
    match: /^(?:pricing|(?:how (?:do|can) i get|can i get) a quote|how much (?:do you charge|does a website cost))$/,
    answer: "Send a short project brief with your goals, must-have features and target date. We'll use that to discuss scope and a quote.",
  },
] as const;

export const chatTopics = topics.map(({ label, question }) => ({ label, question }));

const otherFaq = [
  {
    match: /^(?:hi|hello|hey|good (?:morning|afternoon|evening))$/,
    answer: "Hi! Ask me what NAZSATS builds, what to include in a project brief or how to get a quote.",
  },
  {
    match: /^(?:what (?:do you do|services do you (?:offer|provide))|(?:your )?services|what can you (?:build|help with))$/,
    answer: "NAZSATS builds AI tools, SaaS products, websites, ecommerce stores and blockchain apps. We also handle integrations and digital marketing.",
  },
  {
    match: /^(?:saas|what (?:saas|software) (?:services|products) do you (?:build|offer))$/,
    answer: services[1].text,
  },
  { match: /^(?:blockchain|what blockchain services do you offer)$/, answer: services[2].text },
  { match: /^(?:digital marketing|what digital marketing services do you offer)$/, answer: services[4].text },
  { match: /^(?:integrations|what integrations do you offer)$/, answer: services[5].text },
];

function normalizeQuestion(question: string) {
  return question.toLowerCase().trim().replace(/[.!?]+$/, "").replace(/\s+/g, " ").trimEnd();
}

export function getFaqAnswer(question: string) {
  const normalized = normalizeQuestion(question);
  return topics.find(({ match }) => match.test(normalized))?.answer
    ?? otherFaq.find(({ match }) => match.test(normalized))?.answer;
}
