"use client";

import { useEffect, useRef, useState } from "react";

const DISPLAY_MS = 3500;
const FADE_MS = 500;

export default function BootSequence() {
  const [fading, setFading] = useState(false);
  const [visible, setVisible] = useState(true);
  const skippedRef = useRef(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), DISPLAY_MS);
    const hideTimer = setTimeout(() => setVisible(false), DISPLAY_MS + FADE_MS);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  // Invisible until touched: no skip button is ever rendered, but a click or tap
  // anywhere on the boot screen fades it out immediately, the same way the
  // automatic timeout does. Guarded so a rapid double click/tap can't re-trigger it.
  function skip() {
    if (skippedRef.current) return;
    skippedRef.current = true;
    setFading(true);
    setTimeout(() => setVisible(false), FADE_MS);
  }

  if (!visible) return null;

  return (
    <div
      className={`boot-overlay ${fading ? "boot-fading" : ""}`}
      onClick={skip}
      role="button"
      tabIndex={-1}
      aria-label="Skip intro"
    >
      <div className="boot-orb-wrap">
        <div className="boot-orb-glow" />
        <div className="boot-orb-ring" />
        <div className="boot-orb-core">
          <div className="boot-orb-eye" />
          <div className="boot-orb-eye" />
        </div>
      </div>
      <div className="boot-word">Verity</div>
      <div className="boot-tag">Reliable autonomous agent workflows.</div>
    </div>
  );
}
