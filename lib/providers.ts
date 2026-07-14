export class ProviderError extends Error {
  constructor(public provider: string, message: string) {
    super(message);
    this.name = "ProviderError";
  }
}

interface CallResult {
  text: string;
}

async function callGemini(system: string, user: string, imageBase64?: string, maxTokens = 2048): Promise<CallResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new ProviderError("Gemini", "GEMINI_API_KEY is not set");
  const model = process.env.GEMINI_MODEL || "gemini-flash-lite-latest";

  const parts: Record<string, unknown>[] = [{ text: user }];
  if (imageBase64) {
    const match = imageBase64.match(/^data:(image\/[a-zA-Z]+);base64,(.+)$/);
    if (match) {
      parts.push({ inlineData: { mimeType: match[1], data: match[2] } });
    }
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        systemInstruction: { parts: [{ text: system }] },
        generationConfig: {
          maxOutputTokens: maxTokens,
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
    }
  );

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new ProviderError("Gemini", `HTTP ${res.status}: ${body.slice(0, 300)}`);
  }
  const data = await res.json();
  const text = (data.candidates?.[0]?.content?.parts || [])
    .map((p: any) => p.text || "")
    .join("\n")
    .trim();
  if (!text) {
    const reason = data.candidates?.[0]?.finishReason || data.promptFeedback?.blockReason || "unknown";
    throw new ProviderError("Gemini", `Empty response (finishReason: ${reason})`);
  }
  return { text };
}

async function callOpenAI(system: string, user: string, maxTokens = 700): Promise<CallResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new ProviderError("OpenAI", "OPENAI_API_KEY is not set");
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new ProviderError("OpenAI", `HTTP ${res.status}: ${body.slice(0, 300)}`);
  }
  const data = await res.json();
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new ProviderError("OpenAI", "Empty response");
  return { text };
}

async function callGroq(system: string, user: string, maxTokens = 700): Promise<CallResult> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new ProviderError("Groq", "GROQ_API_KEY is not set");
  const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new ProviderError("Groq", `HTTP ${res.status}: ${body.slice(0, 300)}`);
  }
  const data = await res.json();
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new ProviderError("Groq", "Empty response");
  return { text };
}

const MODEL_ENV: Record<string, string> = {
  Gemini: process.env.GEMINI_MODEL || "gemini-flash-lite-latest",
  OpenAI: process.env.OPENAI_MODEL || "gpt-4o-mini",
  Groq: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
};

export function availableProviders(): string[] {
  const avail: string[] = [];
  if (process.env.GEMINI_API_KEY) avail.push("Gemini");
  if (process.env.OPENAI_API_KEY) avail.push("OpenAI");
  if (process.env.GROQ_API_KEY) avail.push("Groq");
  return avail;
}

export function modelFor(provider: string): string {
  return MODEL_ENV[provider] || "unknown";
}

export async function callProvider(
  provider: string,
  system: string,
  user: string,
  imageBase64?: string,
  maxTokens?: number
): Promise<CallResult> {
  if (provider === "Gemini") return callGemini(system, user, imageBase64, maxTokens ?? 2048);
  const userText = imageBase64
    ? `${user}\n\n(Note: a reference image was attached, but this provider does not support image input here, so it was not included. Text-only context follows above.)`
    : user;
  if (provider === "OpenAI") return callOpenAI(system, userText, maxTokens ?? 700);
  if (provider === "Groq") return callGroq(system, userText, maxTokens ?? 700);
  throw new ProviderError(provider, "Unknown provider");
}

/** Returns available providers ordered with `primary` first, then the rest as fallback order. */
export function fallbackOrder(primary: string): string[] {
  const all = availableProviders();
  return [primary, ...all.filter((p) => p !== primary)];
}
