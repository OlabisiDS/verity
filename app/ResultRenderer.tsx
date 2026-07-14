"use client";

import { useEffect, useRef, useState } from "react";
import type { DeliverableType } from "@/lib/types";

function stripAllFences(text: string): string {
  return text
    .replace(/^```[a-zA-Z]*\s*\n?/, "")
    .replace(/\n?```\s*$/, "")
    .trim();
}

function looksLikeHtml(text: string): boolean {
  const t = text.toLowerCase();
  return t.includes("<!doctype") || t.includes("<html") || t.includes("<body");
}

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Injects a small navigation script into a self-contained HTML document so the
 * page can be paged through screen by screen. The Code agent's job is only to
 * mark screens with the `.verity-screen` convention (see orchestrator.ts); the
 * actual show/hide/postMessage wiring is written here, once, rather than trusted
 * to model-generated JavaScript on every run.
 */
function injectScreenNavScript(html: string): string {
  const script = `
<script>
(function () {
  function init() {
    var screens = Array.prototype.slice.call(document.querySelectorAll(".verity-screen"));
    if (screens.length === 0) {
      window.parent.postMessage({ type: "verity-ready", count: 1, titles: [] }, "*");
      return;
    }
    var titles = screens.map(function (el, idx) {
      return el.getAttribute("data-verity-title") || ("Screen " + (idx + 1));
    });
    function show(i) {
      screens.forEach(function (el, idx) {
        el.style.display = idx === i ? "" : "none";
      });
    }
    show(0);
    window.parent.postMessage({ type: "verity-ready", count: screens.length, titles: titles }, "*");
    window.addEventListener("message", function (ev) {
      var d = ev.data;
      if (!d || d.type !== "verity-goto") return;
      var i = Math.max(0, Math.min(screens.length - 1, d.index));
      show(i);
    });
  }
  if (document.readyState === "complete" || document.readyState === "interactive") {
    init();
  } else {
    document.addEventListener("DOMContentLoaded", init);
  }
})();
</script>`;

  if (/<\/body>/i.test(html)) {
    return html.replace(/<\/body>/i, `${script}\n</body>`);
  }
  return `${html}\n${script}`;
}

interface ReadyMessage {
  type: "verity-ready";
  count: number;
  titles: string[];
}

function isReadyMessage(data: unknown): data is ReadyMessage {
  return !!data && typeof data === "object" && (data as { type?: unknown }).type === "verity-ready";
}

// Phrases the Code agent is already instructed never to use (see
// NO_SELF_STATUS_CLAIM_POLICY in lib/orchestrator.ts). That prompt instruction is
// the primary defense; this is a second layer for when it doesn't hold. Kept as a
// short, specific list rather than a broad word match, since something like
// "verified" alone appears in plenty of legitimate copy unrelated to a status claim.
const SELF_STATUS_BADGE_PHRASES = [
  "production ready",
  "production-ready",
  "ready for production",
  "ready for launch",
  "ready to deploy",
  "ready to launch",
  "launch ready",
  "fully verified",
  "all systems go",
  "status: live",
  "status: ready",
  "status: verified",
];

/**
 * Second layer of defense against the Code stage's own output contradicting a
 * QA rejection in the same run: only used when QA rejected the work for this run
 * (see the qaRejected prop). Parses the HTML, finds small badge-like elements
 * whose text matches a known self-claimed-readiness phrase, and neutralizes just
 * that element rather than touching the rest of the page. Best-effort by nature,
 * since it depends on matching the phrases the model actually produced.
 */
function sanitizeSelfClaimedStatus(html: string): string {
  if (typeof window === "undefined" || typeof DOMParser === "undefined") return html;
  try {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const isBadgeMatch = (el: Element) => {
      const text = (el.textContent || "").trim().toLowerCase();
      return text.length > 0 && text.length <= 60 && SELF_STATUS_BADGE_PHRASES.some((p) => text.includes(p));
    };
    const all = Array.from(doc.body.querySelectorAll("*"));
    for (const el of all) {
      if (!isBadgeMatch(el)) continue;
      // Only neutralize the innermost matching element, so a large ancestor
      // that happens to contain the badge doesn't get its whole content wiped.
      const hasMatchingDescendant = Array.from(el.querySelectorAll("*")).some(isBadgeMatch);
      if (hasMatchingDescendant) continue;
      el.textContent = "Pending review";
      el.setAttribute("data-verity-status-overridden", "true");
    }
    return `<!doctype html>\n${doc.documentElement.outerHTML}`;
  } catch {
    return html;
  }
}

function WebPreviewRenderer({
  text,
  filenameHint,
  qaRejected,
}: {
  text: string;
  filenameHint: string;
  qaRejected?: boolean;
}) {
  const rawClean = stripAllFences(text);
  const clean = qaRejected ? sanitizeSelfClaimedStatus(rawClean) : rawClean;
  const [copied, setCopied] = useState(false);
  const [screenCount, setScreenCount] = useState<number | null>(null);
  const [screenTitles, setScreenTitles] = useState<string[]>([]);
  const [currentScreen, setCurrentScreen] = useState(0);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Classification said web_preview, but the model's actual output is the only
  // thing that decides whether we can render it as one. If it doesn't look like
  // real HTML markup, fall back to the document view rather than a blank frame.
  const validHtml = looksLikeHtml(rawClean);

  useEffect(() => {
    if (!validHtml) return;
    function onMessage(ev: MessageEvent) {
      if (ev.source !== iframeRef.current?.contentWindow) return;
      if (isReadyMessage(ev.data)) {
        setScreenCount(ev.data.count);
        setScreenTitles(ev.data.titles);
        setCurrentScreen(0);
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [validHtml]);

  if (!validHtml) {
    return <DocumentRenderer text={text} filenameHint={filenameHint} />;
  }

  const withNav = injectScreenNavScript(clean);

  function goTo(index: number) {
    iframeRef.current?.contentWindow?.postMessage({ type: "verity-goto", index }, "*");
    setCurrentScreen(index);
  }

  function copy() {
    navigator.clipboard
      .writeText(clean)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      })
      .catch(() => {});
  }

  function download() {
    downloadFile(`${filenameHint}.html`, clean, "text/html");
  }

  const multiScreen = (screenCount ?? 0) > 1;

  return (
    <div className="result-renderer">
      {multiScreen && (
        <div className="result-tabs">
          <button className="btn-ghost btn-sm" onClick={() => goTo(Math.max(0, currentScreen - 1))} disabled={currentScreen === 0}>
            ← Prev
          </button>
          <span className="screen-title">
            {screenTitles[currentScreen] || `Screen ${currentScreen + 1}`} ({currentScreen + 1}/{screenCount})
          </span>
          <button
            className="btn-ghost btn-sm"
            onClick={() => goTo(Math.min((screenCount ?? 1) - 1, currentScreen + 1))}
            disabled={currentScreen === (screenCount ?? 1) - 1}
          >
            Next →
          </button>
        </div>
      )}
      <iframe ref={iframeRef} className="result-iframe" srcDoc={withNav} sandbox="allow-scripts" title="Result preview" />
      <div className="result-actions">
        <button className="btn btn-primary btn-sm" onClick={download}>
          Download HTML file
        </button>
        <button className="btn btn-ghost btn-sm" onClick={copy}>
          {copied ? "Copied" : "Copy code"}
        </button>
      </div>
    </div>
  );
}

/**
 * The universal safe renderer: clean prose with fenced code blocks kept as code.
 * Used for the "document" type, and as the fallback whenever a more specific
 * renderer's expectations about the content don't actually hold at runtime.
 */
function DocumentRenderer({ text, filenameHint }: { text: string; filenameHint: string }) {
  const [copied, setCopied] = useState(false);
  const fenceMatch = text.match(/```[a-zA-Z]*\n[\s\S]*?\n```/);

  if (fenceMatch) {
    const clean = stripAllFences(text);
    const lineCount = clean.split("\n").filter(Boolean).length;

    function copy() {
      navigator.clipboard
        .writeText(clean)
        .then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        })
        .catch(() => {});
    }
    function download() {
      downloadFile(`${filenameHint}.txt`, clean, "text/plain");
    }

    return (
      <div className="result-ready-card">
        <div className="result-ready-icon">✓</div>
        <div className="result-ready-text">
          <p className="result-ready-title">Implementation ready</p>
          <p className="result-ready-meta">{lineCount} lines of code</p>
        </div>
        <div className="result-actions">
          <button className="btn btn-primary btn-sm" onClick={download}>
            Download file
          </button>
          <button className="btn btn-ghost btn-sm" onClick={copy}>
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
    );
  }

  return <div className="result-prose">{text}</div>;
}

function isBulletList(text: string): string[] | null {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const bulletLines = lines.filter((l) => l.startsWith("*") || l.startsWith("-"));
  if (bulletLines.length >= 3 && bulletLines.length >= lines.length * 0.6) {
    return bulletLines.map((l) => l.replace(/^[*-]\s*/, ""));
  }
  return null;
}

function looksLikeCode(text: string): boolean {
  return text.includes("```") || looksLikeHtml(text) || /^\s*(function|const|class|import|CREATE TABLE|SELECT|def |#include)/im.test(text);
}

/**
 * Best-effort content-shape detection on raw text. Kept only for call sites that
 * render a stage's raw output without a classified deliverable type (the
 * Research/Design/QA/Marketing previews in the Agents panel), where the shape
 * is inherently bullets or prose and there's nothing left to classify on purpose.
 * The classified deliverable (the Code stage's final output) never uses this path.
 */
function LegacyHeuristicRenderer({ text, filenameHint }: { text: string; filenameHint: string }) {
  const [copied, setCopied] = useState(false);
  const bullets = isBulletList(text);
  if (bullets) {
    return (
      <div className="result-board">
        {bullets.map((b, i) => (
          <div className="result-card" key={i}>
            <span className="result-card-num">{i + 1}</span>
            <p>{b}</p>
          </div>
        ))}
      </div>
    );
  }

  if (looksLikeCode(text)) {
    const clean = stripAllFences(text);
    const isHtml = looksLikeHtml(clean);
    const ext = isHtml ? "html" : "txt";

    function copy() {
      navigator.clipboard
        .writeText(clean)
        .then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        })
        .catch(() => {});
    }
    function download() {
      downloadFile(`${filenameHint}.${ext}`, clean, isHtml ? "text/html" : "text/plain");
    }

    if (isHtml) {
      return (
        <div className="result-renderer">
          <iframe className="result-iframe" srcDoc={clean} sandbox="allow-scripts" title="Result preview" />
          <div className="result-actions">
            <button className="btn btn-primary btn-sm" onClick={download}>
              Download HTML file
            </button>
            <button className="btn btn-ghost btn-sm" onClick={copy}>
              {copied ? "Copied" : "Copy code"}
            </button>
          </div>
        </div>
      );
    }

    const lineCount = clean.split("\n").filter(Boolean).length;
    return (
      <div className="result-ready-card">
        <div className="result-ready-icon">✓</div>
        <div className="result-ready-text">
          <p className="result-ready-title">Implementation ready</p>
          <p className="result-ready-meta">{lineCount} lines of code</p>
        </div>
        <div className="result-actions">
          <button className="btn btn-primary btn-sm" onClick={download}>
            Download file
          </button>
          <button className="btn btn-ghost btn-sm" onClick={copy}>
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
    );
  }

  return <div className="result-prose">{text}</div>;
}

export default function ResultRenderer({
  text,
  filenameHint = "implementation",
  deliverableType,
  qaRejected,
}: {
  text: string;
  filenameHint?: string;
  deliverableType?: DeliverableType;
  /** Whether QA (as confirmed by the Reality Oracle) rejected this run's work.
   * When true, the web preview renderer neutralizes any self-claimed readiness
   * badge in the output, so it can't visibly contradict that verdict. */
  qaRejected?: boolean;
}) {
  // Classification is the primary signal, but it's a prediction made before Code
  // ever runs, and Code can still hand back something that doesn't match it (a
  // goal classified as structured_plan can still come back as a full HTML page).
  // Never let a classification mismatch fall through to raw unformatted text: if
  // the actual output clearly is an HTML document, render it as web_preview
  // regardless of what was classified.
  const effectiveType: DeliverableType | undefined =
    deliverableType !== undefined && deliverableType !== "web_preview" && looksLikeHtml(stripAllFences(text))
      ? "web_preview"
      : deliverableType;

  if (effectiveType === "web_preview") {
    return <WebPreviewRenderer text={text} filenameHint={filenameHint} qaRejected={qaRejected} />;
  }
  // structured_plan is classified today but its dedicated board/timeline UI is
  // scoped as a follow-up (see project handoff, section 3). Render it as a
  // document for now rather than building a half-finished board view.
  if (effectiveType === "structured_plan" || effectiveType === "document") {
    return <DocumentRenderer text={text} filenameHint={filenameHint} />;
  }
  return <LegacyHeuristicRenderer text={text} filenameHint={filenameHint} />;
}
