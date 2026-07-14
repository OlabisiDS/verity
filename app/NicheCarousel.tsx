"use client";

import { useState, type CSSProperties } from "react";
import { NICHES, Niche } from "./niches";
import { NICHE_ICONS } from "./nicheIcons";

export default function NicheCarousel({ onSelect }: { onSelect: (niche: Niche) => void }) {
  const [center, setCenter] = useState(0);
  const [showAll, setShowAll] = useState(false);

  const n = NICHES.length;
  const prev = () => setCenter((c) => (c - 1 + n) % n);
  const next = () => setCenter((c) => (c + 1) % n);

  const offsets = [-2, -1, 0, 1, 2];

  return (
    <div className="niche-carousel-wrap">
      <p className="niche-heading">What could Verity build for you?</p>
      <div className="niche-fan">
        <button className="niche-arrow" onClick={prev} aria-label="Previous">
          ←
        </button>
        <div className="niche-fan-track">
          {offsets.map((offset) => {
            const idx = (center + offset + n) % n;
            const niche = NICHES[idx];
            const rotate = offset * 9;
            const translateX = offset * 92;
            const scale = offset === 0 ? 1 : 0.88;
            const z = 10 - Math.abs(offset);
            const opacity = Math.abs(offset) > 2 ? 0 : 1;

            // Side cards get physically covered by the higher z-index cards
            // closer to center, which used to cut their text off mid-word. Fade
            // the edge that faces the center instead, so the text softly
            // disappears where it gets covered rather than reading as a
            // truncation bug.
            const edgeFade: CSSProperties =
              offset === 0
                ? {}
                : offset < 0
                ? {
                    WebkitMaskImage: "linear-gradient(to right, #000 55%, transparent 92%)",
                    maskImage: "linear-gradient(to right, #000 55%, transparent 92%)",
                  }
                : {
                    WebkitMaskImage: "linear-gradient(to left, #000 55%, transparent 92%)",
                    maskImage: "linear-gradient(to left, #000 55%, transparent 92%)",
                  };

            const Icon = NICHE_ICONS[niche.icon];

            return (
              <div
                key={niche.id}
                className={`niche-card ${offset === 0 ? "niche-card-active" : ""}`}
                style={{
                  transform: `translateX(${translateX}px) rotate(${rotate}deg) scale(${scale})`,
                  zIndex: z,
                  opacity,
                  ...edgeFade,
                }}
                onClick={() => (offset === 0 ? onSelect(niche) : setCenter(idx))}
              >
                <div className="niche-card-emblem" style={{ background: niche.emblem }}>
                  {Icon && <Icon size={20} color="#fff" strokeWidth={2} />}
                </div>
                <div className="niche-card-name">{niche.name}</div>
                <div className="niche-card-tagline">{niche.tagline}</div>
                <div className="niche-card-stat">{niche.examples.length} example goals</div>
              </div>
            );
          })}
        </div>
        <button className="niche-arrow" onClick={next} aria-label="Next">
          →
        </button>
      </div>

      <div className="niche-actions">
        <button className="see-all-btn" onClick={() => setShowAll((s) => !s)}>
          {showAll ? "Hide list" : "See all"}
        </button>
      </div>

      {showAll && (
        <div className="niche-list">
          {NICHES.map((niche) => {
            const Icon = NICHE_ICONS[niche.icon];
            return (
              <button key={niche.id} className="niche-list-item" onClick={() => onSelect(niche)}>
                <div className="niche-list-emblem" style={{ background: niche.emblem }}>
                  {Icon && <Icon size={16} color="#fff" strokeWidth={2} />}
                </div>
                <div>
                  <div className="niche-list-name">{niche.name}</div>
                  <div className="niche-list-tagline">{niche.tagline}</div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
