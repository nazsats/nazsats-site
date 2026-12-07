import type { Metadata } from "next";
import { cookies } from "next/headers";
import ComplianceReviewGate from "../../components/ComplianceReviewGate";
import { getReviewBrief, reviewCookie, type ReviewBrief } from "../../lib/compliance-review";
import "./review.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Private company review", robots: { index: false, follow: false }, referrer: "no-referrer" };

function List({ items }: { items: string[] }) {
  return <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>;
}

function Brief({ brief }: { brief: ReviewBrief }) {
  return (
    <div className="review-wrap">
      <header className="review-hero">
        <p className="review-eyebrow">Private review · {brief.reviewedOn}</p>
        <h1>NAZSATS Private Limited</h1>
        <p>Company records and compliance handover</p>
        <nav aria-label="Review sections"><a href="#overview">Company overview</a><a href="#next-actions">Next actions</a><a href="#workstreams">Document inventory</a></nav>
      </header>
      <section id="overview" className="review-section">
        <h2>Company overview</h2>
        <dl className="review-overview">
          {brief.overview.map(({ label, text }) => <div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}
        </dl>
      </section>
      <section id="next-actions" className="review-section">
        <h2>What to do next</h2>
        <ol className="review-priorities">
          {brief.priorities.map(({ title, timing, actions }) => <li key={title}>
            <p className="review-eyebrow">{timing}</p><h3>{title}</h3><List items={actions} />
          </li>)}
        </ol>
      </section>
      <section id="workstreams" className="review-section">
        <h2>Document inventory and review notes</h2>
        <p>Open a workstream to see the documents on hand, what to collect, and what counts as completion.</p>
        <div className="review-details">
          {brief.sections.map(({ title, state, summary, held, needed, actions, evidence, references }) => (
            <details key={title}>
              <summary><span>{title}</span><span className="review-state">{state}</span></summary>
              <div className="review-detail-body">
                <p>{summary}</p>
                <div className="review-inventory">
                  <div><h3>On hand</h3><List items={held} /></div>
                  <div><h3>Still needed</h3><List items={needed} /></div>
                </div>
                <h3>Next actions</h3><List items={actions} />
                <p className="review-evidence"><strong>Evidence to save</strong> {evidence}</p>
                {references && <nav aria-label={`${title} official references`} className="review-references">
                  {references.map(({ label, url }) => (
                    <a key={url} href={url} target="_blank" rel="noreferrer noopener">{label} ↗</a>
                  ))}
                </nav>}
              </div>
            </details>
          ))}
        </div>
      </section>
      <footer>Evidence sources are maintained in the company’s local records. Use the current portal position and the reviewer’s professional judgment before signing or filing.</footer>
    </div>
  );
}

export default async function ComplianceReviewPage() {
  const session = (await cookies()).get(reviewCookie)?.value;
  let brief: ReviewBrief | null = null;
  let unavailable = false;
  if (session) {
    try { brief = await getReviewBrief(session); }
    catch { unavailable = true; }
  }
  return <main className="review-page">{brief ? <Brief brief={brief} /> : <ComplianceReviewGate unavailable={unavailable} />}</main>;
}
