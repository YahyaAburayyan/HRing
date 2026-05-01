import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import "./LandingPage.css";

/* ============================================================
   Inline SVG helpers
   ============================================================ */
const IconSparkle = () => (
  <svg viewBox="0 0 20 20" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
    <path d="M10 2l1.5 4.5L16 8l-4.5 1.5L10 14l-1.5-4.5L4 8l4.5-1.5L10 2z" />
  </svg>
);
const IconArrow = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" xmlns="http://www.w3.org/2000/svg">
    <path d="M4 10h12M11 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const IconCheck = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" xmlns="http://www.w3.org/2000/svg">
    <path d="M4 10l5 5 7-9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const IconStar = () => (
  <svg viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
    <path d="M10 1.5l2.4 5.3 5.6.5-4.2 3.9 1.3 5.5L10 14l-5.1 2.7 1.3-5.5L2 7.3l5.6-.5L10 1.5z" />
  </svg>
);
const IconPlay = () => (
  <svg viewBox="0 0 20 20" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
    <path d="M6 4l11 6-11 6V4z" />
  </svg>
);
const IconBrain = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 2C9 2 7 4 7 6.5c-2 .5-3 2-3 4 0 1.5.7 2.8 1.8 3.5C5.3 15.5 6.5 17 8 17.5V20h8v-2.5c1.5-.5 2.7-2 2.2-3.5C19.3 13.3 20 12 20 10.5c0-2-1-3.5-3-4C17 4 15 2 12 2z" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M9 12c0 1.1.9 2 2 2s2-.9 2-2" strokeLinecap="round" />
  </svg>
);
const IconZap = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" xmlns="http://www.w3.org/2000/svg">
    <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const IconShield = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 2l7 4v5c0 5-3.5 9-7 10-3.5-1-7-5-7-10V6l7-4z" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const IconUsers = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" xmlns="http://www.w3.org/2000/svg">
    <circle cx="9" cy="7" r="3" />
    <path d="M3 20c0-4 2.7-6 6-6s6 2 6 6" strokeLinecap="round" />
    <circle cx="17" cy="8" r="2.5" />
    <path d="M21 20c0-3-1.8-5-4-5" strokeLinecap="round" />
  </svg>
);
const IconChart = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" xmlns="http://www.w3.org/2000/svg">
    <path d="M3 20l4-8 4 4 4-10 4 6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M3 20h18" strokeLinecap="round" />
  </svg>
);
const IconLock = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" xmlns="http://www.w3.org/2000/svg">
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 018 0v4" strokeLinecap="round" />
    <circle cx="12" cy="16" r="1.5" fill="currentColor" stroke="none" />
  </svg>
);
const IconGlobe = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c-2.5 3-4 5.5-4 9s1.5 6 4 9M12 3c2.5 3 4 5.5 4 9s-1.5 6-4 9" strokeLinecap="round" />
  </svg>
);

/* ============================================================
   HOW IT WORKS panel content
   ============================================================ */
const HowPanel0 = () => (
  <div className="lp-panel-body">
    <div className="lp-panel-form-row">
      <div className="lp-panel-label">Job title</div>
      <input className="lp-panel-input" readOnly value="Senior Frontend Engineer" />
    </div>
    <div className="lp-panel-form-row">
      <div className="lp-panel-label">Required skills</div>
      <div className="lp-panel-skills-wrap">
        {["React", "TypeScript", "Node.js", "System Design", "Testing"].map((s) => (
          <span key={s} className="lp-panel-skill-chip">{s}</span>
        ))}
      </div>
    </div>
    <div className="lp-panel-form-row">
      <div className="lp-panel-label">Interview depth</div>
      <input className="lp-panel-input" readOnly value="8 questions · 45 min" />
    </div>
    <button className="lp-panel-btn" type="button">
      <IconSparkle /> Generate AI Questions
    </button>
  </div>
);

const HowPanel1 = () => (
  <div className="lp-panel-body">
    <ul className="lp-invite-list">
      {[
        { name: "Alex Chen", email: "alex@email.com", status: "done", color: "#645efb" },
        { name: "Maria Lopez", email: "maria@email.com", status: "opened", color: "#f97316" },
        { name: "James Kim", email: "james@email.com", status: "sent", color: "#06b6d4" },
        { name: "Sara Müller", email: "sara@email.com", status: "sent", color: "#8b5cf6" },
      ].map((c) => (
        <li key={c.email} className="lp-invite-item">
          <div className="lp-invite-info">
            <div className="lp-invite-avatar" style={{ background: c.color }}>
              {c.name.split(" ").map((n) => n[0]).join("")}
            </div>
            <div>
              <div className="lp-invite-name">{c.name}</div>
              <div className="lp-invite-email">{c.email}</div>
            </div>
          </div>
          <span className={`lp-invite-status ${c.status}`}>{c.status}</span>
        </li>
      ))}
    </ul>
    <button className="lp-panel-btn" type="button">+ Invite more candidates</button>
  </div>
);

const HowPanel2 = () => (
  <div className="lp-panel-body">
    <ul className="lp-result-list">
      {[
        { name: "Alex Chen", score: 94, color: "#645efb" },
        { name: "Maria Lopez", score: 81, color: "#f97316" },
        { name: "James Kim", score: 73, color: "#06b6d4" },
        { name: "Sara Müller", score: 68, color: "#8b5cf6" },
      ].map((c) => (
        <li key={c.name} className="lp-result-item">
          <div className="lp-invite-avatar" style={{ background: c.color, width: 28, height: 28, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: "#fff", flexShrink: 0 }}>
            {c.name.split(" ").map((n) => n[0]).join("")}
          </div>
          <span className="lp-result-name" style={{ marginLeft: 10 }}>{c.name}</span>
          <div className="lp-result-bar-wrap">
            <div className="lp-result-bar-bg">
              <div className="lp-result-bar-fill" style={{ width: `${c.score}%` }} />
            </div>
            <span className="lp-result-score">{c.score}%</span>
          </div>
        </li>
      ))}
    </ul>
  </div>
);

const howPanels = [HowPanel0, HowPanel1, HowPanel2];

/* ============================================================
   Count-up hook
   ============================================================ */
function useCountUp(target, duration = 1800, triggered) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!triggered) return;
    let start = null;
    const step = (ts) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      setValue(Math.floor(progress * target));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [triggered, target, duration]);
  return value;
}

/* ============================================================
   LANDING PAGE COMPONENT
   ============================================================ */
export default function LandingPage() {
  const [activeStep, setActiveStep] = useState(0);
  const [manualStep, setManualStep] = useState(false);
  const [statsVisible, setStatsVisible] = useState(false);

  const statsRef = useRef(null);
  const autoRef = useRef(null);

  const count73 = useCountUp(73, 1600, statsVisible);
  const count42 = useCountUp(42, 1600, statsVisible); // we'll show as 4.2× below
  const count98 = useCountUp(98, 1600, statsVisible);

  /* Auto-cycle How It Works every 4s */
  useEffect(() => {
    if (manualStep) return;
    autoRef.current = setInterval(() => {
      setActiveStep((s) => (s + 1) % 3);
    }, 4000);
    return () => clearInterval(autoRef.current);
  }, [manualStep]);

  /* Scroll animations via IntersectionObserver */
  useEffect(() => {
    const targets = document.querySelectorAll(
      ".lp .anim-fade-up, .lp .anim-stagger, .lp .anim-scale-in"
    );
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
          }
        });
      },
      { threshold: 0.12 }
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  /* Stats count-up observer */
  useEffect(() => {
    if (!statsRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStatsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(statsRef.current);
    return () => observer.disconnect();
  }, []);

  const handleStepClick = (idx) => {
    setActiveStep(idx);
    setManualStep(true);
    clearInterval(autoRef.current);
  };

  const stepTabLabels = ["Job Setup", "Invite Candidates", "AI Results"];
  const HowPanelComponent = howPanels[activeStep];

  return (
    <div className="lp">
      {/* ======================================================
          NAV
          ====================================================== */}
      <nav className="lp-nav">
        <a href="#top" className="lp-nav-logo">
          <div className="lp-nav-logo-mark">
            <svg viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="9" cy="9" r="7" fill="white" fillOpacity="0.15" />
              <path d="M5 9l3 3 5-5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          HRing
        </a>

        <ul className="lp-nav-links">
          <li><a href="#features">Features</a></li>
          <li><a href="#how-it-works">How it works</a></li>
          <li><a href="#testimonials">Customers</a></li>
          <li><a href="#cta">Pricing</a></li>
        </ul>

        <div className="lp-nav-actions">
          <Link to="/login" className="lp-btn-ghost">Log in</Link>
          <Link to="/login" className="lp-btn-primary">
            Get started free <IconArrow />
          </Link>
        </div>
      </nav>

      {/* ======================================================
          HERO
          ====================================================== */}
      <section id="top" className="lp-hero">
        {/* Left column */}
        <div>
          <div className="lp-hero-eyebrow anim-fade-up">
            <IconSparkle /> AI-Powered Interviewing
          </div>

          <h1 className="anim-fade-up">
            Hire smarter.<br />
            <em>Interview at scale.</em>
          </h1>

          <p className="lp-hero-sub anim-fade-up">
            HRing runs AI-tailored interviews for every candidate — automatically scoring responses,
            surfacing top talent, and giving your team back hours every week.
          </p>

          <div className="lp-hero-ctas anim-fade-up">
            <Link to="/login" className="lp-btn-primary-lg">
              Start for free <IconArrow />
            </Link>
            <a href="#how-it-works" className="lp-btn-secondary-lg">
              <IconPlay /> See how it works
            </a>
          </div>

          <p className="lp-hero-trust anim-fade-up">
            <IconCheck />
            No credit card required · Free for up to 5 interviews/mo
          </p>
        </div>

        {/* Right column — mini dashboard mockup */}
        <div className="lp-hero-visual anim-scale-in">
          <div className="lp-mockup-browser">
            <div className="lp-mockup-bar">
              <div className="lp-mockup-dots">
                <span /><span /><span />
              </div>
              <div className="lp-mockup-url">app.hring.io/dashboard</div>
            </div>
            <div className="lp-mockup-body">
              <div className="lp-mockup-header">Dashboard</div>
              <div className="lp-stats-grid">
                <div className="lp-stat-card">
                  <div className="lp-stat-card-label">Active Jobs</div>
                  <div className="lp-stat-card-value">12</div>
                </div>
                <div className="lp-stat-card">
                  <div className="lp-stat-card-label">Candidates</div>
                  <div className="lp-stat-card-value accent">248</div>
                </div>
                <div className="lp-stat-card">
                  <div className="lp-stat-card-label">Avg Score</div>
                  <div className="lp-stat-card-value">84%</div>
                </div>
              </div>
              <table className="lp-job-table">
                <thead>
                  <tr>
                    <th>Role</th>
                    <th>Applicants</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Sr. Frontend Eng.</td>
                    <td>34</td>
                    <td><span className="lp-job-badge active">Active</span></td>
                  </tr>
                  <tr>
                    <td>Product Designer</td>
                    <td>21</td>
                    <td><span className="lp-job-badge review">Review</span></td>
                  </tr>
                  <tr>
                    <td>Data Scientist</td>
                    <td>18</td>
                    <td><span className="lp-job-badge draft">Draft</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Floating AI score card */}
          <div className="lp-score-card">
            <div className="lp-score-card-header">
              <IconSparkle /> AI Score
            </div>
            <div className="lp-score-name">Alex Chen</div>
            <div className="lp-score-role">Sr. Frontend Engineer</div>
            <div className="lp-score-bar-wrap">
              <div className="lp-score-bar-bg">
                <div className="lp-score-bar-fill" />
              </div>
              <span className="lp-score-pct">87%</span>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================
          LOGOS BAR
          ====================================================== */}
      <section className="lp-logos">
        <p className="lp-logos-eyebrow">Trusted by teams at</p>
        <div className="lp-logos-row anim-stagger">
          {[
            { name: "Vercel",  bg: "#000", letter: "▲" },
            { name: "Figma",   bg: "#f24e1e", letter: "F" },
            { name: "Linear",  bg: "#5e6ad2", letter: "L" },
            { name: "Notion",  bg: "#000", letter: "N" },
            { name: "Stripe",  bg: "#635bff", letter: "S" },
            { name: "Loom",    bg: "#625df5", letter: "L" },
          ].map((co) => (
            <div key={co.name} className="lp-logo-item">
              <div className="lp-logo-icon" style={{ background: co.bg }}>
                <span style={{ color: "#fff", fontSize: 12, fontWeight: 700 }}>{co.letter}</span>
              </div>
              {co.name}
            </div>
          ))}
        </div>
      </section>

      {/* ======================================================
          STATS
          ====================================================== */}
      <section className="lp-stats" ref={statsRef}>
        <div className="lp-stats-inner anim-stagger">
          <div className="lp-stat-cell">
            <div className="lp-stat-number">
              {count73}<span className="lp-stat-suffix">%</span>
            </div>
            <div className="lp-stat-label">Reduction in time-to-hire for teams using HRing</div>
          </div>
          <div className="lp-stat-cell">
            <div className="lp-stat-number">
              {(count42 / 10).toFixed(1)}<span className="lp-stat-suffix">×</span>
            </div>
            <div className="lp-stat-label">More candidates reviewed per recruiter per week</div>
          </div>
          <div className="lp-stat-cell">
            <div className="lp-stat-number">
              {count98}<span className="lp-stat-suffix">%</span>
            </div>
            <div className="lp-stat-label">Candidate satisfaction score after AI interviews</div>
          </div>
        </div>
      </section>

      {/* ======================================================
          FEATURES
          ====================================================== */}
      <section id="features" className="lp-features">
        <div className="lp-section-header anim-fade-up">
          <span className="lp-section-eyebrow">Features</span>
          <h2>Everything your hiring team needs</h2>
          <p>From question generation to final scoring — HRing automates the busywork so recruiters can focus on people.</p>
        </div>

        <div className="lp-features-grid anim-stagger">
          {[
            {
              icon: <IconBrain />,
              title: "AI Question Generation",
              desc: "Claude crafts role-specific questions from your job description — technical, behavioural, and culture-fit, calibrated to seniority.",
            },
            {
              icon: <IconZap />,
              title: "Instant Evaluation",
              desc: "Every response is analysed in real time. Candidates get feedback; recruiters get structured scores with reasoning.",
            },
            {
              icon: <IconChart />,
              title: "Score Dashboards",
              desc: "Compare candidates side-by-side on a shared scorecard. Filter by skill, seniority, or custom criteria.",
            },
            {
              icon: <IconUsers />,
              title: "Async Interviews",
              desc: "Candidates answer on their schedule. No scheduling overhead, no timezone headaches — 48-hour submission window.",
            },
            {
              icon: <IconShield />,
              title: "Bias Reduction",
              desc: "Structured rubrics and anonymised scoring help remove unconscious bias from early-stage screening.",
            },
            {
              icon: <IconGlobe />,
              title: "Global Ready",
              desc: "Multi-language support and GDPR-compliant data handling. Hire across borders with confidence.",
            },
          ].map((f) => (
            <div key={f.title} className="lp-feature-card">
              <div className="lp-feature-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
              <a href="#cta" className="lp-feature-link">
                Learn more <IconArrow />
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* ======================================================
          HOW IT WORKS
          ====================================================== */}
      <section id="how-it-works" className="lp-how">
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div className="lp-section-header anim-fade-up" style={{ textAlign: "left", maxWidth: "none", marginBottom: 40 }}>
            <span className="lp-section-eyebrow">How it works</span>
            <h2>Three steps to a better hire</h2>
            <p>Set up in minutes. Results in 48 hours.</p>
          </div>
        </div>

        <div className="lp-how-inner">
          {/* Steps */}
          <div className="lp-how-steps">
            {[
              {
                title: "1. Create your job opening",
                desc: "Paste your job description and choose the interview depth. HRing's AI instantly generates a tailored question set — no manual writing needed.",
              },
              {
                title: "2. Invite candidates",
                desc: "Send a unique interview link via email or your ATS. Candidates complete the async interview on their own time — no scheduling required.",
              },
              {
                title: "3. Review AI-scored results",
                desc: "Every response is automatically evaluated and scored. Review a ranked shortlist with per-question reasoning, ready for your next round.",
              },
            ].map((step, i) => (
              <div
                key={i}
                className={`lp-step${activeStep === i ? " active" : ""}`}
                onClick={() => handleStepClick(i)}
              >
                <div className="lp-step-num">{i + 1}</div>
                <div className="lp-step-content">
                  <div className="lp-step-title">{step.title}</div>
                  <div className="lp-step-desc">{step.desc}</div>
                </div>
              </div>
            ))}
            <div className="lp-how-progress">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className={`lp-how-progress-dot${activeStep === i ? " active" : ""}`}
                />
              ))}
            </div>
          </div>

          {/* Interactive visual panel */}
          <div className="lp-how-visual anim-scale-in">
            <div className="lp-how-panel">
              <div className="lp-panel-tab-bar">
                {stepTabLabels.map((label, i) => (
                  <div
                    key={label}
                    className={`lp-panel-tab${activeStep === i ? " active" : ""}`}
                    onClick={() => handleStepClick(i)}
                  >
                    {label}
                  </div>
                ))}
              </div>
              <HowPanelComponent />
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================
          TESTIMONIALS
          ====================================================== */}
      <section id="testimonials" className="lp-testimonials">
        <div className="lp-section-header anim-fade-up">
          <span className="lp-section-eyebrow">Customers</span>
          <h2>Loved by hiring teams</h2>
          <p>From seed-stage startups to enterprise talent orgs — HRing scales with you.</p>
        </div>

        <div className="lp-testi-grid anim-stagger">
          {[
            {
              quote: "We cut first-round screening from 3 weeks to 4 days. The AI scores are eerily accurate — candidates we'd have missed are now on our shortlist every time.",
              name: "Priya Nair",
              role: "Head of Talent, Vercel",
              initials: "PN",
              color: "#645efb",
            },
            {
              quote: "HRing's async format massively improved our candidate experience. We went from 62% to 91% interview completion rate overnight.",
              name: "Tom Eriksson",
              role: "Engineering Manager, Linear",
              initials: "TE",
              color: "#06b6d4",
            },
            {
              quote: "The bias-reduction scoring gave our D&I initiatives a real boost. We saw a 40% increase in diverse hires in Q1 after switching to HRing.",
              name: "Aisha Okonkwo",
              role: "VP People, Notion",
              initials: "AO",
              color: "#f97316",
            },
          ].map((t) => (
            <div key={t.name} className="lp-testi-card">
              <div className="lp-testi-stars">
                {Array.from({ length: 5 }).map((_, i) => <IconStar key={i} />)}
              </div>
              <p className="lp-testi-quote">"{t.quote}"</p>
              <div className="lp-testi-author">
                <div className="lp-testi-avatar" style={{ background: t.color }}>
                  {t.initials}
                </div>
                <div>
                  <div className="lp-testi-name">{t.name}</div>
                  <div className="lp-testi-role">{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ======================================================
          CTA
          ====================================================== */}
      <section id="cta" className="lp-cta">
        <div className="anim-fade-up">
          <h2>
            Ready to hire <em>smarter?</em>
          </h2>
          <p>
            Join thousands of teams using HRing to find exceptional candidates — faster, fairer, and at scale.
          </p>
          <div className="lp-cta-btns">
            <Link to="/login" className="lp-btn-primary-lg">
              Get started free <IconArrow />
            </Link>
            <a href="#how-it-works" className="lp-btn-secondary-lg">
              See a demo
            </a>
          </div>
        </div>
      </section>

      {/* ======================================================
          FOOTER
          ====================================================== */}
      <footer className="lp-footer">
        <div className="lp-footer-top">
          <div>
            <div className="lp-footer-brand-name">HRing</div>
            <p className="lp-footer-brand-desc">
              AI-powered interviewing that helps teams hire smarter, faster, and more fairly.
            </p>
          </div>

          <div>
            <div className="lp-footer-col-title">Product</div>
            <ul className="lp-footer-links">
              <li><a href="#features">Features</a></li>
              <li><a href="#how-it-works">How it works</a></li>
              <li><a href="#cta">Pricing</a></li>
              <li><a href="#top">Changelog</a></li>
            </ul>
          </div>

          <div>
            <div className="lp-footer-col-title">Company</div>
            <ul className="lp-footer-links">
              <li><a href="#top">About</a></li>
              <li><a href="#testimonials">Customers</a></li>
              <li><a href="#top">Blog</a></li>
              <li><a href="#top">Careers</a></li>
            </ul>
          </div>

          <div>
            <div className="lp-footer-col-title">Legal</div>
            <ul className="lp-footer-links">
              <li><a href="#top">Privacy</a></li>
              <li><a href="#top">Terms</a></li>
              <li><a href="#top">Security</a></li>
              <li><a href="#top">GDPR</a></li>
            </ul>
          </div>
        </div>

        <div className="lp-footer-bottom">
          <span>© 2025 HRing. All rights reserved.</span>
          <div className="lp-footer-bottom-links">
            <a href="#top">Privacy Policy</a>
            <a href="#top">Terms of Service</a>
            <a href="#top">Cookie Settings</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
