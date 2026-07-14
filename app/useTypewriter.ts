"use client";

import { useEffect, useRef, useState } from "react";

export function useTypewriter(prompts: string[]) {
  const [placeholder, setPlaceholder] = useState("");
  const [runId, setRunId] = useState(0);
  const pausedRef = useRef(false);

  useEffect(() => {
    pausedRef.current = false;
    let index = 0;
    let char = 0;
    let phase: "typing" | "pause" | "deleting" = "typing";
    let timer: ReturnType<typeof setTimeout>;

    function tick() {
      if (pausedRef.current) return;
      const word = prompts[index % prompts.length];
      if (phase === "typing") {
        char++;
        setPlaceholder(word.slice(0, char));
        if (char >= word.length) {
          phase = "pause";
          timer = setTimeout(tick, 1300);
          return;
        }
        timer = setTimeout(tick, 55);
      } else if (phase === "pause") {
        phase = "deleting";
        timer = setTimeout(tick, 30);
      } else {
        char--;
        setPlaceholder(word.slice(0, char));
        if (char <= 0) {
          index++;
          phase = "typing";
          timer = setTimeout(tick, 400);
          return;
        }
        timer = setTimeout(tick, 28);
      }
    }
    tick();
    return () => clearTimeout(timer);
  }, [prompts, runId]);

  function pause() {
    pausedRef.current = true;
    setPlaceholder("");
  }
  function resume() {
    setRunId((r) => r + 1);
  }

  return { placeholder, pause, resume };
}

export const EXAMPLE_GOALS = [
  "Launch a landing page for our new product",
  "Build a Chrome extension that blocks distracting websites",
  "Set up a referral program that rewards invites",
  "Build a portfolio tracker for multiple crypto wallets",
  "Launch a token-gated Discord community for NFT holders",
];
