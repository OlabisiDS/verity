"use client";

import Link from "next/link";

export default function Footer() {
  return (
    <footer className="v-footer">
      <div className="v-footer-inner">
        <div className="v-footer-brand">
          <div className="v-logo">
            <div className="v-logo-mark" />
            <span className="v-wordmark">Verity</span>
          </div>
          <p className="v-footer-tagline">Reliable autonomous agent workflows.</p>
        </div>

        <div className="v-footer-col">
          <span className="v-footer-heading">Learn</span>
          <a onClick={() => document.getElementById("capabilities")?.scrollIntoView({ behavior: "smooth" })}>
            How it works
          </a>
          <a onClick={() => document.getElementById("faq")?.scrollIntoView({ behavior: "smooth" })}>FAQ</a>
          <Link href="/docs">Docs</Link>
        </div>

        <div className="v-footer-col">
          <span className="v-footer-heading">Built for</span>
          <span className="v-footer-static">OKX AI Genesis Hackathon</span>
        </div>
      </div>
      <div className="v-footer-bottom">
        <span>Verity, {new Date().getFullYear()}.</span>
        <span>Every agent call is a real LLM request.</span>
      </div>
    </footer>
  );
}
