"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  engagements, getHiringTopics, hiringStatuses, isEngagement, isHiringStatus, isTrack,
  linkFields, maxAnswerLength, questionCount, tracks, type Engagement, type HiringStatus, type HiringTrack,
} from "../lib/hiring";
import CompanyCelebration from "./CompanyCelebration";
import { CompanyArrow } from "./CompanyIcon";

type Receipt = { receipt: string; status: HiringStatus };
type Session = { challenge: string } | Receipt;
type RequestResult = Partial<Receipt> & {
  error?: string;
  challenge?: string;
  refreshChallenge?: boolean;
  tailored?: boolean;
  questions?: string[];
  questionSet?: string;
};

const emptyAnswers = () => Array<string>(questionCount).fill("");

async function solveChallenge(challenge: string) {
  const encode = new TextEncoder();
  for (let offset = 0; offset < 250_000; offset += 32) {
    const hashes = await Promise.all(Array.from({ length: 32 }, (_, index) =>
      crypto.subtle.digest("SHA-256", encode.encode(`${challenge}:${offset + index}`))));
    const index = hashes.findIndex((digest) => {
      const bytes = new Uint8Array(digest);
      return bytes[0] === 0 && bytes[1] < 32;
    });
    if (index >= 0) return offset + index;
  }
  throw new Error("Verification did not complete. Refresh and try again.");
}

async function loadSession(signal?: AbortSignal): Promise<Session> {
  const response = await fetch("/api/hiring", { cache: "no-store", signal });
  const session: RequestResult = await response.json();
  if (!response.ok) throw new Error(session.error || "Could not open the application form.");
  if (session.receipt && isHiringStatus(session.status)) return { receipt: session.receipt, status: session.status };
  if (session.challenge) return { challenge: session.challenge };
  throw new Error("Could not open the application form.");
}

export default function HiringApplication() {
  const [session, setSession] = useState<Session>();
  const [track, setTrack] = useState<HiringTrack | "">("");
  const [engagement, setEngagement] = useState<Engagement | "">("");
  const [experience, setExperience] = useState("");
  const [answers, setAnswers] = useState(emptyAnswers);
  const [tailored, setTailored] = useState<{ questions: string[]; questionSet: string }>();
  const [busy, setBusy] = useState<"questions" | "submit" | "">("");
  const [formError, setFormError] = useState("");
  const [questionNote, setQuestionNote] = useState("");
  const [celebrate, setCelebrate] = useState(false);
  const [copied, setCopied] = useState(false);
  const [expandedLinks, setExpandedLinks] = useState(false);
  const confirmation = useRef<HTMLDialogElement>(null);
  const receiptHeading = useRef<HTMLHeadingElement>(null);
  const requestBusy = useRef(false);
  const proofCache = useRef<{ challenge: string; proof: number } | undefined>(undefined);

  useEffect(() => {
    const request = new AbortController();
    loadSession(request.signal).then(setSession).catch((error) => {
      if (!request.signal.aborted) setFormError(error instanceof Error ? error.message : "Could not open the application form.");
    });
    return () => request.abort();
  }, []);

  useEffect(() => {
    if (celebrate && confirmation.current && !confirmation.current.open) confirmation.current.showModal();
  }, [celebrate]);

  const questions = tailored?.questions ?? (track ? tracks[track].questions : []);
  const hasAnswers = answers.some((answer) => answer.trim().length > 0);
  const completed = answers.filter((answer) => answer.trim().length >= 5).length;

  async function refresh() {
    setFormError("");
    try { setSession(await loadSession()); }
    catch (error) { setFormError(error instanceof Error ? error.message : "Could not open the application form."); }
  }

  async function send(action: "questions" | "submit", payload: object, current: Session, retried = false): Promise<RequestResult> {
    if ("receipt" in current) return current;
    const { challenge } = current;
    let proof = proofCache.current?.challenge === challenge ? proofCache.current.proof : undefined;
    if (proof === undefined) {
      proof = await solveChallenge(challenge);
      proofCache.current = { challenge, proof };
    }
    const issuedAt = Number(challenge.split("-")[0]);
    const remaining = issuedAt + 2200 - Date.now();
    if (remaining > 0 && remaining < 2500) await new Promise((resolve) => setTimeout(resolve, remaining));
    const response = await fetch("/api/hiring", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, action, challenge, proof }),
      signal: AbortSignal.timeout(16000),
    });
    const result: RequestResult = await response.json();
    if (result.refreshChallenge && !retried) {
      const updated = await loadSession();
      setSession(updated);
      return send(action, payload, updated, true);
    }
    if (!response.ok) throw new Error(result.error || "The request could not be completed. Try again.");
    return result;
  }

  async function tailor() {
    if (!session || !track || !engagement || hasAnswers || requestBusy.current) return;
    requestBusy.current = true;
    setBusy("questions");
    setQuestionNote("");
    try {
      const result = await send("questions", { track, engagement, topics: getHiringTopics(experience) }, session);
      if (result.receipt && isHiringStatus(result.status)) {
        setSession({ receipt: result.receipt, status: result.status });
      } else if (result.tailored && result.questions && result.questionSet) {
        setTailored({ questions: result.questions, questionSet: result.questionSet });
        setQuestionNote("Your role questions are tailored to the work topics you shared.");
      } else {
        setQuestionNote("Use the role questions below to continue.");
      }
    } catch {
      setQuestionNote("You can continue with the role questions below.");
    } finally {
      requestBusy.current = false;
      setBusy("");
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || requestBusy.current) return;
    requestBusy.current = true;
    setBusy("submit");
    setFormError("");
    try {
      const form = new FormData(event.currentTarget);
      const result = await send("submit", {
        ...Object.fromEntries(form),
        consent: form.get("consent") === "on",
        answers,
        questionSet: tailored?.questionSet,
      }, session);
      if (!result.receipt || !isHiringStatus(result.status)) throw new Error("A receipt could not be retrieved. Try again.");
      setSession({ receipt: result.receipt, status: result.status });
      setCelebrate(true);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Your application couldn’t be sent. Please try again.");
    } finally {
      requestBusy.current = false;
      setBusy("");
    }
  }

  function updateTrack(value: string) {
    setTrack(isTrack(value) ? value : "");
    setTailored(undefined);
    setQuestionNote("");
    setAnswers(emptyAnswers());
  }

  if (session && "receipt" in session) {
    return (
      <section className="hiring-receipt" aria-labelledby="application-receipt">
        <p className="company-kicker">Application receipt</p>
        <h2 id="application-receipt" ref={receiptHeading} tabIndex={-1}>Application received</h2>
        <p className="hiring-status">{hiringStatuses[session.status]}</p>
        <p>Save this private code to check your application status from another browser.</p>
        <div className="hiring-receipt-code">
          <code>{session.receipt}</code>
          <button type="button" onClick={async () => {
            try { await navigator.clipboard.writeText(session.receipt); setCopied(true); }
            catch { setCopied(false); }
          }}>{copied ? "Copied" : "Copy code"}</button>
        </div>
        <Link className="btn-primary" href={`/careers/status#${session.receipt}`} prefetch={false}>Check application status <CompanyArrow /></Link>
        <dialog className="company-confirmation" ref={confirmation} aria-labelledby="hiring-confirmation-title"
          onClose={() => { setCelebrate(false); receiptHeading.current?.focus(); }}>
          <CompanyCelebration />
          <h2 id="hiring-confirmation-title">Application sent</h2>
          <p>Your application is ready for the NAZSATS team to review. Save your receipt to follow the status.</p>
          <form method="dialog"><button className="btn-primary">View receipt</button></form>
        </dialog>
      </section>
    );
  }

  return (
    <form className="hiring-form" onSubmit={submit} aria-busy={Boolean(busy)}>
      <fieldset>
        <legend>Contact details</legend>
        <div className="hiring-fields">
          <label>Full name<input name="name" autoComplete="name" required minLength={2} maxLength={100} /></label>
          <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={200} /></label>
          <label>Phone number<input name="phone" type="tel" autoComplete="tel" placeholder="+91 …" required maxLength={25} /></label>
          <label>WhatsApp <span>optional</span><input name="whatsapp" type="tel" placeholder="+91 …" maxLength={25} /></label>
        </div>
      </fieldset>

      <fieldset>
        <legend>Role & availability</legend>
        <div className="hiring-fields">
          <label>Work area
            <select name="track" value={track} onChange={(event) => updateTrack(event.target.value)} required disabled={Boolean(busy)}>
              <option value="">Choose a work area</option>
              {Object.entries(tracks).map(([id, item]) => <option key={id} value={id}>{item.label}</option>)}
            </select>
          </label>
          <label>How would you like to join?
            <select name="engagement" value={engagement} onChange={(event) => setEngagement(isEngagement(event.target.value) ? event.target.value : "")} required disabled={Boolean(busy)}>
              <option value="">Choose an engagement</option>
              {Object.entries(engagements).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          <label>When could you start?<input name="availability" placeholder="e.g. Immediately, 15 January" required maxLength={80} /></label>
          <div className="hiring-pay">
            <label>Expected monthly pay <span>optional</span><input name="salary" type="number" min={0} max={10000000} step={1} inputMode="numeric" placeholder="Open to discuss" /></label>
            <label>Currency<select name="currency" defaultValue="INR">
              {["INR", "USD", "EUR", "GBP", "AED"].map((currency) => <option key={currency}>{currency}</option>)}
            </select></label>
          </div>
        </div>
      </fieldset>

      <fieldset>
        <legend>Show your work</legend>
        <label>Previous work or résumé highlights
          <textarea name="experience" value={experience} onChange={(event) => setExperience(event.target.value)} required minLength={15} maxLength={1400} rows={3}
            placeholder="A brief example of what you built, designed or worked on. Coursework and personal projects count." />
        </label>
        <button type="button" className="hiring-disclosure" aria-expanded={expandedLinks} aria-controls="hiring-work-links" onClick={() => setExpandedLinks(!expandedLinks)}>
          {expandedLinks ? "Hide work links" : "Add work links or résumé"} <span aria-hidden="true">{expandedLinks ? "−" : "+"}</span>
        </button>
        <div id="hiring-work-links" className="hiring-fields" hidden={!expandedLinks} onInvalid={() => setExpandedLinks(true)}>
          {Object.entries(linkFields).map(([name, label]) => (
            <label key={name}>{label} <span>optional</span><input name={name} type="url" placeholder="https://" maxLength={600} /></label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>Role questions</legend>
        {track ? (
          <>
            <div className="hiring-question-tools">
              <p>Use examples from work, coursework or personal projects.</p>
              <button type="button" className="btn-secondary" disabled={!session || !engagement || experience.trim().length < 15 || hasAnswers || Boolean(busy) || Boolean(tailored)} onClick={() => void tailor()}>
                {busy === "questions" ? "Tailoring…" : "Tailor with AI"}
              </button>
            </div>
            {questionNote && <p className="hiring-feedback" role="status">{questionNote}</p>}
            <ol className="hiring-questions">
              {questions.map((question, index) => (
                <li key={index}><label>{question}
                  <textarea value={answers[index]} onChange={(event) => setAnswers(answers.map((answer, i) => i === index ? event.target.value : answer))}
                    minLength={5} maxLength={maxAnswerLength} rows={2} required disabled={busy === "questions"} />
                </label></li>
              ))}
            </ol>
            <p className="hiring-feedback">{completed} of {questionCount} answered</p>
          </>
        ) : <p>Choose a work area to see your four questions.</p>}
        <label className="hiring-notes">Anything else you’d like to share? <span>optional</span>
          <textarea name="notes" maxLength={1000} rows={2} />
        </label>
      </fieldset>

      <div className="hiring-trap" aria-hidden="true"><label>Company fax<input name="companyFax" autoComplete="off" tabIndex={-1} /></label></div>
      <div className="hiring-submit">
        <label className="hiring-consent"><input type="checkbox" name="consent" required />
          <span>NAZSATS may review my details and contact me about this application. AI receives broad work topics to tailor questions.</span>
        </label>
        {formError && <p className="hiring-error" role="alert">{formError}</p>}
        <div className="hiring-submit-actions">
          <button className="btn-primary" type="submit" disabled={!session || Boolean(busy)}>
            {busy === "submit" ? <>Submitting… <span className="company-form-spinner" aria-hidden="true" /></> : <>Submit application <CompanyArrow /></>}
          </button>
          {!session && formError && <button className="btn-secondary" type="button" onClick={() => void refresh()}>Reload verification</button>}
        </div>
      </div>
    </form>
  );
}
