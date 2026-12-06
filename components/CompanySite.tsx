import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { company, services, work } from "../lib/company";
import CompanyContactForm from "./CompanyContactForm";
import Globe from "./Globe";
import Tilt from "./Tilt";
import TypewriterText from "./TypewriterText";

const navigation = [
  { href: "/services", label: "Services" },
  { href: "/work", label: "Work" },
  { href: "/about", label: "Company" },
];

const iconPaths = {
  spark: "M12 2v5m0 10v5M2 12h5m10 0h5M5 5l3.5 3.5m7 7L19 19M19 5l-3.5 3.5m-7 7L5 19",
  layers: "m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5",
  link: "M9 15l6-6m-5-2 2-2a4 4 0 0 1 6 6l-2 2m-2 4-2 2a4 4 0 0 1-6-6l2-2",
  web: "M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm-2 5h18",
  signal: "M4 19h16M6 15v-3m4 3V9m4 6v-4m4 4V5",
  data: "M4 7h16m-16 5h16M4 17h16M8 4v6m8-1v6m-5-1v6",
};

function Icon({ name }: { name: keyof typeof iconPaths }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={iconPaths[name]} />
    </svg>
  );
}

function Brand() {
  return (
    <Link className="company-brand" href="/" aria-label="NAZSATS home">
      <Image src="/brand/nazsats-mark.svg" width={38} height={38} alt="" />
      <span>{company.name}</span>
    </Link>
  );
}

export function CompanyFrame({ children, active }: { children: ReactNode; active?: string }) {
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
            <span>Contact</span> <span aria-hidden="true">↗</span>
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
            <Link href="/interns">Staff portal</Link>
            <a href={company.github}>GitHub <span aria-hidden="true">↗</span></a>
            <a href={`mailto:${company.email}`}>{company.email}</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}

export function CompanyHero() {
  return (
    <section className="company-hero">
      <div className="company-hero-grid bg-grid" aria-hidden="true" />
      <div className="company-globe" aria-hidden="true">
        <div className="company-globe-halo" />
        <Globe />
      </div>
      <div className="company-container company-hero-copy">
        <p className="section-badge animate-fade-in">NAZSATS Private Limited</p>
        <h1 className="animate-fade-in-up delay-100">
          We build<span className="sr-only"> websites, SaaS products, AI tools and blockchain applications.</span>
          <span className="company-hero-type" aria-hidden="true"><TypewriterText /></span>
        </h1>
        <p className="company-lead animate-fade-in-up delay-200">Software development and digital marketing for businesses.</p>
        <div className="company-actions animate-fade-in-up delay-300">
          <a className="btn-primary" href="#services-heading">Explore services <span aria-hidden="true">↓</span></a>
          <Link className="btn-secondary" href="/contact">Discuss a project <span aria-hidden="true">↗</span></Link>
        </div>
      </div>
      <aside className="company-hero-terminal animate-float" aria-label="Company services">
        <div className="terminal-card">
          <div className="company-terminal-bar"><span aria-hidden="true" /> nazsats.com</div>
          <ul>
            {services.slice(0, 3).map(({ id, icon, title }) => (
              <li key={id}><a href={`#${id}`}><Icon name={icon} /> {title}</a></li>
            ))}
          </ul>
        </div>
      </aside>
    </section>
  );
}

export function ServicesGrid({ standalone = false }: { standalone?: boolean }) {
  const Title = standalone ? "h2" : "h3";
  return (
    <ul className="company-services-grid">
      {services.map(({ id, icon, title, text }) => (
        <li key={title}>
          <Tilt max={4}>
            <div id={id} className="company-service glass-card">
              <span className="company-icon"><Icon name={icon} /></span>
              <Title>{title}</Title>
              <p>{text}</p>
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
          <rect x="52" y="17" width="186" height="116" rx="12" fill="#fdfcfb" stroke="#daa78f" />
          <path d="M53 39h184" stroke="#ead2c4" />
          <circle cx="66" cy="28" r="2.5" fill="#c2410c" /><circle cx="76" cy="28" r="2.5" fill="#cda68f" />
          <rect x="69" y="53" width="60" height="62" rx="6" fill="#f3d5c5" />
          <path d="m83 99 13-19 10 12 9-13" stroke="#9a3412" strokeWidth="2" strokeLinecap="round" />
          <path d="M145 61h65m-65 12h48m-48 15h56" stroke="#baa69c" strokeWidth="3" strokeLinecap="round" />
          <rect x="145" y="99" width="43" height="12" rx="4" fill="#c2410c" />
        </svg>
      </div>
    );
  }
  if (kind === "forecast") {
    return (
      <div className="company-work-art company-art-forecast" aria-hidden="true">
        <svg viewBox="0 0 290 150" fill="none">
          <path d="M43 35h204M43 62h204M43 89h204M43 116h204M43 35v81" stroke="#d8cdc3" />
          <path d="m43 102 38-15 34 8 37-39 33 14 56-32" stroke="#c2410c" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="m43 108 38-7 34 5 37-21 33 8 56-25" stroke="#a99d92" strokeWidth="2" strokeDasharray="5 6" />
          <circle cx="152" cy="56" r="5" fill="#fdfcfb" stroke="#c2410c" strokeWidth="2" />
        </svg>
      </div>
    );
  }
  return (
    <div className="company-work-art company-art-protocol" aria-hidden="true">
      <svg viewBox="0 0 290 150" fill="none">
        <path d="m145 75-65-32m65 32 64-32m-64 32 64 32m-64-32-65 32" stroke="#b88c76" strokeWidth="1.5" strokeDasharray="5 5" />
        <rect x="120" y="50" width="50" height="50" rx="12" fill="#9a3412" />
        <path d="m145 61 13 7v14l-13 7-13-7V68l13-7Zm-13 7 13 7 13-7m-13 7v14" stroke="#fdfcfb" strokeWidth="1.5" strokeLinejoin="round" />
        <g fill="#fdfcfb" stroke="#b88c76" strokeWidth="1.5">
          <circle cx="80" cy="43" r="11" /><circle cx="209" cy="43" r="11" />
          <circle cx="80" cy="107" r="11" /><circle cx="209" cy="107" r="11" />
        </g>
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
        <p>We’re a software and digital services company registered in Maharashtra, India. We help businesses plan, build and launch digital products.</p>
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
          <p>Tell us what you’re building and when you need it.</p>
        </div>
        <Link className="btn-primary" href="/contact">Get in touch <span aria-hidden="true">↗</span></Link>
      </div>
    </section>
  );
}

export function ContactPageContent() {
  return (
    <section className="company-container company-subpage company-contact-layout">
      <div>
        <p className="company-kicker">Contact</p>
        <h1>Discuss a project</h1>
        <p>Tell us what you need, who it’s for and any dates you’re working toward.</p>
        <a className="company-plain-link" href={`mailto:${company.email}`}>{company.email} <span aria-hidden="true">↗</span></a>
      </div>
      <CompanyContactForm />
    </section>
  );
}
