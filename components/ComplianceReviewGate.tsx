"use client";

import { useEffect, useRef, useState } from "react";

const format = /^[A-Za-z0-9_-]{43}$/;

export default function ComplianceReviewGate({ unavailable }: { unavailable?: boolean }) {
  const invite = useRef("");
  const session = useRef("");
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = window.location.hash.slice(1);
    if (!format.test(token)) return;
    invite.current = token;
    const id = window.requestAnimationFrame(() => setReady(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  async function open() {
    if (!ready || pending) return;
    setPending(true);
    setError("");
    try {
      if (!session.current) {
        const bytes = crypto.getRandomValues(new Uint8Array(32));
        session.current = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
      }
      const response = await fetch("/api/compliance-review", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invite: invite.current, session: session.current }),
        signal: AbortSignal.timeout(12000),
      });
      const result = await response.json();
      if (!response.ok || !result.opened) throw new Error(result.error || "The review could not be opened.");
      window.location.replace(window.location.pathname);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The review could not be opened.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="review-gate">
      <p className="review-eyebrow">Private access</p>
      <h1>Company review</h1>
      <p>{unavailable ? "The review is temporarily unavailable. Refresh to try again."
        : ready ? "Open this link in the browser you’ll use for your review. The link can be claimed once."
          : "Open the private reviewer link provided by the company owner."}</p>
      {ready && !unavailable && <button type="button" onClick={() => void open()} disabled={pending} className="btn-primary">
        {pending ? "Opening…" : "Open private review"}
      </button>}
      {error && <p role="alert" className="review-error">{error}</p>}
    </section>
  );
}
