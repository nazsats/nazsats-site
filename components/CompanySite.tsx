import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/next";
import { company, services, work } from "../lib/company";
import CompanyChat from "./CompanyChat";
import CompanyContactForm from "./CompanyContactForm";
import { CompanyArrow, CompanyIcon } from "./CompanyIcon";
import CompanySystemView from "./CompanySystemView";
import Tilt from "./Tilt";

const navigation = [
  { href: "/services", label: "Services" },
  { href: "/work", label: "Work" },
  { href: "/about", label: "Company" },
];

function Brand() {
  return (
    <Link className="company-brand" href="/" aria-label="NAZSATS home">
      <Image src="/brand/nazsats-mark.svg" width={38} height={38} alt="" />
      <span>{company.name}</span>
    </Link>
  );
}

export function CompanyFrame({ children, active, showChat = true }: { children: ReactNode; active?: string; showChat?: boolean }) {
  return (
    <div className="company-site">
      <a className="company-skip" href="#company-content">Skip to content</a>
      <header className="company-header">
        <div className="company-container company-header-inner">
          <Brand />
          <nav className="company-nav" aria-label="Main navigation">
            {navigation.map(({ href, label }) => (
              <Link key={href} href={href} aria-current={href === active ? "page" : undefined}>{label}</Link>
            ))}
          </nav>
          <Link className="btn-primary company-header-contact" href="/contact" aria-current={active === "/contact" ? "page" : undefined}>
            Contact <CompanyArrow />
          </Link>
        </div>
      </header>
      <main id="company-content" tabIndex={-1}>{children}</main>
      <footer className="company-footer">
        <div className="company-container company-footer-inner">
          <div>
            <Brand />
            <p>{company.legalName}<br />Registered in Maharashtra, India</p>
          </div>
          <nav aria-label="Footer navigation">
            <Link href="/careers">Careers</Link>
            <a href={`mailto:${company.email}`}>{company.email}</a>
          </nav>
        </div>
      </footer>
      {showChat && <CompanyChat />}
      <Analytics />
    </div>
  );
}

export function CompanyHero() {
  return (
    <section className="company-hero">
      <div className="company-container company-hero-inner">
        <div className="company-hero-copy">
          <p className="company-kicker">NAZSATS Private Limited</p>
          <h1>AI systems.<br /><span>Secure by design.</span></h1>
          <p className="company-lead">We build LLM apps, agents and secure web platforms. We also help teams plan for post-quantum cryptography.</p>
          <div className="company-actions">
            <Link className="btn-primary" href="/contact">Discuss a project <CompanyArrow /></Link>
            <a className="btn-secondary" href="#services-heading">Explore capabilities <CompanyArrow down /></a>
          </div>
        </div>
        <CompanySystemView />
      </div>
    </section>
  );
}

export function ServicesGrid({ standalone = false }: { standalone?: boolean }) {
  const Title = standalone ? "h2" : "h3";
  return (
    <ul className="company-services-grid">
      {services.map(({ id, title, text, methods }) => (
        <li key={id}>
          <Tilt max={4}>
            <div id={id} className="company-service glass-card">
              <span className="company-icon"><CompanyIcon name={id} /></span>
              <Title>{title}</Title>
              <p>{text}</p>
              <ul className="company-methods" aria-label="Methods and tools">
                {methods.map((method) => <li key={method}>{method}</li>)}
              </ul>
            </div>
          </Tilt>
        </li>
      ))}
    </ul>
  );
}

function WorkArt({ kind }: { kind: typeof work[number]["art"] }) {
  if (kind === "store") {
    return (
      <div className="company-work-art company-art-store" aria-hidden="true">
        <svg viewBox="0 0 290 150" fill="none">
          <rect x="52" y="17" width="186" height="116" rx="12" fill="#241a1e" stroke="#aa655e" />
          <path d="M53 39h184" stroke="#6e4448" />
          <circle cx="66" cy="28" r="2.5" fill="#f2826c" /><circle cx="76" cy="28" r="2.5" fill="#ad6c63" />
          <rect x="69" y="53" width="60" height="62" rx="6" fill="#503137" />
          <path d="m83 99 13-19 10 12 9-13" stroke="#f28b79" strokeWidth="2" strokeLinecap="round" />
          <path d="M145 61h65m-65 12h48m-48 15h56" stroke="#bb8886" strokeWidth="3" strokeLinecap="round" />
          <rect x="145" y="99" width="43" height="12" rx="4" fill="#f2826c" />
        </svg>
      </div>
    );
  }
  if (kind === "forecast") {
    return (
      <div className="company-work-art company-art-forecast" aria-hidden="true">
        <svg viewBox="0 0 290 150" fill="none">
          <path d="M43 35h204M43 62h204M43 89h204M43 116h204M43 35v81" stroke="#754b4d" />
          <path d="m43 102 38-15 34 8 37-39 33 14 56-32" stroke="#ff907d" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="m43 108 38-7 34 5 37-21 33 8 56-25" stroke="#ac7c78" strokeWidth="2" strokeDasharray="5 6" />
          <circle cx="152" cy="56" r="5" fill="#241a1e" stroke="#ff907d" strokeWidth="2" />
        </svg>
      </div>
    );
  }
  return (
    <div className="company-work-art company-art-report" aria-hidden="true">
      <svg viewBox="0 0 290 150" fill="none">
        <path d="M93 46V31a8 8 0 0 1 8-8h15m64 0h15a8 8 0 0 1 8 8v15m0 57v15a8 8 0 0 1-8 8h-15m-64 0h-15a8 8 0 0 1-8-8v-15" stroke="#b27367" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M119 15h39l23 23v80a9 9 0 0 1-9 9h-53a9 9 0 0 1-9-9V24a9 9 0 0 1 9-9Z" fill="#241a1e" stroke="#aa655e" />
        <path d="M158 15v18a5 5 0 0 0 5 5h18" fill="#503137" stroke="#aa655e" />
        <path d="M133 43c-4 6-9 10-9 15a9 9 0 0 0 18 0c0-5-5-9-9-15Z" fill="#f2826c" />
        <path d="M123 83h42m-42 10h37m-37 10h26" stroke="#b5817b" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="170" y="72" width="33" height="33" rx="10" fill="#ff957f" />
        <path d="m178 89 5 5 11-11" stroke="#211315" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export function WorkGrid({ standalone = false }: { standalone?: boolean }) {
  const Title = standalone ? "h2" : "h3";
  return (
    <ul className="company-work-grid">
      {work.map(({ title, type, text, art }) => (
        <li key={title}>
          <Tilt max={4}>
            <div className="company-work-card glass-card">
              <WorkArt kind={art} />
              <div className="company-work-copy">
                <p className="company-work-type">{type}</p>
                <Title>{title}</Title>
                <p>{text}</p>
              </div>
            </div>
          </Tilt>
        </li>
      ))}
    </ul>
  );
}

export function CompanyIntro({ standalone = false }: { standalone?: boolean }) {
  const Heading = standalone ? "h1" : "h2";
  return (
    <section className={`company-container ${standalone ? "company-subpage" : "company-section"}`}>
      <div className="company-intro">
        <div>
          <p className="company-kicker">Company</p>
          <Heading>{company.legalName}</Heading>
        </div>
        <p>We’re an AI and software engineering company registered in Maharashtra, India. We design how data is accessed, encrypted and shared before we start building.</p>
      </div>
    </section>
  );
}

export function ContactStrip() {
  return (
    <section className="company-container company-contact-section">
      <div className="company-contact-strip">
        <div>
          <h2>Have a project in mind?</h2>
          <p>Share what you’re building and what needs to be protected.</p>
        </div>
        <Link className="btn-primary" href="/contact">Get in touch <CompanyArrow /></Link>
      </div>
    </section>
  );
}

export function ContactPageContent() {
  return (
    <section className="company-container company-subpage company-contact-layout">
      <div>
        <p className="company-kicker">Contact</p>
        <h1>Let’s talk about your project.</h1>
        <p>Tell us who will use it, what it needs to do and any security requirements.</p>
        <a className="company-plain-link" href={`mailto:${company.email}`}>{company.email} <CompanyArrow /></a>
      </div>
      <CompanyContactForm />
    </section>
  );
}
