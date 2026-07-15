import { OrchestrationEvent, OracleResult, StageDef, StageId, StageContext, DeliverableType, RefinementEvent, RefinementResult } from "./types";
import { availableProviders, callProvider, fallbackOrder, modelFor, ProviderError } from "./providers";

const WEB_PREVIEW_SCREEN_CONVENTION =
  `This will be rendered as a multi-screen preview, so structure the body into distinct screens using ` +
  `this exact convention: wrap each screen in <div class="verity-screen" data-verity-title="Screen name">...` +
  `</div>, one per screen, all inside <body>. Do not write any JavaScript to show/hide or navigate between ` +
  `them, that part is handled outside the file you produce. Just mark the screens; everything else about ` +
  `the page (styles, shared head content, per-screen content) works exactly as it would in a normal single ` +
  `HTML file.`;

const NO_SELF_STATUS_CLAIM_POLICY =
  `Do not include any self-referential status or readiness claim about your own output, anywhere in what ` +
  `you produce: no "Production Ready," "Live," "Verified," "All systems go," or similar badge, label, or ` +
  `status indicator asserting that this implementation is done, working, or ready. Whether it's ready is a ` +
  `judgment the swarm's own QA and verification steps make afterward, not something you assert about ` +
  `yourself while producing it.`;

const SMART_CONTRACT_POLICY =
  `On smart contracts and on-chain code: only write a new smart contract or token contract from scratch if ` +
  `the goal explicitly and specifically asks for a new token or contract to be created. If the goal implies ` +
  `using an existing token or contract (for example, gating access with a token or NFT the user already ` +
  `has), integrate with it through an established third-party service instead (for example Guild.xyz or ` +
  `Collab.Land for token-gated access), do not write new contract code for that. If, and only if, the goal ` +
  `explicitly asks for a new contract, you may write one, but it must be visually distinguished from the ` +
  `rest of the code (a clearly separate, visibly marked section) and must carry an explicit, visible ` +
  `disclaimer directly next to the contract code itself, not in a separate part of the page: "Unaudited ` +
  `contract code. Review thoroughly and obtain a professional audit before any real deployment or use with ` +
  `real funds."`;

const QA_SCOPE_PRECISION_POLICY =
  `Be precise about scope in your language. If a defect affects one screen, section, or part of the work, ` +
  `say which one, do not describe it in whole-deliverable, absolute terms ("does not render at all," ` +
  `"completely broken," "non-functional") unless the defect genuinely affects the entire thing, not just ` +
  `part of it. Overstating a partial defect as total failure is its own kind of inaccuracy.`;

const STAGES: StageDef[] = [
  {
    id: "research",
    role: "Research",
    instructions: (ctx) =>
      `You are the Research agent in an autonomous swarm working on this goal: "${ctx.goal}".\n` +
      `In 4-6 concise bullet points, identify the key facts, constraints, and considerations a team ` +
      `would need before starting. Be specific to the goal, not generic. Plain text bullets, no preamble.`,
  },
  {
    id: "design",
    role: "Design",
    instructions: (ctx) => {
      const base =
        `You are the Design agent in an autonomous swarm working on this goal: "${ctx.goal}".\n` +
        `Research findings from the previous agent:\n${ctx.priorOutputs.research || "(none)"}\n\n`;
      if (ctx.deliverableType === "web_preview") {
        return (
          base +
          `This has been classified as a web page/app deliverable. Propose the structure as an ordered list ` +
          `of distinct screens or sections the app should have (4-6 bullet points, one screen per bullet), ` +
          `each with a short name and what it contains. Be specific and buildable, not abstract. Plain text ` +
          `bullets, no preamble.`
        );
      }
      return (
        base +
        `Propose a concrete structure/plan (sections, layout, or components as relevant) in 4-6 bullet ` +
        `points. Be specific and buildable, not abstract. Plain text bullets, no preamble.`
      );
    },
  },
  {
    id: "code",
    role: "Code",
    instructions: (ctx) => {
      const base =
        `You are the Code agent in an autonomous swarm working on this goal: "${ctx.goal}".\n` +
        `Design plan from the previous agent:\n${ctx.priorOutputs.design || "(none)"}\n\n`;
      if (ctx.deliverableType === "web_preview") {
        return (
          base +
          `Produce a genuinely complete, working implementation, not a fragment, a spec, or a summary. ` +
          `Output ONE complete, self-contained HTML file (inline CSS and JS, Tailwind via CDN script tag if ` +
          `useful) that actually renders and works correctly when opened directly in a browser. ${WEB_PREVIEW_SCREEN_CONVENTION} ` +
          `Wrap it in a single \`\`\`html fence and output nothing else. Do not artificially shorten the ` +
          `response to save space. No preamble, no explanation outside the code.\n\n${NO_SELF_STATUS_CLAIM_POLICY}\n\n${SMART_CONTRACT_POLICY}`
        );
      }
      return (
        base +
        `Produce a genuinely complete, working implementation, not a fragment, a spec, or a summary. ` +
        `If the goal is a web page, app, or landing page, output ONE complete, self-contained HTML file ` +
        `(inline CSS and JS, Tailwind via CDN script tag if useful) that actually renders and works ` +
        `correctly when opened directly in a browser. Wrap it in a single \`\`\`html fence and output ` +
        `nothing else. If the goal is not a web page, output complete, runnable code covering every part ` +
        `of the design plan, with no placeholders, no "..." omissions, and no "add logic here" comments. ` +
        `Do not artificially shorten the response to save space. No preamble, no explanation outside the code.\n\n${NO_SELF_STATUS_CLAIM_POLICY}\n\n${SMART_CONTRACT_POLICY}`
      );
    },
  },
  {
    id: "qa",
    role: "QA",
    instructions: (ctx) => {
      const base =
        `You are the QA agent in an autonomous swarm working on this goal: "${ctx.goal}".\n` +
        `Implementation from the previous agent:\n${ctx.priorOutputs.code || "(none)"}\n\n`;
      if (ctx.deliverableType === "web_preview") {
        return (
          base +
          `This was built as a multi-screen web preview. Review it critically as that: would the page ` +
          `actually render in a browser, are the screens meaningfully distinct and complete, does moving ` +
          `through them make sense for this goal. State in 2-3 sentences whether it satisfies the original ` +
          `goal, and name any concrete gaps or risks. End with a single clear one-sentence verdict claim ` +
          `starting with "Verdict:". No preamble.\n\n${QA_SCOPE_PRECISION_POLICY} With multiple screens, if a ` +
          `defect is in one screen, name that screen rather than describing the whole page as broken.`
        );
      }
      if (ctx.deliverableType === "structured_plan") {
        return (
          base +
          `This was intended as a plan or roadmap. Review it critically as that: are the phases or tasks ` +
          `coherent, correctly sequenced, and complete for this goal, not just plausible-sounding. State in ` +
          `2-3 sentences whether it satisfies the original goal, and name any concrete gaps or risks. End ` +
          `with a single clear one-sentence verdict claim starting with "Verdict:". No preamble.\n\n${QA_SCOPE_PRECISION_POLICY}`
        );
      }
      return (
        base +
        `Review it critically. State in 2-3 sentences whether it satisfies the original goal, and name ` +
        `any concrete gaps or risks. End with a single clear one-sentence verdict claim starting with ` +
        `"Verdict:". No preamble.\n\n${QA_SCOPE_PRECISION_POLICY}`
      );
    },
  },
  {
    id: "marketing",
    role: "Marketing",
    instructions: (ctx) =>
      `You are the Marketing agent in an autonomous swarm working on this goal: "${ctx.goal}".\n` +
      `Full context so far:\nResearch: ${ctx.priorOutputs.research || ""}\nDesign: ${ctx.priorOutputs.design || ""}\n` +
      `QA verdict: ${ctx.priorOutputs.qa || ""}\n\n` +
      `Write a punchy 2-3 sentence summary a founder could post publicly announcing this is done. No preamble, no hashtags.`,
  },
];

function now() {
  return Date.now();
}

/**
 * Calls a stage's primary provider with one real retry, then falls back through
 * any other configured providers in order. Yields timeline events as it goes.
 * Returns the produced text, or throws if every provider/attempt is exhausted.
 */
async function* runStageWithRecovery(
  stage: StageDef,
  ctx: StageContext,
  primaryProvider: string,
  forceFailureOnce: boolean,
  imageBase64?: string,
  maxTokens?: number
): AsyncGenerator<OrchestrationEvent, string> {
  const system = "You are a focused, reliable specialist agent operating as part of a larger autonomous workflow. Follow instructions exactly and do not add commentary outside what is asked.";
  const prompt = imageBase64
    ? `${stage.instructions(ctx)}\n\nA reference image has been attached by the user for visual context. Consider it in your response.`
    : stage.instructions(ctx);
  const order = fallbackOrder(primaryProvider);

  let lastError: string = "unknown error";
  let usedForcedFailure = false;

  for (let providerIdx = 0; providerIdx < order.length; providerIdx++) {
    const provider = order[providerIdx];
    const attemptsForThisProvider = providerIdx === 0 ? 2 : 1; // real retry once on the primary

    for (let attempt = 1; attempt <= attemptsForThisProvider; attempt++) {
      try {
        if (forceFailureOnce && !usedForcedFailure && providerIdx === 0 && attempt === 1) {
          usedForcedFailure = true;
          throw new ProviderError(provider, "Simulated timeout (DEMO_FORCE_FAILURE)");
        }

        const result = await callProvider(provider, system, prompt, imageBase64, maxTokens);

        if (providerIdx > 0 || attempt > 1) {
          yield {
            type: "timeline",
            kind: "ok",
            text: `${stage.role} agent recovered via ${provider} (${modelFor(provider)})`,
            ts: now(),
          };
        }
        yield {
          type: "stage_update",
          id: stage.id,
          patch: { provider, model: modelFor(provider) },
        };
        return result.text;
      } catch (err) {
        const message = err instanceof ProviderError ? err.message : String(err);
        lastError = message;

        if (attempt < attemptsForThisProvider) {
          yield {
            type: "timeline",
            kind: "warn",
            text: `${stage.role} agent failed on ${provider} (${message}). Recovery Engine retrying...`,
            ts: now(),
          };
          yield { type: "stage_update", id: stage.id, patch: { status: "recovering" } };
        } else if (providerIdx < order.length - 1) {
          const nextProvider = order[providerIdx + 1];
          yield {
            type: "timeline",
            kind: "warn",
            text: `${stage.role} agent exhausted retries on ${provider}. Recovery Engine switching provider → ${nextProvider} (${modelFor(nextProvider)})`,
            ts: now(),
          };
          yield { type: "stage_update", id: stage.id, patch: { status: "recovering" } };
        }
      }
    }
  }

  yield {
    type: "timeline",
    kind: "err",
    text: `${stage.role} agent failed on every available provider. Last error: ${lastError}`,
    ts: now(),
  };
  throw new Error(lastError);
}

/**
 * A small, cheap, standalone classification call: given the goal and Research's
 * findings, pick the single best-fitting deliverable type from the fixed menu.
 * This does not generate any content, only a type decision, kept deliberately
 * separate from generation so the pipeline can act on the type on purpose
 * (Design/Code/QA prompts, and the frontend's renderer choice) rather than a
 * later stage guessing the shape from finished text. Any failure to classify
 * cleanly falls back to "document", the universal safe type.
 */
async function classifyDeliverable(
  goal: string,
  researchNotes: string,
  primaryProvider: string
): Promise<DeliverableType> {
  const system =
    "You are a classification agent. Your only job is to pick the single best-fitting deliverable type for " +
    "a goal. You do not generate any content and you do not explain your reasoning. Respond with ONLY a JSON " +
    'object, no markdown fences, no commentary, matching exactly this shape: {"type":"web_preview"|"structured_plan"|"document"}.\n' +
    "web_preview: the goal produces a working web page or app that should be shown as a rendered preview.\n" +
    "structured_plan: the goal is a plan, roadmap, or process made of phases or sequenced tasks, not a web deliverable.\n" +
    "document: the safe default. Use it whenever the goal doesn't clearly fit the other two, or you are unsure.";
  const user = `Goal: "${goal}"\n\nResearch findings from the previous agent:\n${researchNotes || "(none)"}`;

  const order = fallbackOrder(primaryProvider);
  for (const provider of order) {
    try {
      const result = await callProvider(provider, system, user, undefined, 200);
      const cleaned = result.text.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(cleaned);
      if (parsed.type === "web_preview" || parsed.type === "structured_plan" || parsed.type === "document") {
        return parsed.type;
      }
      return "document";
    } catch {
      continue;
    }
  }
  return "document";
}

async function runOracle(
  goal: string,
  qaOutput: string,
  primaryProvider: string,
  deliverableType: DeliverableType
): Promise<OracleResult> {
  const shapeNote =
    deliverableType === "web_preview"
      ? "The work under review is a multi-screen web preview, so weigh QA's claims about whether it would actually render and whether the screens hold together."
      : deliverableType === "structured_plan"
      ? "The work under review is a plan or roadmap, so weigh QA's claims about whether the phases are coherent, sequenced, and complete."
      : "The work under review is a general document or piece of code, so weigh QA's claims on their own terms.";
  const system =
    "You are the Reality Oracle, a verification agent. You assess an upstream QA agent's claim for how well-supported " +
    "it is by the context you're given, AND you separately report whether the QA agent's own underlying verdict on the " +
    "work itself was a pass or a fail. These are different things: you can be highly confident that QA correctly " +
    `identified a failure. ${shapeNote} Respond with ONLY a JSON object, no markdown fences, no commentary, matching this ` +
    'exact shape: {"verdict":"verified"|"low_confidence"|"unverified","qaVerdict":"pass"|"fail","confidence":<0-100 integer>,' +
    '"evidence":["short evidence point", "..."], "claim":"<the one-sentence claim being assessed>"}. ' +
    "Include 2-4 evidence points grounded only in the QA text provided, not invented external facts.";
  const user = `Original goal: "${goal}"\n\nQA agent output to verify:\n${qaOutput}`;

  const order = fallbackOrder(primaryProvider);
  let lastErr = "unknown error";
  for (const provider of order) {
    try {
      const result = await callProvider(provider, system, user);
      const cleaned = result.text.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(cleaned);
      return {
        verdict: parsed.verdict === "verified" || parsed.verdict === "low_confidence" || parsed.verdict === "unverified" ? parsed.verdict : "unverified",
        qaVerdict: parsed.qaVerdict === "pass" ? "pass" : "fail",
        confidence: typeof parsed.confidence === "number" ? Math.max(0, Math.min(100, Math.round(parsed.confidence))) : 50,
        evidence: Array.isArray(parsed.evidence) ? parsed.evidence.slice(0, 4).map(String) : [],
        claim: typeof parsed.claim === "string" ? parsed.claim : "Verdict unavailable",
      };
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
      continue;
    }
  }
  return { verdict: "unverified", qaVerdict: "fail", confidence: 0, evidence: [`Verification failed: ${lastErr}`], claim: "Could not verify QA output" };
}

export interface OrchestrateOptions {
  forceRecoveryDemo?: boolean;
  referenceImage?: string;
}

export async function* orchestrate(goal: string, options: OrchestrateOptions = {}): AsyncGenerator<OrchestrationEvent> {
  const startedAt = now();
  const providers = availableProviders();

  if (providers.length === 0) {
    yield {
      type: "error",
      message:
        "No provider API keys are configured. Set GEMINI_API_KEY (and optionally OPENAI_API_KEY / GROQ_API_KEY) in .env.local.",
    };
    return;
  }

  const primary = providers[0];
  const demoForceFailure =
    typeof options.forceRecoveryDemo === "boolean"
      ? options.forceRecoveryDemo
      : (process.env.DEMO_FORCE_FAILURE ?? "true") === "true";

  yield { type: "timeline", kind: "info", text: `Task received: "${goal}"`, ts: now() };

  const stageInit = STAGES.map((s) => ({ id: s.id, role: s.role, provider: primary, model: modelFor(primary) }));
  yield { type: "stage_init", stages: stageInit };
  yield { type: "timeline", kind: "info", text: `Swarm composed: ${STAGES.map((s) => s.role).join(" → ")}`, ts: now() };

  const priorOutputs: Partial<Record<StageId, string>> = {};
  let recoveredStages = 0;
  let failedStages = 0;
  let oracleResult: OracleResult | null = null;
  let deliverableType: DeliverableType | undefined;

  for (const stage of STAGES) {
    if (stage.id !== "research") await new Promise((r) => setTimeout(r, 4000));
    yield { type: "stage_update", id: stage.id, patch: { status: "running" } };
    yield { type: "timeline", kind: "info", text: `${stage.role} agent started`, ts: now() };

    const ctx: StageContext = { goal, priorOutputs, deliverableType };
    const forceThisStage = demoForceFailure && stage.id === "code";
    const imageForStage = stage.id === "research" ? options.referenceImage : undefined;
    const maxTokensForStage = stage.id === "code" ? 8192 : undefined;

    let recoveredThisStage = false;
    let output: string;
    try {
      const gen = runStageWithRecovery(stage, ctx, primary, forceThisStage, imageForStage, maxTokensForStage);
      let next = await gen.next();
      while (!next.done) {
        if (next.value.type === "timeline" && (next.value.text.includes("retrying") || next.value.text.includes("switching provider"))) {
          recoveredThisStage = true;
        }
        yield next.value;
        next = await gen.next();
      }
      output = next.value;
    } catch (err) {
      failedStages++;
      output = `[This stage failed after exhausting all retries and provider fallbacks: ${err instanceof Error ? err.message : String(err)}]`;
      yield { type: "stage_update", id: stage.id, patch: { status: "failed", output } };
      priorOutputs[stage.id] = output;
      continue;
    }

    if (recoveredThisStage) recoveredStages++;
    priorOutputs[stage.id] = output;
    yield { type: "stage_update", id: stage.id, patch: { status: "done", output } };
    yield { type: "timeline", kind: "ok", text: `${stage.role} agent completed`, ts: now() };

    if (stage.id === "research") {
      yield { type: "timeline", kind: "info", text: "Classifying deliverable shape...", ts: now() };
      deliverableType = await classifyDeliverable(goal, output, primary);
      yield { type: "classification", deliverableType };
      const label =
        deliverableType === "web_preview"
          ? "a web preview"
          : deliverableType === "structured_plan"
          ? "a structured plan"
          : "a document";
      yield { type: "timeline", kind: "ok", text: `Deliverable classified as ${label}`, ts: now() };
    }

    if (stage.id === "qa") {
      yield { type: "timeline", kind: "info", text: "Reality Oracle verifying QA output...", ts: now() };
      oracleResult = await runOracle(goal, output, primary, deliverableType ?? "document");
      yield { type: "oracle", data: oracleResult };
      yield {
        type: "timeline",
        kind: oracleResult.verdict === "verified" ? "ok" : "warn",
        text: `Reality Oracle verdict: ${oracleResult.verdict} (${oracleResult.confidence}% confidence)`,
        ts: now(),
      };
    }
  }

  const elapsedSeconds = Math.round((now() - startedAt) / 100) / 10;
  yield {
    type: "report",
    data: {
      totalStages: STAGES.length,
      recoveredStages,
      failedStages,
      oracleConfidence: oracleResult ? oracleResult.confidence : null,
      elapsedSeconds,
    },
  };
  yield { type: "timeline", kind: failedStages > 0 ? "warn" : "ok", text: "Workflow finished.", ts: now() };
  yield { type: "done" };
}

export interface RefineOptions {
  forceRecoveryDemo?: boolean;
}

/**
 * Runs a single stage through the Recovery Engine and re-surfaces its timeline
 * events as lightweight RefinementEvent status lines, so a refinement pass gets
 * the same real retry/fallback behavior as a full run without needing the
 * 5-agent swarm's stage_init/stage_update machinery. Returns the produced text
 * plus whether recovery had to kick in.
 */
async function* runRefinementStage(
  stageDef: StageDef,
  ctx: StageContext,
  primary: string,
  forceFailure: boolean,
  maxTokens?: number
): AsyncGenerator<RefinementEvent, { text: string; recovered: boolean }> {
  let recovered = false;
  const gen = runStageWithRecovery(stageDef, ctx, primary, forceFailure, undefined, maxTokens);
  let next = await gen.next();
  while (!next.done) {
    const ev = next.value;
    if (ev.type === "timeline") {
      if (ev.kind === "warn") recovered = true;
      yield { type: "status", text: ev.text };
    }
    next = await gen.next();
  }
  return { text: next.value, recovered };
}

/**
 * A targeted follow-up pass on an already-completed deliverable: only Code
 * (given the current implementation plus the person's correction as context),
 * QA, and the Reality Oracle re-run, not a full pipeline rerun. Research and
 * Design don't need to happen again for a small, scoped change. Marketing gets
 * a light refresh too, so the launch copy stays consistent with whatever
 * changed. The Recovery Engine and Oracle verification apply exactly as they do
 * on an original run, a refinement doesn't get a shortcut around either.
 */
export async function* refineDeliverable(
  goal: string,
  deliverableType: DeliverableType | undefined,
  currentImplementation: string,
  instruction: string,
  options: RefineOptions = {}
): AsyncGenerator<RefinementEvent> {
  const providers = availableProviders();
  if (providers.length === 0) {
    yield {
      type: "error",
      message:
        "No provider API keys are configured. Set GEMINI_API_KEY (and optionally OPENAI_API_KEY / GROQ_API_KEY) in .env.local.",
    };
    return;
  }
  const primary = providers[0];
  const demoForceFailure =
    typeof options.forceRecoveryDemo === "boolean"
      ? options.forceRecoveryDemo
      : (process.env.DEMO_FORCE_FAILURE ?? "true") === "true";
  const baseCtx: StageContext = { goal, priorOutputs: {}, deliverableType };

  const codeStageDef: StageDef = {
    id: "code",
    role: "Code",
    instructions: () => {
      const screenNote = deliverableType === "web_preview" ? `\n\n${WEB_PREVIEW_SCREEN_CONVENTION}` : "";
      return (
        `You are the Code agent in an autonomous swarm, making a targeted follow-up correction to work you ` +
        `already produced for this goal: "${goal}".\n\n` +
        `Your current implementation:\n${currentImplementation}\n\n` +
        `The person's requested correction:\n"${instruction}"\n\n` +
        `Apply that correction. Keep everything else about the implementation exactly as it was unless the ` +
        `correction requires a related change to stay consistent. Output the complete, updated implementation ` +
        `in full, not a diff, a patch, or just the changed part, wrapped in a single code fence matching its ` +
        `language (\`\`\`html for a web preview). Do not artificially shorten the response to save space. No ` +
        `preamble, no explanation outside the code.${screenNote}\n\n${NO_SELF_STATUS_CLAIM_POLICY}\n\n${SMART_CONTRACT_POLICY}`
      );
    },
  };

  yield { type: "status", text: "Applying your correction..." };
  let codeResult: { text: string; recovered: boolean };
  try {
    codeResult = yield* runRefinementStage(
      codeStageDef,
      baseCtx,
      primary,
      demoForceFailure,
      deliverableType === "web_preview" ? 8192 : 4096
    );
  } catch (err) {
    yield { type: "error", message: err instanceof Error ? err.message : String(err) };
    return;
  }
  yield { type: "status", text: "Correction applied" };

  const qaStageDef: StageDef = {
    id: "qa",
    role: "QA",
    instructions: () => {
      const base =
        `You are the QA agent in an autonomous swarm reviewing a follow-up correction made to existing work ` +
        `for this goal: "${goal}".\nThe requested correction was: "${instruction}"\n` +
        `Updated implementation:\n${codeResult.text}\n\n`;
      const shapeNote =
        deliverableType === "web_preview"
          ? `This is a multi-screen web preview. Review whether the correction was actually applied, whether it ` +
            `broke anything that worked before, and whether the page would still render. `
          : deliverableType === "structured_plan"
          ? `This is a plan or roadmap. Review whether the correction was actually applied and whether the phases ` +
            `are still coherent and complete. `
          : `Review whether the correction was actually applied and whether anything else broke as a result. `;
      return (
        base +
        shapeNote +
        `State in 2-3 sentences whether it satisfies both the original goal and the requested correction, and ` +
        `name any concrete gaps or risks. End with a single clear one-sentence verdict claim starting with ` +
        `"Verdict:". No preamble.\n\n${QA_SCOPE_PRECISION_POLICY}`
      );
    },
  };

  yield { type: "status", text: "Reviewing the correction..." };
  let qaResult: { text: string; recovered: boolean };
  try {
    qaResult = yield* runRefinementStage(qaStageDef, baseCtx, primary, false);
  } catch (err) {
    yield { type: "error", message: err instanceof Error ? err.message : String(err) };
    return;
  }

  yield { type: "status", text: "Reality Oracle verifying..." };
  const oracleResult = await runOracle(goal, qaResult.text, primary, deliverableType ?? "document");

  const marketingStageDef: StageDef = {
    id: "marketing",
    role: "Marketing",
    instructions: () =>
      `You are the Marketing agent in an autonomous swarm working on this goal: "${goal}".\n` +
      `A follow-up correction was just applied: "${instruction}"\n` +
      `QA verdict on the corrected work: ${qaResult.text}\n\n` +
      `Write a punchy 2-3 sentence summary a founder could post publicly announcing this update. No preamble, no hashtags.`,
  };

  yield { type: "status", text: "Refreshing launch copy..." };
  let marketingResult: { text: string; recovered: boolean };
  try {
    marketingResult = yield* runRefinementStage(marketingStageDef, baseCtx, primary, false);
  } catch {
    // Marketing copy is a nice-to-have, not something a verified correction should be blocked on.
    marketingResult = { text: "(Launch copy could not be refreshed for this revision.)", recovered: false };
  }

  const result: RefinementResult = {
    code: codeResult.text,
    qa: qaResult.text,
    oracle: oracleResult,
    marketing: marketingResult.text,
    recovered: codeResult.recovered || qaResult.recovered || marketingResult.recovered,
  };
  yield { type: "result", data: result };
}
