import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { orchestrate } from "./orchestrator";
import { OracleResult, ReportData, StageId } from "./types";

/**
 * Builds a fresh McpServer instance exposing the swarm orchestrator as a single
 * MCP tool: run_agent_swarm. Stateless — a new instance is created per request
 * (see app/api/mcp/route.ts), which matches how OKX's A2MCP free-tier endpoints
 * are expected to behave: take parameters, return a clear result, no session state.
 */
export function buildMcpServer(): McpServer {
  const server = new McpServer({
    name: "verity-agent-swarm",
    version: "1.0.0",
  });

  server.registerTool(
    "run_agent_swarm",
    {
      title: "Run Agent Swarm",
      description:
        "Runs a goal through a swarm of five specialist AI agents (Research, Design, Code, QA, Marketing) " +
        "with real retry/fallback recovery on failure, then verifies the QA agent's own verdict with an " +
        "independent Reality Oracle check before returning. Returns the full implementation, the QA review, " +
        "the Oracle's verification verdict and evidence, and a run summary. Best for concrete build/launch " +
        "goals (e.g. 'build a landing page', 'set up a referral program') rather than open-ended questions.",
      inputSchema: {
        goal: z.string().min(4).max(400).describe("A concrete build or launch goal for the swarm to execute."),
      },
    },
    async ({ goal }) => {
      const stageOutputs: Partial<Record<StageId, string>> = {};
      let oracle: OracleResult | null = null;
      let report: ReportData | null = null;
      let errorMessage: string | null = null;

      for await (const event of orchestrate(goal)) {
        if (event.type === "stage_update" && event.patch.output) {
          stageOutputs[event.id] = event.patch.output;
        } else if (event.type === "oracle") {
          oracle = event.data;
        } else if (event.type === "report") {
          report = event.data;
        } else if (event.type === "error") {
          errorMessage = event.message;
        }
      }

      if (errorMessage) {
        return {
          isError: true,
          content: [{ type: "text" as const, text: errorMessage }],
        };
      }

      const summary = [
        `# ${goal}`,
        "",
        stageOutputs.marketing ? `> ${stageOutputs.marketing}` : "",
        "",
        "## Implementation",
        "",
        "```",
        stageOutputs.code || "(not available)",
        "```",
        "",
        "## QA review",
        "",
        stageOutputs.qa || "(not available)",
        "",
        oracle
          ? [
              "## Reality Oracle verification",
              "",
              `Verdict: QA was ${oracle.qaVerdict === "pass" ? "approved" : "rejected"} (Oracle confidence: ${oracle.confidence}%)`,
              "",
              ...oracle.evidence.map((e) => `- ${e}`),
              "",
            ].join("\n")
          : "",
        report
          ? `---\n${report.totalStages} agents · ${report.recoveredStages} recoveries · ${report.failedStages} failed stages · ${report.elapsedSeconds}s runtime`
          : "",
      ]
        .filter(Boolean)
        .join("\n");

      return {
        content: [{ type: "text" as const, text: summary }],
        structuredContent: {
          research: stageOutputs.research ?? null,
          design: stageOutputs.design ?? null,
          code: stageOutputs.code ?? null,
          qa: stageOutputs.qa ?? null,
          marketing: stageOutputs.marketing ?? null,
          oracle: oracle,
          report: report,
        },
      };
    }
  );

  return server;
}
