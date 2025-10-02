import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import z from "zod";

const server = new McpServer({
  name: "blood-donation-app",
  version: "1.0.0",
});

// In-memory register
let bloodRegister: { name: string; lastDonation: string }[] = [];

// Tool: Register multiple donors
server.registerTool(
  "registerDonors",
  {
    title: "Register multiple blood donors",
    description: "Add multiple donors with name and last blood donation date",
    inputSchema: {
      donors: z
        .array(
          z.object({
            name: z.string(),
            lastDonation: z.string().describe("Date in YYYY-MM-DD format"),
          })
        )
        .min(1),
    },
  },
  async ({ donors }) => {
    bloodRegister.push(...donors);

    return {
      content: [
        {
          type: "text",
          text: `Registered donors:\n${donors
            .map((d) => `- ${d.name} (last: ${d.lastDonation})`)
            .join("\n")}`,
        },
      ],
    };
  }
);

// Tool: Find eligible donors
server.registerTool(
  "eligibleDonors",
  {
    title: "Find eligible blood donors",
    description:
      "List people who can donate again (90 days since last donation).",
    inputSchema: {},
  },
  async () => {
    const today = new Date();

    const eligible = bloodRegister.filter((donor) => {
      const lastDonationDate = new Date(donor.lastDonation);
      const diffDays =
        (today.getTime() - lastDonationDate.getTime()) / (1000 * 60 * 60 * 24);
      return diffDays >= 90;
    });

    if (eligible.length === 0) {
      return {
        content: [{ type: "text", text: "No eligible donors right now." }],
      };
    }

    return {
      content: [
        {
          type: "text",
          text:
            "Eligible donors:\n" +
            eligible
              .map((d) => `- ${d.name} (last: ${d.lastDonation})`)
              .join("\n"),
        },
      ],
    };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.log("MCP server with donor register is running...");
}

main().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});
