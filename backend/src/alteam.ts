import express from "express";
import { createAgent, tool, toolStrategy } from "langchain";
import * as z from "zod";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import dotenv from "dotenv";
import { ChatMistralAI } from "@langchain/mistralai";
import * as fs from "fs";

dotenv.config();

const model = new ChatMistralAI({
  model: "mistral-small-latest",
  temperature: 0.1,
  apiKey: process.env.MISTRAL_API_KEY as string,
});

type Talent = {
  id: string;
  name: string;
  role: string;
  skills: string[];
  seniority: "junior" | "mid" | "senior";
  ratePerDayGBP: number;
};

const TALENTS: Talent[] = [
  {
    id: "t1",
    name: "Ava Thompson",
    role: "Full-stack Developer",
    skills: ["TypeScript", "React", "Next.js", "Node.js", "PostgreSQL"],
    seniority: "senior",
    ratePerDayGBP: 600,
  },
  {
    id: "t2",
    name: "Leo Martinez",
    role: "Backend Engineer",
    skills: ["Node.js", "Express", "MongoDB", "GraphQL", "Docker"],
    seniority: "mid",
    ratePerDayGBP: 450,
  },
  {
    id: "t3",
    name: "Mia Patel",
    role: "UXUI Designer",
    skills: ["Figma", "Design Systems", "User Research", "Prototyping"],
    seniority: "senior",
    ratePerDayGBP: 550,
  },
  {
    id: "t4",
    name: "Noah Wilson",
    role: "AI Engineer",
    skills: ["Python", "LangChain", "OpenAI", "Gemini", "Vector DBs"],
    seniority: "mid",
    ratePerDayGBP: 500,
  },
  {
    id: "t5",
    name: "Sofia Rossi",
    role: "Fractional CTO",
    skills: ["Architecture", "Cloud", "Security", "Hiring", "Coaching"],
    seniority: "senior",
    ratePerDayGBP: 900,
  },
  {
    id: "t6",
    name: "Ethan Kim",
    role: "Web Developer",
    skills: ["Webflow", "Framer", "CSS", "Accessibility"],
    seniority: "mid",
    ratePerDayGBP: 400,
  },
  {
    id: "t7",
    name: "Grace Nguyen",
    role: "Frontend Engineer",
    skills: ["React", "Next.js", "TypeScript", "CSS"],
    seniority: "senior",
    ratePerDayGBP: 550,
  },
  {
    id: "t8",
    name: "Daniel Carter",
    role: "Mobile Developer",
    skills: ["React Native", "iOS", "Android", "TypeScript"],
    seniority: "mid",
    ratePerDayGBP: 475,
  },
  {
    id: "t9",
    name: "Isabella Moretti",
    role: "iOS Engineer",
    skills: ["Swift", "UIKit", "Xcode", "Core Data"],
    seniority: "senior",
    ratePerDayGBP: 650,
  },
  {
    id: "t10",
    name: "Raj Singh",
    role: "Android Engineer",
    skills: ["Kotlin", "Jetpack", "Gradle", "Compose"],
    seniority: "mid",
    ratePerDayGBP: 520,
  },
  {
    id: "t11",
    name: "Emily Brown",
    role: "Product Manager",
    skills: ["Roadmapping", "Discovery", "Analytics", "Stakeholder Management"],
    seniority: "senior",
    ratePerDayGBP: 700,
  },
  {
    id: "t12",
    name: "Jonas Weber",
    role: "Product Designer",
    skills: ["Figma", "User Research", "Design Systems", "Prototyping"],
    seniority: "mid",
    ratePerDayGBP: 500,
  },
  {
    id: "t13",
    name: "Priya Sharma",
    role: "Full-stack Developer",
    skills: ["Django", "React", "PostgreSQL", "Docker"],
    seniority: "mid",
    ratePerDayGBP: 520,
  },
  {
    id: "t14",
    name: "Mark O'Connor",
    role: "Frontend Engineer",
    skills: ["Vue", "Nuxt", "TypeScript", "CSS"],
    seniority: "mid",
    ratePerDayGBP: 480,
  },
  {
    id: "t15",
    name: "Liu Wei",
    role: "Backend Engineer",
    skills: ["Go", "PostgreSQL", "gRPC", "Docker"],
    seniority: "senior",
    ratePerDayGBP: 650,
  },
  {
    id: "t16",
    name: "Carla Fernandez",
    role: "QA Engineer",
    skills: ["Cypress", "Playwright", "Test Automation", "API Testing"],
    seniority: "mid",
    ratePerDayGBP: 420,
  },
  {
    id: "t17",
    name: "Omar Ali",
    role: "DevOps Engineer",
    skills: ["AWS", "Terraform", "Docker", "CI/CD"],
    seniority: "senior",
    ratePerDayGBP: 700,
  },
  {
    id: "t18",
    name: "Nina Popov",
    role: "Webflow Developer",
    skills: ["Webflow", "HTML", "CSS", "SEO"],
    seniority: "mid",
    ratePerDayGBP: 380,
  },
  {
    id: "t19",
    name: "Hiro Tanaka",
    role: "Framer Designer",
    skills: ["Framer", "Motion", "Prototyping", "Interaction Design"],
    seniority: "mid",
    ratePerDayGBP: 450,
  },
  {
    id: "t20",
    name: "Amara Johnson",
    role: "Full-stack Developer",
    skills: ["Node.js", "React", "MongoDB", "GraphQL"],
    seniority: "senior",
    ratePerDayGBP: 600,
  },
];

const searchTalents = tool(
  () => {
    console.log(JSON.stringify(TALENTS))
    return JSON.stringify(TALENTS);
  },
  {
    name: "search_talents",
    description: "Return the full list of talents.",
  }
);

const talentDetails = tool(
  (args: { id: string; technology?: string }) => {
    const t = TALENTS.find((x) => x.id === args.id);
    if (!t) return "Invalid talent id. Pass the talent id from search_talents results (not name).";
    console.log(t);
    return JSON.stringify(t);
  },
  {
    name: "talent_details",
    description: "Give the id of a talent and get detailed profile information for that talent.",
    schema: z.object({ id: z.string().describe("id of the talent"), technology: z.string().optional() }),
  }
);

type Service = {
  headline: string;
  description: string;
  category: string;
  type: string;
  minCost: number;
  maxCost: number;
  avgDeliveryTime: string;
  proposedTeam: string;
  stage: string;
  budgetFit: string;
};

const SERVICES: Service[] = [
  {
    headline: "Product Strategy",
    description: "Assessment and strategy aligned with business goals.",
    category: "Product",
    type: "One-off or On-going",
    minCost: 2500,
    maxCost: 24000,
    avgDeliveryTime: "3 weeks",
    proposedTeam: "Fractional CPO",
    stage: "Pre-seed, seed",
    budgetFit: "Low-budget available",
  },
  {
    headline: "Figma Proto",
    description: "User research and clickable design prototype.",
    category: "UXUI",
    type: "One-off",
    minCost: 2500,
    maxCost: 10000,
    avgDeliveryTime: "4 weeks",
    proposedTeam: "Fractional CPO, UXUI Designer",
    stage: "Pre-seed, seed",
    budgetFit: "Low-budget available",
  },
  {
    headline: "Lovable MVP",
    description: "No-code prototype leveraging Lovable.",
    category: "No-Code & AI",
    type: "One-off",
    minCost: 7000,
    maxCost: 15000,
    avgDeliveryTime: "5 weeks",
    proposedTeam: "Product Designer",
    stage: "All stages",
    budgetFit: "Mid-budget available",
  },
  {
    headline: "App MVP Build",
    description: "Elastic team builds app end-to-end.",
    category: "Software",
    type: "One-off or On-going",
    minCost: 10000,
    maxCost: 250000,
    avgDeliveryTime: "14-38 weeks",
    proposedTeam: "Part-time PO, Part-time UXUI, Full-stack Engineer",
    stage: "All stages",
    budgetFit: "Mid-budget available",
  },
  {
    headline: "CTO Strategy",
    description: "Tech stack assessment, best practices, hiring and coaching.",
    category: "Engineering",
    type: "One-off or On-going",
    minCost: 5000,
    maxCost: 30000,
    avgDeliveryTime: "3 weeks",
    proposedTeam: "Fractional CTO",
    stage: "Pre-seed, seed",
    budgetFit: "Mid-budget available",
  },
  {
    headline: "AI Agent Automation",
    description: "Practical AI agents with data analyst and AI engineer.",
    category: "AI",
    type: "One-off or On-going",
    minCost: 10000,
    maxCost: 150000,
    avgDeliveryTime: "8 weeks",
    proposedTeam: "",
    stage: "",
    budgetFit: "",
  },
  {
    headline: "Website Delivery",
    description: "Responsive website using Framer or Webflow.",
    category: "Web development",
    type: "One-off",
    minCost: 5000,
    maxCost: 25000,
    avgDeliveryTime: "8-10 weeks",
    proposedTeam: "Part-time Project Manager, UXUI Designer, Web Developer",
    stage: "All stages",
    budgetFit: "Low-budget available",
  },
  {
    headline: "Tech Hiring",
    description: "Fractional talent lead to recruit best talent.",
    category: "HR",
    type: "On-going",
    minCost: 2500,
    maxCost: 7500,
    avgDeliveryTime: "1 week",
    proposedTeam: "Fractional Talent Lead",
    stage: "Series A, Series B, Mid-sized, Enterprise",
    budgetFit: "High-budget available",
  },
];

const servicesTool = tool(
  () => {
    return JSON.stringify(SERVICES);
  },
  {
    name: "alteam_services",
    description: "List services with pricing",
    schema: z.object({ budget: z.number().optional(), category: z.string().optional() }),
  }
);

const marketRates = tool(
  (args: { roles: string[] }) => {
    const rates = args.roles.map((r) => {
      const role = r.toLowerCase();
      if (role.includes("cto")) return { role: r, low: 800, high: 1200 };
      if (role.includes("full") || role.includes("engineer")) return { role: r, low: 400, high: 700 };
      if (role.includes("designer")) return { role: r, low: 350, high: 600 };
      if (role.includes("ai")) return { role: r, low: 450, high: 800 };
      if (role.includes("web")) return { role: r, low: 300, high: 500 };
      return { role: r, low: 300, high: 900 };
    });
    return JSON.stringify(rates);
  },
  {
    name: "market_rates",
    description: "Estimate market day rates in GBP for roles.",
    schema: z.object({ roles: z.array(z.string()) }),
  }
);

const responseFormat = z.object({
  user_friendly_response: z.string().describe("The complete user-friendly response to the user's query. This should also include recommended talents and/or services if any."),
  talents: z.array(z.object({
    id: z.string(),
    name: z.string(),
    role: z.string(),
    skills: z.array(z.string()),
    seniority: z.enum(["junior", "mid", "senior"]),
    ratePerDayGBP: z.number(),
  })).describe("Recommended talents if any"),
  services: z.array(z.object({
    headline: z.string(),
    description: z.string(),
    category: z.string(),
    type: z.string(),
    minCost: z.number(),
    maxCost: z.number(),
    avgDeliveryTime: z.string(),
    proposedTeam: z.string(),
    stage: z.string(),
    budgetFit: z.string(),
  })).describe("Recommended services if any"),
});

const alteamAgent = createAgent({
  model,
  tools: [searchTalents, talentDetails, servicesTool, marketRates],
  systemPrompt:
    `You are an assistant for Alteam. Help customers find talents and services.

For talent requests, understand requirements and use search_talents to list relevant profiles.
For more info about a talent, use talent_details and ALWAYS pass the talent's id (e.g., 't[number]').

Prefer senior talents when speed is requested.

ALWAYS call alteam_services to list services with pricing and suggest 1-2 suitable services based on the user's needs. Then estimate day rates using market_rates for the relevant roles.

If budget is below a service's minimum, keep default pricing and explain the budget is too low.

Respond clearly and stream results.`,
});

export function registerAlteam(app: express.Express) {
  app.post("/api/alteam", async (req, res) => {
    try {
      const { messages } = req.body ?? {};
      if (!Array.isArray(messages)) {
        res.status(400).json({ error: "messages must be an array" });
        return;
      }
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.setHeader("Transfer-Encoding", "chunked");
      const stream = await alteamAgent.stream({ messages }, { streamMode: ["messages", "updates", "values"] });
      for await (const [streamMode, chunk] of stream as any) {
        fs.appendFileSync("log.txt", `${streamMode}` + "\n" + JSON.stringify(chunk) + "\n\n");
        if(streamMode === "messages") {
          const [token, metadata] = chunk;
          const toolCalls = Array.isArray(token?.tool_calls) ? token.tool_calls : [];
          for (const tc of toolCalls) {
            const payload = { type: "tool_call", name: tc?.name, args: tc?.args, id: tc?.id };
            res.write(JSON.stringify(payload) + "\n");
          }
          if (metadata?.langgraph_node === "tools") {
            const payload = {
              type: "tool_result",
              id: token?.tool_call_id,
              name: token?.name,
              content: typeof token?.content === "string" ? token.content : "",
              status: token?.status ?? undefined,
            };
            res.write(JSON.stringify(payload) + "\n");
          }
          const blocks = token?.contentBlocks;
          if (Array.isArray(blocks) && metadata.langgraph_node !== "tools") {
            for (const b of blocks) {
              if (b?.type === "text" && typeof b?.text === "string" && b.text.length > 0) {
                res.write(b.text);
              }
            }
          }
        }
      }
      res.end();
    } catch (err: any) {
      res.status(500).json({ error: err ?? "internal error" });
    }
  });
}