"use client";

import { useState } from "react";
import { Niche } from "./niches";
import { NICHE_ICONS } from "./nicheIcons";
import PromptControls from "./PromptControls";

const NICHE_DETAIL_PLACEHOLDER = "Describe your own goal, or pick an example below";

export default function NicheDetail({
  niche,
  onBack,
  onRun,
  refImage,
  onAttachImage,
  onRemoveImage,
  forceRecoveryDemo,
  onSetForceRecoveryDemo,
}: {
  niche: Niche;
  onBack: () => void;
  onRun: (goal: string) => void;
  refImage: string | null;
  onAttachImage: (dataUrl: string) => void;
  onRemoveImage: () => void;
  forceRecoveryDemo: boolean | null;
  onSetForceRecoveryDemo: (v: boolean | null) => void;
}) {
  const [value, setValue] = useState("");
  const Icon = NICHE_ICONS[niche.icon];

  function submit() {
    const g = value.trim();
    if (!g) return;
    onRun(g);
  }

  return (
    <div className="niche-detail">
      <nav className="v-nav">
        <div className="v-logo">
          <div className="v-logo-mark" />
          <span className="v-wordmark">Verity</span>
        </div>
        <button className="back-btn" onClick={onBack}>
          ← All categories
        </button>
      </nav>

      <div className="nd-hero">
        <div className="nd-emblem" style={{ background: niche.emblem }}>
          {Icon && <Icon size={24} color="#fff" strokeWidth={2} />}
        </div>
        <h1 className="nd-h1">{niche.name}</h1>
        <p className="nd-p">{niche.desc}</p>
      </div>

      <div className="nd-prompt-box">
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
            placeholder={NICHE_DETAIL_PLACEHOLDER}
            onChange={(e) => setValue(e.target.value)}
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
      </div>

      <div className="nd-examples">
        {niche.examples.map((ex, i) => (
          <div className="nd-card" key={i}>
            <div>
              <p className="nd-card-goal">{ex.goal}</p>
              <span className="nd-card-produces">Produces: {ex.produces}</span>
            </div>
            <button className="nd-use-btn" onClick={() => setValue(ex.goal)}>
              Use this
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
