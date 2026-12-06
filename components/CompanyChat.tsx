"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { chatTopics, getFaqAnswer, maxContextLength, maxQuestionLength } from "../lib/company-chat";
import { CompanyArrow } from "./CompanyIcon";

type Message = { role: "visitor" | "assistant"; text: string };

const greeting: Message = { role: "assistant", text: "Hi. Ask me what NAZSATS can build or how to start a project." };

function ChatMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 4H7a4 4 0 0 0-4 4v6a4 4 0 0 0 4 4h.5L6 21l5-3h5a4 4 0 0 0 4-4v-1" />
      <path d="M17 2c.6 3.1 1.9 4.4 5 5-3.1.6-4.4 1.9-5 5-.6-3.1-1.9-4.4-5-5 3.1-.6 4.4-1.9 5-5Z" />
      <path d="M7 12h6" />
    </svg>
  );
}

export default function CompanyChat() {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([greeting]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const launcher = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const inFlight = useRef(false);

  useEffect(() => {
    if (open && window.matchMedia("(pointer: fine)").matches) input.current?.focus();
  }, [open]);

  useEffect(() => {
    const log = transcript.current;
    if (open && log) log.scrollTop = log.scrollHeight;
  }, [open, messages, pending, error]);

  function close() {
    setOpen(false);
    launcher.current?.focus();
  }

  async function ask(text: string) {
    const clean = text.trim();
    if (!clean || clean.length > maxQuestionLength || inFlight.current) return;

    const [previousQuestion, previousAnswer] = messages.slice(-2);
    const previous = previousQuestion?.role === "visitor" && previousAnswer?.role === "assistant"
      ? { question: previousQuestion.text.slice(0, maxContextLength), answer: previousAnswer.text.slice(0, maxContextLength) }
      : undefined;
    setQuestion("");
    setError("");
    setMessages((current) => [...current.slice(-11), { role: "visitor", text: clean }]);

    const faq = getFaqAnswer(clean);
    if (faq) {
      setMessages((current) => [...current, { role: "assistant", text: faq }]);
      return;
    }

    inFlight.current = true;
    setPending(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: clean, previous }),
        signal: AbortSignal.timeout(18000),
      });
      const result = await response.json();
      if (!response.ok || typeof result.answer !== "string") {
        setError(typeof result.error === "string" ? result.error : "Custom answers are unavailable. Try a suggested question.");
        return;
      }
      setMessages((current) => [...current, { role: "assistant", text: result.answer }]);
    } catch {
      setError("The assistant couldn’t connect. Try a suggested question or contact us.");
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ask(question);
  }

  return (
    <div className="company-chat" onKeyDown={(event) => { if (open && event.key === "Escape") close(); }}>
      {open && (
        <section id="nazsats-service-chat" className="company-chat-panel" aria-labelledby="company-chat-title">
          <header className="company-chat-header">
            <span className="company-chat-mark"><ChatMark /></span>
            <h2 id="company-chat-title">NAZSATS assistant</h2>
            <button type="button" className="company-chat-close" onClick={close} aria-label="Close assistant">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
                <path d="m5 5 10 10M15 5 5 15" />
              </svg>
            </button>
          </header>
          <div className="company-chat-messages" ref={transcript} role="log" aria-label="Conversation" aria-live="polite">
            {messages.map(({ role, text }, index) => (
              <p className={`company-chat-bubble company-chat-${role}`} key={index}>
                <span className="sr-only">{role === "visitor" ? "You: " : "Assistant: "}</span>{text}
              </p>
            ))}
            {pending && <p className="company-chat-thinking" role="status">Thinking<span aria-hidden="true">…</span></p>}
            {error && <p className="company-chat-notice" role="status">{error}</p>}
          </div>
          <div className="company-chat-controls">
            <div className="company-chat-topics" aria-label="Suggested questions">
              {chatTopics.map(({ label, question: prompt }) => (
                <button key={label} type="button" disabled={pending} onClick={() => void ask(prompt)}>{label}</button>
              ))}
            </div>
            <form className="company-chat-form" onSubmit={submit}>
              <label htmlFor="company-chat-input" className="sr-only">Ask about our services</label>
              <input id="company-chat-input" ref={input} value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask about our services" maxLength={maxQuestionLength} autoComplete="off" required />
              <button type="submit" aria-label="Send question" disabled={pending || !question.trim()}><CompanyArrow /></button>
            </form>
            <div className="company-chat-footer">
              <p>Custom questions go to OpenAI.</p>
              <Link href="/contact">Contact us <CompanyArrow /></Link>
            </div>
          </div>
        </section>
      )}
      <button
        ref={launcher}
        className="btn-primary company-chat-launcher"
        type="button"
        aria-label="Ask NAZSATS"
        aria-expanded={open}
        aria-controls={open ? "nazsats-service-chat" : undefined}
        onClick={() => open ? close() : setOpen(true)}
      >
        <ChatMark />
        <span className="company-chat-label">Ask NAZSATS</span>
        <span className="company-chat-label-small">Ask AI</span>
      </button>
    </div>
  );
}
