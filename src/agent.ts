import OpenAI from "openai";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const openai = new OpenAI({
  baseURL: "http://192.168.0.110:1234/v1", // LM Studio API
  apiKey: "not-needed",
});

const transport = new StdioClientTransport({
  command: "node",
  args: ["./dist/server.js"], // your MCP server
});

const client = new Client({
  name: "llm-agent-client",
  version: "1.0.0",
});

async function main() {
  await client.connect(transport);
  console.log("✅ Client connected to MCP server.");

  // --------------------------
  // Step 1: Ask LLM what to do
  // --------------------------
  const response = await openai.chat.completions.create({
    model: "liquid/lfm2-1.2b",
    messages: [
      {
        role: "system",
        content:
          "You are an assistant that can call MCP tools: registerDonor(name, lastDonation), eligibleDonors().",
      },
      {
        role: "user",
        content: "Register Alice (2025-05-20) and then check who is eligible.",
      },
    ],
    temperature: 0,
  });

  const message = response.choices[0].message;
  console.log("🧠 LLM response:", message);

  // --------------------------
  // Step 2: Parse if it suggests a tool call
  // --------------------------
  // In a real setup you'd parse JSON or function_call outputs,
  // but for demo let's manually trigger both tools:

  // Register donor
  const regRes = await client.callTool({
    name: "registerDonors",
    arguments: {
      donors: [
        { name: "Alice", lastDonation: "2025-05-20" },
        { name: "Bob", lastDonation: "2025-03-15" },
        { name: "Charlie", lastDonation: "2025-09-01" },
      ],
    },
  });
  console.log("📌 registerDonor result:", regRes);

  // Check eligibility
  const eligRes = await client.callTool({
    name: "eligibleDonors",
    arguments: {},
  });
  console.log("📌 eligibleDonors result:", eligRes);
}

main().catch(console.error);
