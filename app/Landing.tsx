"use client";

import { useEffect, useState } from "react";
import { Niche } from "./niches";
import { useTypewriter, EXAMPLE_GOALS } from "./useTypewriter";
import NicheCarousel from "./NicheCarousel";
import Footer from "./Footer";
import PromptControls from "./PromptControls";
import { loadRuns, StoredRun } from "./runsStorage";

const CAPABILITIES = [
  {
    title: "Composes a swarm",
    body: "One goal becomes five specialist agents with a defined order and shared context. Not five copies of the same prompt.",
  },
  {
    title: "Recovers from failure",
    body: "A failed call gets a real retry, then a real fallback to another provider. You can watch it happen in the timeline, not just take our word for it.",
  },
  {
    title: "Verifies before it ships",
    body: "The Reality Oracle checks the QA agent's own verdict against its evidence. It can catch QA being wrong, not just repeat what QA said.",
  },
  {
    title: "Hands you a real deliverable",
    body: "One file: the implementation, the QA review, and the verification evidence, all bundled together. Not five disconnected chat replies you have to piece together yourself.",
  },
];

const FAQS = [
  {
    q: "Is the failure recovery real or staged?",
    a: "The first attempt on the Code stage is deliberately failed so the recovery flow is visible on every demo run, since live model calls don't fail on command. Everything after that, the retry and the provider switch, is the same real code path a genuine outage would trigger. That's disclosed here, not hidden.",
  },
  {
    q: "What is the Reality Oracle actually checking?",
    a: "It re-reads the QA agent's own verdict against the evidence in that verdict and returns a separate confidence score. It's an LLM-judge check, not external fact-checking.",
  },
  {
    q: "What happens if every provider fails?",
    a: "That stage gets marked failed and the run continues. The final report says so honestly instead of pretending everything passed.",
  },
  {
    q: "Which models does it use?",
    a: "It's provider-agnostic by design. Gemini, OpenAI, and Groq are all supported, and the Recovery Engine falls back across whichever ones you have configured.",
  },
];

export default function Landing({
  onRun,
  onSelectNiche,
  onOpenRun,
  refImage,
  onAttachImage,
  onRemoveImage,
  forceRecoveryDemo,
  onSetForceRecoveryDemo,
}: {
  onRun: (goal: string) => void;
  onSelectNiche: (niche: Niche) => void;
  onOpenRun: (run: StoredRun) => void;
  refImage: string | null;
  onAttachImage: (dataUrl: string) => void;
  onRemoveImage: () => void;
  forceRecoveryDemo: boolean | null;
  onSetForceRecoveryDemo: (v: boolean | null) => void;
}) {
  const [value, setValue] = useState("");
  const [openCap, setOpenCap] = useState<number | null>(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [tab, setTab] = useState<"new" | "recent">("new");
  const [runs, setRuns] = useState<StoredRun[]>([]);
  const { placeholder, pause, resume } = useTypewriter(EXAMPLE_GOALS);

  useEffect(() => {
    if (tab === "recent") setRuns(loadRuns());
  }, [tab]);

  function submit() {
    const g = value.trim();
    if (!g) return;
    onRun(g);
  }

  return (
    <div id="hero">
      <nav className="v-nav">
        <div className="v-nav-left">
          <div className="v-logo">
            <div className="v-logo-mark" />
            <span className="v-wordmark">Verity</span>
          </div>
          <div className="v-nav-links">
            <a onClick={() => document.getElementById("prompt-section")?.scrollIntoView({ behavior: "smooth" })}>
              Start a task
            </a>
            <a onClick={() => document.getElementById("capabilities")?.scrollIntoView({ behavior: "smooth" })}>
              How it works
            </a>
            <a onClick={() => document.getElementById("faq")?.scrollIntoView({ behavior: "smooth" })}>FAQ</a>
          </div>
        </div>
        <div className="v-nav-right">
          <span className="provider-label">Providers</span>
          <ProviderDots />
        </div>
      </nav>

      <div className="mega-section">
        <h1 className="mega-h1">
          Every agent fails eventually.
          <br />
          <span className="accent-word">This one recovers.</span>
        </h1>
        <p className="mega-sub">
          Verity composes a swarm, watches it work, catches failures mid-run, and verifies the result before it
          ever reaches you.
        </p>
      </div>

      <div className="prompt-section" id="prompt-section">
        <div className="hero-shell">
          <div className="v-toggle">
            <button className={tab === "new" ? "active" : ""} onClick={() => setTab("new")}>
              New task
            </button>
            <button className={tab === "recent" ? "active" : ""} onClick={() => setTab("recent")}>
              Recent runs
            </button>
          </div>

          {tab === "new" ? (
            <>
              <h2 className="v-h2">What should the swarm build?</h2>
              <p className="v-sub">Describe a goal, or pick a category below to see it in context.</p>
              <div className="v-card">
                <div className="v-pipeline-strip">
                  <span>Research</span>
                  <i>→</i>
                  <span>Design</span>
                  <i>→</i>
                  <span>Code</span>
                  <i>→</i>
                  <span>QA</span>
                  <i>→</i>
                  <span>Marketing</span>
                </div>
                <textarea
                  className="v-textarea"
                  rows={2}
                  value={value}
                  placeholder={placeholder}
                  onChange={(e) => setValue(e.target.value)}
                  onFocus={pause}
                  onBlur={() => {
                    if (value.trim() === "") resume();
                  }}
                />
                <div className="v-card-controls">
                  <PromptControls
                    refImage={refImage}
                    onAttachImage={onAttachImage}
                    onRemoveImage={onRemoveImage}
                    forceRecoveryDemo={forceRecoveryDemo}
                    onSetForceRecoveryDemo={onSetForceRecoveryDemo}
                  />
                  <div className="right-controls">
                    <button className="send-btn" onClick={submit}>
                      →
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="runs-row">
              {runs.length === 0 ? (
                <p className="empty-note">No runs yet on this device. Run a task and it shows up here.</p>
              ) : (
                runs.map((r) => (
                  <button className="run-card" key={r.id} onClick={() => onOpenRun(r)}>
                    <p className="run-goal">{r.goal}</p>
                    <span className={`run-status ${r.status}`}>{r.statusLabel}</span>
                    <span className="run-meta">
                      {r.agents} agents, {r.recoveries} recoveries, {r.elapsedSeconds}s
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      <NicheCarousel onSelect={onSelectNiche} />

      <div className="cap-section" id="capabilities">
        <div className="cap-inner">
          {CAPABILITIES.map((cap, i) => (
            <div className={`cap-item ${openCap === i ? "open" : ""}`} key={i}>
              <div className="cap-head" onClick={() => setOpenCap(openCap === i ? null : i)}>
                <span className="cap-title">{cap.title}</span>
                <span className="cap-arrow">↓</span>
              </div>
              <div className="cap-body">
                <p>{cap.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="pivot-section">
        <div className="pivot-label">Why this, not another agent demo</div>
        <h3 className="pivot-h3">
          Most agent demos show you the happy path. Verity shows you what happens when the path isn't happy, and
          proves it recovered anyway.
        </h3>
      </div>

      <div className="faq-section" id="faq">
        <div className="faq-inner">
          {FAQS.map((faq, i) => (
            <div className={`faq-item ${openFaq === i ? "open" : ""}`} key={i}>
              <div className="faq-head" onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                <span className="faq-q">{faq.q}</span>
                <span className="faq-plus">+</span>
              </div>
              <div className="faq-body">
                <p>{faq.a}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Footer />
    </div>
  );
}

function ProviderDots() {
  const [providers, setProviders] = useState<{ name: string; connected: boolean }[] | null>(null);

  useEffect(() => {
    fetch("/api/providers")
      .then((r) => r.json())
      .then((d) => setProviders(d.providers))
      .catch(() => setProviders(null));
  }, []);

  if (!providers) return <div className="provider-dots" />;

  return (
    <div className="provider-dots" title={providers.map((p) => `${p.name}: ${p.connected ? "connected" : "not configured"}`).join(", ")}>
      {providers.map((p) => (
        <span key={p.name} className={`pdot ${p.connected ? "on" : "off"}`} />
      ))}
    </div>
  );
}
