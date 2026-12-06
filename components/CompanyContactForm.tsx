"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import CompanyCelebration from "./CompanyCelebration";
import { CompanyArrow } from "./CompanyIcon";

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
        <CompanyCelebration />
        <h2 id="company-confirmation-title">Project brief received</h2>
        <p>Thanks for telling us what you’re building.</p>
        <button type="button" className="btn-primary" onClick={() => confirmation.current?.close()}>Done</button>
      </dialog>
    </>
  );
}
