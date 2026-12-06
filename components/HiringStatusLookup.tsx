"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { hiringStatuses, isHiringStatus, receiptPattern, type HiringStatus } from "../lib/hiring";
import { CompanyArrow } from "./CompanyIcon";

export default function HiringStatusLookup() {
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<{ status: HiringStatus; updatedAt: string }>();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const receipt = window.location.hash.slice(1);
    if (receiptPattern.test(receipt) && input.current) {
      input.current.value = receipt;
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, []);

  async function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const receipt = input.current?.value.trim() ?? "";
    setError("");
    setState(undefined);
    setPending(true);
    try {
      const response = await fetch("/api/hiring", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "status", receipt }),
        signal: AbortSignal.timeout(12000),
      });
      const result = await response.json();
      if (!response.ok || !isHiringStatus(result.status) || typeof result.updatedAt !== "string") {
        throw new Error(result.error || "Could not check the status right now.");
      }
      setState({ status: result.status, updatedAt: result.updatedAt });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not check the status right now.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="hiring-form hiring-status-form" onSubmit={lookup} aria-busy={pending}>
      <label htmlFor="hiring-receipt">Private receipt code</label>
      <input id="hiring-receipt" ref={input} name="receipt" required maxLength={60} autoComplete="off" autoCapitalize="off" spellCheck={false} />
      <button className="btn-primary" type="submit" disabled={pending}>
        {pending ? "Checking…" : "Check status"} <CompanyArrow />
      </button>
      {error && <p className="hiring-error" role="alert">{error}</p>}
      {state && (
        <div className="hiring-status-result" role="status">
          <span className="hiring-status">{hiringStatuses[state.status]}</span>
          <p>Last updated {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(new Date(state.updatedAt))}</p>
        </div>
      )}
    </form>
  );
}
