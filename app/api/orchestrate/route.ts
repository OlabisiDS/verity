import { orchestrate } from "@/lib/orchestrator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  let goal = "";
  let forceRecoveryDemo: boolean | undefined;
  let referenceImage: string | undefined;
  try {
    const body = await req.json();
    goal = typeof body?.goal === "string" ? body.goal.trim() : "";
    if (typeof body?.forceRecoveryDemo === "boolean") forceRecoveryDemo = body.forceRecoveryDemo;
    if (typeof body?.referenceImage === "string" && body.referenceImage.startsWith("data:image/")) {
      referenceImage = body.referenceImage;
    }
  } catch {
    // fallthrough to validation below
  }

  if (!goal) {
    return new Response(JSON.stringify({ error: "A non-empty 'goal' string is required." }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const event of orchestrate(goal, { forceRecoveryDemo, referenceImage })) {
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
