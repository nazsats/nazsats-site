"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { CompanyArrow } from "./CompanyIcon";

const confetti = [
  [-108, -30, 75], [-88, -68, 120], [-43, -89, 175], [-8, -102, 125],
  [44, -89, 210], [84, -72, 160], [110, -37, 125], [120, 10, 140],
  [91, 52, 165], [48, 72, 210], [-63, 69, 125], [-112, 35, 180],
];

export default function CompanyContactForm() {
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<{ text: string; error: boolean } | null>(null);
  const confirmation = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = confirmation.current;
    if (dialog && status && !status.error && !dialog.open) dialog.showModal();
  }, [status]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const form = event.currentTarget;
    setPending(true);
    setStatus(null);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const result = await response.json();

      if (!response.ok || result.success !== true) {
        setStatus({ text: result.error || "Your message couldn’t be sent. Please try again.", error: true });
        return;
      }

      form.reset();
      setStatus({ text: "Your project brief was sent.", error: false });
    } catch {
      setStatus({ text: "Your message couldn’t be sent. Please try again.", error: true });
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <form className="company-form" onSubmit={submit} aria-busy={pending}>
        <div className="company-form-row">
          <label>Your name <input name="name" autoComplete="name" required maxLength={120} /></label>
          <label>Work email <input type="email" name="email" autoComplete="email" required maxLength={200} /></label>
        </div>
        <label>What would you like to build?
          <textarea name="message" rows={4} required maxLength={5000} />
        </label>
        <button className="btn-primary" disabled={pending} type="submit">
          {pending ? <>Sending… <span className="company-form-spinner" aria-hidden="true" /></> : <>Send project brief <CompanyArrow /></>}
        </button>
        <p className={status?.error ? "company-form-error" : ""} role="status">{status?.text}</p>
      </form>
      <dialog className="company-confirmation" ref={confirmation} aria-labelledby="company-confirmation-title">
        <div className="company-confirmation-art" aria-hidden="true">
          {confetti.map(([x, y, tilt], index) => (
            <i key={index} style={{ "--x": `${x}px`, "--y": `${y}px`, "--tilt": `${tilt}deg` } as CSSProperties} />
          ))}
          <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="20" cy="20" r="17" />
            <path d="m13 20 5 5 9-10" />
          </svg>
        </div>
        <h2 id="company-confirmation-title">Project brief received</h2>
        <p>Thanks for telling us what you’re building.</p>
        <button type="button" className="btn-primary" onClick={() => confirmation.current?.close()}>Done</button>
      </dialog>
    </>
  );
}
