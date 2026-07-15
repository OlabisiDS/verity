import type { DeliverableType, DeliverableVersion } from "@/lib/types";

export interface StoredRun {
  id: string;
  goal: string;
  status: "done" | "warn";
  statusLabel: string;
  agents: number;
  recoveries: number;
  elapsedSeconds: number;
  ts: number;
  deliverableType: DeliverableType | null;
  /** The real, reopenable result: every version (v1 = original, v2+ = refinements). */
  versions: DeliverableVersion[];
}

const KEY = "verity-recent-runs";
// Lowered from 10: each run now stores full deliverable content (every version),
// not just a stats line, so fewer runs are kept to stay within reasonable
// localStorage size.
const MAX_RUNS = 5;

export function loadRuns(): StoredRun[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    // Runs saved before this shape existed have no id and no versions, and
    // would crash onOpenRun (which reads saved.versions.length) or produce
    // duplicate/undefined React keys in any list rendering them. Drop those
    // silently rather than showing an entry that can't actually be reopened,
    // and self-heal storage so this only has to filter once.
    const valid: StoredRun[] = parsed.filter(
      (r): r is StoredRun => !!r && typeof r.id === "string" && Array.isArray(r.versions) && r.versions.length > 0
    );
    if (valid.length !== parsed.length) {
      try {
        localStorage.setItem(KEY, JSON.stringify(valid));
      } catch {
        // best-effort cleanup, not required for correctness
      }
    }
    return valid;
  } catch {
    return [];
  }
}

/** Saves a run, or updates it in place (matched by id) if it already exists,
 * so a refinement pass can update the same run's entry with its new version
 * instead of creating a duplicate. */
export function saveRun(run: StoredRun) {
  if (typeof window === "undefined") return;
  try {
    const existing = loadRuns();
    const withoutThisRun = existing.filter((r) => r.id !== run.id);
    const updated = [run, ...withoutThisRun].slice(0, MAX_RUNS);
    localStorage.setItem(KEY, JSON.stringify(updated));
  } catch {
    // storage unavailable, skip silently
  }
}
