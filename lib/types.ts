export type StageId = "research" | "design" | "code" | "qa" | "marketing";

export type StageStatus = "queued" | "running" | "recovering" | "done" | "failed";

/**
 * The deliverable's shape, decided once per run by a dedicated classification
 * step right after Research, before Design/Code produce anything. This is data
 * that travels through the pipeline, not something re-guessed from output text
 * afterward. See lib/orchestrator.ts's classifyDeliverable().
 *
 * - web_preview: a working web page/app, rendered as a multi-screen HTML preview.
 * - structured_plan: a plan/roadmap/process. Classification supports this today,
 *   but Design/Code/rendering treat it as "document" for now, this is intentionally
 *   scoped as a follow-up (see project handoff, section 3, priority order).
 * - document: the universal safe fallback. Used whenever classification is
 *   ambiguous, or output doesn't parse the way its classified type expects.
 */
export type DeliverableType = "web_preview" | "structured_plan" | "document";

export interface StageDef {
  id: StageId;
  role: string;
  instructions: (ctx: StageContext) => string;
}

export interface StageContext {
  goal: string;
  priorOutputs: Partial<Record<StageId, string>>;
  /** Set once classification runs after Research. Undefined during Research itself. */
  deliverableType?: DeliverableType;
}

export interface OracleResult {
  verdict: "verified" | "low_confidence" | "unverified";
  qaVerdict: "pass" | "fail";
  confidence: number;
  evidence: string[];
  claim: string;
}

export interface ReportData {
  totalStages: number;
  recoveredStages: number;
  failedStages: number;
  oracleConfidence: number | null;
  elapsedSeconds: number;
}

// Discriminated union of everything the server can stream to the client.
export type OrchestrationEvent =
  | { type: "stage_init"; stages: { id: StageId; role: string; provider: string; model: string }[] }
  | { type: "timeline"; kind: "info" | "ok" | "warn" | "err"; text: string; ts: number }
  | { type: "stage_update"; id: StageId; patch: Partial<{ status: StageStatus; provider: string; model: string; output: string }> }
  | { type: "classification"; deliverableType: DeliverableType }
  | { type: "oracle"; data: OracleResult }
  | { type: "report"; data: ReportData }
  | { type: "done" }
  | { type: "error"; message: string };

/**
 * The result of one "Refine this result" pass: a targeted Code -> QA -> Oracle
 * (plus a light Marketing refresh) follow-up on an already-completed deliverable,
 * not a full pipeline rerun. See lib/orchestrator.ts's refineDeliverable().
 */
export interface RefinementResult {
  code: string;
  qa: string;
  oracle: OracleResult;
  marketing: string;
  /** Whether the Recovery Engine had to retry or switch providers during this pass. */
  recovered: boolean;
}

// Deliberately a separate, smaller stream from OrchestrationEvent: a refinement
// pass is a linear 3-step follow-up, not a 5-agent swarm, so it doesn't need
// stage_init/stage_update/report's shape, just a light status readout and one
// final result.
export type RefinementEvent =
  | { type: "status"; text: string }
  | { type: "result"; data: RefinementResult }
  | { type: "error"; message: string };

/**
 * One version of a deliverable within a run: the original (v1, instruction
 * undefined) or a refinement pass (v2+, instruction is what the person asked
 * for). Recent Runs and the version strip on the Final Deliverable panel are
 * both built from an array of these.
 */
export interface DeliverableVersion {
  id: string;
  label: string;
  code: string;
  qa: string;
  oracle: OracleResult | null;
  marketing: string;
  instruction?: string;
  ts: number;
}
