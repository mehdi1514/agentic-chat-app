import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createAgent, tool } from "langchain";
import * as z from "zod";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { registerAlteam } from "./alteam";

dotenv.config();
const app = express();
const port = Number(process.env.PORT) || 3001;

app.use(express.json());
app.use(
  cors({
    origin: "http://localhost:3000",
    methods: ["POST"],
  })
);


const model = new ChatGoogleGenerativeAI({
  model: "gemini-2.5-flash-lite",
  temperature: 0.1,
  apiKey: process.env.GEMINI_API_KEY as string,
});


const convertTemperature = tool(
  (args: { value: number; from: "C" | "F"; to: "C" | "F" }) => {
    const { value, from, to } = args;
    if (from === to) {
      return `${value} ${from}`;
    }
    if (from === "C" && to === "F") {
      const f = value * 9 / 5 + 32;
      return `${value} C = ${Number(f.toFixed(2))} F`;
    }
    if (from === "F" && to === "C") {
      const c = (value - 32) * 5 / 9;
      return `${value} F = ${Number(c.toFixed(2))} C`;
    }
    return `${value} ${from}`;
  },
  {
    name: "convert_temperature",
    description: "Convert temperature between Celsius (C) and Fahrenheit (F).",
    schema: z.object({
      value: z.number(),
      from: z.enum(["C", "F"]),
      to: z.enum(["C", "F"]),
    }),
  }
);

const agent = createAgent({
  model: model,
  tools: [convertTemperature],
  systemPrompt:
    "You are a helpful assistant. When users ask to convert temperatures between Celsius and Fahrenheit, use the convert_temperature tool and share the result clearly.",
});

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body ?? {};
    if (!Array.isArray(messages)) {
      res.status(400).json({ error: "messages must be an array" });
      return;
    }

    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Transfer-Encoding", "chunked");

    const stream = await agent.stream({ messages }, { streamMode: "messages" });
    for await (const [token, metadata] of stream as any) {
      const blocks = token?.contentBlocks;
      console.log(`node: ${metadata.langgraph_node}`);
      console.log(`content: ${JSON.stringify(blocks, null, 2)}`);
      if (Array.isArray(blocks) && metadata.langgraph_node !== "tools") {
        for (const b of blocks) {
          if (b?.type === "text" && typeof b?.text === "string" && b.text.length > 0) {
            res.write(b.text);
          }
        }
      }
    }
    res.end();
  } catch (err: any) {
    console.log(err);
    res.status(500).json({ error: err ?? "internal error" });
  }
});



registerAlteam(app);
app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});