export interface StoredRun {
  goal: string;
  status: "done" | "warn";
  statusLabel: string;
  agents: number;
  recoveries: number;
  elapsedSeconds: number;
  ts: number;
}

const KEY = "verity-recent-runs";
const MAX_RUNS = 10;

export function loadRuns(): StoredRun[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveRun(run: StoredRun) {
  if (typeof window === "undefined") return;
  try {
    const existing = loadRuns();
    const updated = [run, ...existing].slice(0, MAX_RUNS);
    localStorage.setItem(KEY, JSON.stringify(updated));
  } catch {
    // storage unavailable, skip silently
  }
}
