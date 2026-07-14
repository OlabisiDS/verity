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
