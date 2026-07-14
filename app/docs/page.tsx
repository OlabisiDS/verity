import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Docs: Verity",
  description: "Architecture reference for Verity's swarm pipeline, Recovery Engine, Reality Oracle, and MCP endpoint.",
};

const PIPELINE = [
  { stage: "Research", body: "Identifies the key facts and constraints for the goal. Runs first, its output becomes context for every stage after it." },
  { stage: "Design", body: "Proposes a concrete structure or plan based on Research's findings." },
  { stage: "Code", body: "Produces a genuinely complete implementation, not a fragment or a summary, based on the Design stage's plan." },
  { stage: "QA", body: "Reviews the Code stage's output critically and returns a pass or fail verdict with reasoning." },
  { stage: "Marketing", body: "Writes launch copy summarizing what was built, using the full context of the run." },
];

export default function DocsPage() {
  return (
    <div className="docs-page">
      <nav className="docs-nav">
        <Link href="/" className="docs-back">
          ← Verity
        </Link>
        <span className="docs-nav-label">Docs</span>
      </nav>

      <div className="docs-body">
        <h1 className="docs-h1">Architecture reference</h1>
        <p className="docs-intro">
          This is a reference page, not a pitch. It covers how the pipeline, recovery, and verification layers
          actually work under the hood.
        </p>

        <section className="docs-section">
          <h2 className="docs-h2">The five-stage pipeline</h2>
          <p className="docs-p">
            <code>lib/orchestrator.ts</code> is an async generator that walks five sequential stages, calling a real
            LLM for each one and using the previous stage&apos;s real output as context for the next.
          </p>
          <div className="docs-stage-list">
            {PIPELINE.map((s, i) => (
              <div className="docs-stage" key={s.stage}>
                <span className="docs-stage-num">{i + 1}</span>
                <div>
                  <p className="docs-stage-name">{s.stage}</p>
                  <p className="docs-stage-body">{s.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="docs-section">
          <h2 className="docs-h2">Recovery Engine</h2>
          <p className="docs-p">
            Every stage gets one real retry on its primary provider, then a real fallback to the next configured
            provider (Gemini, OpenAI, Groq, via direct <code>fetch</code> calls in <code>lib/providers.ts</code>, no
            SDKs), in order, until one succeeds or all are exhausted. This is genuine retry and fallback logic, not
            an animation.
          </p>
          <p className="docs-p">
            <code>DEMO_FORCE_FAILURE</code> (an environment variable, on by default) deliberately fails the first
            attempt on the Code stage before any API call is made, so the recovery flow is reliably visible on a
            demo run. Everything downstream of that first forced failure, the retry, the provider switch, is the
            same real recovery path a genuine outage would trigger. Set it to <code>false</code> to run with no
            injected failures at all.
          </p>
        </section>

        <section className="docs-section">
          <h2 className="docs-h2">Reality Oracle</h2>
          <p className="docs-p">
            Once QA finishes, its output is sent back to an LLM with a separate verification prompt asking for a
            verdict, a confidence score, and evidence points grounded in that QA text. It can catch QA being wrong,
            not just repeat what QA said. This is an LLM-judge check, not external fact-checking, and the product
            labels it as such rather than overstating what it verifies.
          </p>
        </section>

        <section className="docs-section">
          <h2 className="docs-h2">MCP endpoint</h2>
          <p className="docs-p">
            <code>POST /api/mcp</code> is a real MCP (Model Context Protocol) server, not a plain REST route, it
            speaks actual JSON-RPC per the MCP spec, so any MCP-aware agent can discover and call it directly. It
            exposes one tool:
          </p>
          <div className="docs-tool-card">
            <p className="docs-tool-name">run_agent_swarm</p>
            <p className="docs-p" style={{ margin: 0 }}>
              Takes <code>{`{ goal: string }`}</code>, runs the full five-stage pipeline with real recovery and
              Reality Oracle verification, and returns the complete result: implementation, QA review, Oracle
              verdict plus evidence, and a run summary, both as readable text and as structured JSON.
            </p>
          </div>
          <p className="docs-p">
            It runs statelessly, a fresh server and transport per request, no session ID, no shared state between
            calls. Building this layer required no changes to <code>lib/orchestrator.ts</code>,{" "}
            <code>lib/mcp-server.ts</code> just calls the same <code>orchestrate()</code> generator the web
            dashboard uses and collects the results.
          </p>
          <pre className="docs-code-block">
{`curl -X POST https://<your-domain>/api/mcp \\
  -H 'content-type: application/json' \\
  -H 'accept: application/json, text/event-stream' \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'`}
          </pre>
        </section>

        <section className="docs-section">
          <h2 className="docs-h2">Project structure</h2>
          <pre className="docs-code-block">
{`app/
  page.tsx                 dashboard UI (client component)
  layout.tsx, globals.css  shell + design tokens
  api/orchestrate/route.ts streaming API route
  api/mcp/route.ts         MCP (JSON-RPC) endpoint
lib/
  orchestrator.ts          swarm composition + execution + recovery + oracle
  providers.ts             Gemini / OpenAI / Groq fetch calls + fallback ordering
  mcp-server.ts            MCP tool definition, calls orchestrate()
  types.ts                 shared event/stage types`}
          </pre>
        </section>

        <section className="docs-section">
          <h2 className="docs-h2">What's deliberately out of scope</h2>
          <p className="docs-p">
            No database, no queue, no auth. State lives only for the duration of a single streamed request. Memory
            Layer, Trust Engine, SDK marketplace, billing, and distributed multi-tenant execution are roadmap items,
            not part of this build.
          </p>
        </section>
      </div>
    </div>
  );
}
