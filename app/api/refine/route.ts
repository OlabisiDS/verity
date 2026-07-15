import { refineDeliverable } from "@/lib/orchestrator";
import type { DeliverableType } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const VALID_TYPES: DeliverableType[] = ["web_preview", "structured_plan", "document"];

export async function POST(req: Request) {
  let goal = "";
  let currentImplementation = "";
  let instruction = "";
  let deliverableType: DeliverableType | undefined;
  let forceRecoveryDemo: boolean | undefined;

  try {
    const body = await req.json();
    goal = typeof body?.goal === "string" ? body.goal.trim() : "";
    currentImplementation = typeof body?.currentImplementation === "string" ? body.currentImplementation : "";
    instruction = typeof body?.instruction === "string" ? body.instruction.trim() : "";
    if (typeof body?.deliverableType === "string" && VALID_TYPES.includes(body.deliverableType)) {
      deliverableType = body.deliverableType;
    }
    if (typeof body?.forceRecoveryDemo === "boolean") forceRecoveryDemo = body.forceRecoveryDemo;
  } catch {
    // fallthrough to validation below
  }

  if (!goal || !instruction || !currentImplementation) {
    return new Response(
      JSON.stringify({ error: "'goal', 'currentImplementation', and 'instruction' are all required." }),
      { status: 400, headers: { "content-type": "application/json" } }
    );
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const event of refineDeliverable(goal, deliverableType, currentImplementation, instruction, {
          forceRecoveryDemo,
        })) {
          controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        controller.enqueue(encoder.encode(JSON.stringify({ type: "error", message }) + "\n"));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-cache, no-transform",
    },
  });
}
