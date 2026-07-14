import { availableProviders } from "@/lib/providers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const configured = availableProviders();
  const all = ["Gemini", "OpenAI", "Groq"];
  return Response.json({
    providers: all.map((name) => ({ name, connected: configured.includes(name) })),
  });
}
