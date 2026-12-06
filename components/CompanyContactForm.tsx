"use client";

import { useState, type FormEvent } from "react";
import { CompanyArrow } from "./CompanyIcon";

export default function CompanyContactForm() {
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<{ text: string; error: boolean } | null>(null);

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

      if (!response.ok) {
        setStatus({ text: result.error, error: true });
        return;
      }

      form.reset();
      setStatus({ text: "Thanks. Your message has been received.", error: false });
    } catch {
      setStatus({ text: "Your message couldn’t be sent. Please try again.", error: true });
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="company-form" onSubmit={submit}>
      <div className="company-form-row">
        <label>Your name <input name="name" autoComplete="name" required maxLength={120} /></label>
        <label>Work email <input type="email" name="email" autoComplete="email" required maxLength={200} /></label>
      </div>
      <label>What would you like to build?
        <textarea name="message" rows={4} required maxLength={5000} />
      </label>
      <button className="btn-primary" disabled={pending} type="submit">
        {pending ? "Sending…" : "Send message"} <CompanyArrow />
      </button>
      <p className={status?.error ? "company-form-error" : ""} role="status">
        {status?.text}
      </p>
    </form>
  );
}
