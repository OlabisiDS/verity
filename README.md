# Verity

An operations center for autonomous AI agent workflows. Submit a goal, watch a swarm of
specialist agents compose and execute it, watch the Recovery Engine retry and fail over
across providers when a call fails, and watch the Reality Oracle verify the result — all
in real time, all backed by real LLM calls.

This is the hackathon-scoped MVP: **Swarm Composer + Recovery Engine + Reality Oracle**,
per the product plan. No database, no queue, no auth — it runs as a single Next.js app so
you can clone it, add one API key, and demo it in minutes.

## How it actually works

- `POST /api/orchestrate` takes `{ goal: string }` and returns a **streaming NDJSON
  response** (one JSON event per line) that stays open for the life of the run.
- `lib/orchestrator.ts` is an async generator that walks five sequential stages —
  Research → Design → Code → QA → Marketing — calling a real LLM for each one, using the
  previous stage's real output as context for the next.
- `lib/providers.ts` calls Gemini, OpenAI, and Groq directly over `fetch` (no SDKs).
  Whichever providers have keys set in your `.env.local` are available to the Recovery
  Engine as fallback targets.
- **Recovery Engine**: each stage gets one real retry on its primary provider, then real
  fail-over to the next configured provider, in order, until one succeeds or all are
  exhausted. This is genuine retry/fallback logic, not an animation.
- **Reality Oracle**: once the QA stage finishes, its output is sent back to the LLM with
  a separate verification prompt asking for a verdict, a confidence score, and evidence
  points grounded in that QA text. It's an LLM-judge check, not external fact-checking —
  the UI labels it as such.
- `app/page.tsx` is the dashboard: it opens a `fetch` stream (not `EventSource`, since we
  need a POST body), reads it chunk by chunk, and renders the swarm graph, agent cards,
  timeline, oracle panel, and final report live as events arrive.

## Demo-safety valve

Live LLM calls are, by nature, not deterministic — sometimes nothing fails, which makes
for a boring recovery demo in front of judges. Set `DEMO_FORCE_FAILURE=true` (the
default) and the **first** attempt on the Code stage is deliberately failed before any
API call is made. Everything downstream of that — the retry, the provider switch, the
replacement agent — is the same real recovery code path a genuine failure would trigger.
Set it to `false` to run with zero injected failures.

## Setup

```bash
npm install
cp .env.example .env.local
# edit .env.local and add at least GEMINI_API_KEY
npm run dev
```

Open http://localhost:3000. Add `OPENAI_API_KEY` and/or `GROQ_API_KEY` too if you want
the Recovery Engine's provider-switch step to be a genuinely different model, not just a
retry on the same one.

## Deploying for submission

Works on Vercel, Railway, Render, Fly, or any Node host that runs `next build && next
start`. On Vercel specifically:

```bash
vercel
```

Set `GEMINI_API_KEY` (and any optional keys) as environment variables in the project
settings, redeploy, and you have a public URL to submit.

The `/api/orchestrate` route runs as a standard Node serverless function that streams its
response for the full duration of the request — this is supported on Vercel's Node
runtime without extra configuration (it isn't using the Edge runtime).

## What's deliberately out of scope

Per the product plan, Memory Layer, Trust Engine, SDK marketplace, billing, and
distributed multi-tenant execution are roadmap items, not MVP. This app also skips
Postgres/Redis/BullMQ/auth entirely — state lives only for the duration of a single
streamed request, which is the right tradeoff for a hackathon demo and means there's
nothing extra to provision to run it.

## MCP endpoint (OKX A2MCP)

`POST /api/mcp` is a real MCP (Model Context Protocol) server, not a plain REST route — it speaks
actual JSON-RPC per the MCP spec, so any MCP-aware agent (including OKX's Onchain OS agents) can
discover and call it directly. It exposes one tool:

**`run_agent_swarm`** — takes `{ goal: string }`, runs the full pipeline (Research, Design, Code,
QA, Marketing, with real recovery and Reality Oracle verification), and returns the complete result:
implementation, QA review, Oracle verdict plus evidence, and a run summary, both as readable text and
as structured JSON (`structuredContent`).

It's implemented statelessly, a fresh server and transport per request, no session ID, no shared
state, which matches a free-tier A2MCP endpoint: take parameters, return a clear result, no
negotiation needed.

Quick manual test once deployed:
```bash
curl -X POST https://<your-domain>/api/mcp \
  -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
```

Building the MCP layer required no changes to `lib/orchestrator.ts`, `lib/mcp-server.ts` just calls
the same `orchestrate()` generator the web dashboard uses and collects the results.

## Project structure

```
app/
  page.tsx                 dashboard UI (client component)
  layout.tsx, globals.css  shell + design tokens
  api/orchestrate/route.ts streaming API route
lib/
  orchestrator.ts          swarm composition + execution + recovery + oracle
  providers.ts              Gemini / OpenAI / Groq fetch calls + fallback ordering
  types.ts                  shared event/stage types
```
