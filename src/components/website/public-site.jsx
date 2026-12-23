"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

const vehicles = [
  ["Two Wheeler", "photo-1558981806-ec527fa84c39"],
  ["Private Car", "photo-1503376780353-7e6692767b70"],
  ["Commercial Vehicle", "photo-1601584115197-04ecc0da31d7"],
];
const services = [
  ["Third-Party Insurance", "Explore third-party motor insurance assistance."],
  [
    "Comprehensive Insurance",
    "Ask our team about comprehensive motor insurance options.",
  ],
  [
    "Motor Policy Renewal",
    "Get help reviewing and renewing your motor policy.",
  ],
  [
    "Insurance Assistance",
    "Speak with our team for guidance on your next steps.",
  ],
];
const docs = [
  ["RC Transfer", "Support with the vehicle registration transfer process."],
  [
    "HP Cancellation",
    "Assistance with hire-purchase cancellation documentation.",
  ],
  [
    "Driving Licence Renewal",
    "Guidance on driving licence renewal documentation.",
  ],
  [
    "Vehicle Fitness Assistance",
    "Help understanding vehicle fitness documentation steps.",
  ],
];
const questions = [
  [
    "What information should I have ready?",
    "Vehicle details and your preferred contact information can help our team guide you.",
  ],
  [
    "Can I ask about renewing my policy?",
    "Yes. Contact the team for motor policy renewal assistance.",
  ],
  [
    "Does United Insurance approve vehicle documents?",
    "No approval is implied here. Statutory decisions are made by the relevant authorities.",
  ],
  [
    "Are the services shown confirmed products?",
    "This demonstration site does not confirm product availability, coverage or authorisations.",
  ],
];
function Header() {
  const [open, setOpen] = useState(false),
    [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY >= window.innerHeight);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <header className={`site-header${scrolled ? " is-scrolled" : ""}`}>
      <Link href="/" className="site-logo">
        <Image
          src="/united-insurance-logo-photoroom.png"
          alt="United Insurance Agency"
          width={196}
          height={110}
        />
      </Link>
      <button
        className="mobile-menu"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={open ? "Close navigation" : "Open navigation"}
      >
        <span aria-hidden="true">{open ? "×" : "☰"}</span>
      </button>
      <nav className={open ? "nav-open" : ""}>
        {[
          ["Home", "/"],
          ["About Us", "/about"],
          ["Services", "/services"],
          ["Branches", "/#branches"],
          ["Contact Us", "/contact"],
        ].map(([a, b]) => (
          <Link onClick={() => setOpen(false)} key={a} href={b}>
            {a}
          </Link>
        ))}
      </nav>
    </header>
  );
}
function Reveal({ children, className = "", id }) {
  const reduce = useReducedMotion();
  return (
    <motion.section
      id={id}
      className={className}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.section>
  );
}
function Footer() {
  return (
    <footer className="site-footer">
      <div>
        <Link href="/" className="site-logo">
          <Image
            src="/united-insurance-logo.png"
            alt=""
            width={50}
            height={50}
          />
          <span>
            UNITED <b>INSURANCE</b>
          </span>
        </Link>
        <p>
          Vehicle insurance services and dedicated assistance to help keep you
          moving with confidence.
        </p>
      </div>
      <div>
        <h3>Explore</h3>
        <Link href="/about">About us</Link>
        <Link href="/services">Motor services</Link>
        <Link href="/#branches">Branches</Link>
      </div>
      <div>
        <h3>Assistance</h3>
        {docs.map(([a]) => (
          <Link key={a} href="/services">
            {a}
          </Link>
        ))}
      </div>
      <div>
        <h3>Contact</h3>
        <p>Phone: +00 0000 000 000</p>
        <p>Email: hello@example.com</p>
        <p>Social: Facebook · Instagram · LinkedIn</p>
        <Link
          className="footer-login"
          href="/admin"
          aria-label="Admin CRM login"
          title="Admin CRM login"
        >
          <span className="material-symbols-outlined" aria-hidden="true">
            account_circle
          </span>
          <span>Admin login</span>
        </Link>
      </div>
      <small>
        © {new Date().getFullYear()} United Insurance · Demonstration website
      </small>
    </footer>
  );
}
function Enquiry() {
  const [step, setStep] = useState(0),
    [vehicle, setVehicle] = useState(""),
    [service, setService] = useState(""),
    [name, setName] = useState(""),
    [contact, setContact] = useState("");
  const send = () => {
    const message = [
      "United Insurance enquiry",
      `Name: ${name}`,
      `Contact: ${contact}`,
      `Vehicle: ${vehicle}`,
      `Service: ${service}`,
    ].join("\n");
    window.open(
      `https://wa.me/8606032610?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };
  return (
    <div className="enquiry">
      <div className="enquiry-copy">
        <span className="eyebrow">A SIMPLE START</span>
        <h2>
          Tell us what
          <br />
          <em>you’re looking for.</em>
        </h2>
        <p>
          Share a few details and continue the conversation with our team on
          WhatsApp.
        </p>
      </div>
      <div className="enquiry-card">
        <small>ENQUIRY · STEP {Math.min(step + 1, 4)} OF 4</small>
        {step === 0 ? (
          <>
            <h3>Choose your vehicle</h3>
            {vehicles.map(([v]) => (
              <button
                type="button"
                className={vehicle === v ? "choice selected" : "choice"}
                onClick={() => setVehicle(v)}
                key={v}
              >
                {v}　→
              </button>
            ))}
          </>
        ) : step === 1 ? (
          <>
            <h3>What do you need help with?</h3>
            {[...services.map((x) => x[0]), ...docs.map((x) => x[0])].map(
              (v) => (
                <button
                  type="button"
                  className={service === v ? "choice selected" : "choice"}
                  key={v}
                  onClick={() => setService(v)}
                >
                  {v}
                </button>
              ),
            )}
          </>
        ) : step === 2 ? (
          <>
            <h3>How can we reach you?</h3>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              aria-label="Your name"
            />
            <input
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="Phone or email"
              aria-label="Phone or email"
            />
          </>
        ) : (
          <>
            <h3>Your enquiry is ready</h3>
            <p>Continue to WhatsApp to send your details to our team.</p>
            <button type="button" className="button-primary" onClick={send}>
              Send via WhatsApp →
            </button>
          </>
        )}
        <div className="enquiry-actions">
          {step > 0 && (
            <button type="button" onClick={() => setStep(step - 1)}>
              Back
            </button>
          )}
          {step < 3 && (
            <button
              type="button"
              className="button-primary"
              onClick={() => setStep(step + 1)}
            >
              Continue →
            </button>
          )}
          {step === 3 && (
            <button
              type="button"
              onClick={() => {
                setStep(0);
                setVehicle("");
                setService("");
                setName("");
                setContact("");
              }}
            >
              Start again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
export default function PublicSite({ page = "home" }) {
  const [faq, setFaq] = useState(-1);
  return (
    <>
      <Header />
      {page === "home" ? (
        <>
          <section className="auto-hero">
            <div className="auto-photo" />
            <div className="auto-shade" />
            <div className="auto-copy">
              <span className="eyebrow">
                UNITED INSURANCE · VEHICLE SERVICES
              </span>
              <h1>
                Every Journey
                <br />
                <em>Deserves Protection</em>
              </h1>
              <p>
                Reliable vehicle insurance services and dedicated assistance to
                help protect your vehicle and keep you moving with confidence.
              </p>
              <div className="hero-actions">
                <a className="button-primary" href="#motor">
                  Explore Our Services →
                </a>
                <a className="button-quiet" href="#enquiry">
                  Get Insurance Assistance
                </a>
              </div>
            </div>
          </section>
          <section className="section-wrap" id="vehicles">
            <span className="eyebrow">COVER FOR THE WAY YOU MOVE</span>
            <h2>
              Choose your <em>vehicle</em>
            </h2>
            <div className="vehicle-grid">
              {vehicles.map(([v, img]) => (
                <a href="#enquiry" className="vehicle-card" key={v}>
                  <div
                    style={{
                      backgroundImage: `url(https://images.unsplash.com/${img}?auto=format&fit=crop&w=900&q=80)`,
                    }}
                  />
                  <h3>{v} Insurance</h3>
                  <p>Explore motor insurance assistance for your vehicle.</p>
                  <b>Explore options　↗</b>
                </a>
              ))}
            </div>
          </section>
          <section className="section-wrap pale" id="motor">
            <span className="eyebrow">MOTOR INSURANCE SERVICES</span>
            <h2>
              Support for every <em>road ahead.</em>
            </h2>
            <div className="service-grid">
              {services.map(([a, b], i) => (
                <article className="service-card" key={a}>
                  <small>0{i + 1}</small>
                  <h3>{a}</h3>
                  <p>{b}</p>
                  <a href="#enquiry">Ask our team →</a>
                </article>
              ))}
            </div>
          </section>
          <section className="why">
            <div className="section-wrap">
              <span className="eyebrow">WHY UNITED INSURANCE</span>
              <h2>
                Good journeys begin
                <br />
                with good support.
              </h2>
              <div className="why-grid">
                {[
                  "Automotive-focused assistance",
                  "Customer-first guidance",
                  "Professional support",
                  "Convenient branch network",
                ].map((x, i) => (
                  <div key={x}>
                    <small>0{i + 1}</small>
                    <h3>{x}</h3>
                    <p>
                      Helpful people, clear next steps and service built around
                      your needs.
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
          <section className="section-wrap" id="documentation">
            <span className="eyebrow">DOCUMENTATION ASSISTANCE</span>
            <h2>
              More Than Just <em>Insurance</em>
            </h2>
            <p>
              Assistance with documentation processes. Statutory approvals are
              determined by the relevant authorities.
            </p>
            <div className="service-grid">
              {docs.map(([a, b]) => (
                <article className="service-card" key={a}>
                  <span className="material-symbols-outlined">description</span>
                  <h3>{a}</h3>
                  <p>{b}</p>
                  <a href="#enquiry">Learn more →</a>
                </article>
              ))}
            </div>
          </section>
          <section className="enquiry-wrap" id="enquiry">
            <Enquiry />
          </section>
          <section className="help-strip">
            <article>
              <span className="eyebrow">KEEP YOUR COVER CURRENT</span>
              <h2>Motor Insurance Renewal Assistance</h2>
              <p>Talk with our team about your renewal questions.</p>
              <Link href="/contact" className="button-primary">
                Ask about renewal →
              </Link>
            </article>
            <article>
              <span className="eyebrow">HERE TO HELP</span>
              <h2>Claim Assistance</h2>
              <p>
                Get guidance on where to start with a claim enquiry. No approval
                or settlement outcome is promised.
              </p>
              <Link href="/contact" className="button-primary">
                Contact our team →
              </Link>
            </article>
          </section>
          <section className="section-wrap branch" id="branches">
            <span className="eyebrow">FIND US NEAR YOU</span>
            <h2>
              Branch <em>Locator</em>
            </h2>
            <p>Demo locator — no real branch locations are listed.</p>
            <div className="branch-search">
              <label className="sr-only" htmlFor="branch-search">
                Search branch location
              </label>
              <input
                id="branch-search"
                placeholder="Search location (demo only)"
              />
              <select aria-label="Filter district">
                <option>District list unavailable in demo</option>
                <option disabled>District options unavailable in demo</option>
              </select>
            </div>
            <article>
              <span className="material-symbols-outlined">location_on</span>
              <h3>Branch details available on request</h3>
              <p>Phone: placeholder · District: demo only</p>
              <a className="branch-directions" href="/contact">
                Contact for directions ↗
              </a>
            </article>
          </section>
          <section className="section-wrap faq">
            <span className="eyebrow">GOOD TO KNOW</span>
            <h2>
              Frequently asked <em>questions</em>
            </h2>
            {questions.map(([q, a], i) => (
              <div className="faq-row" key={q}>
                <button
                  onClick={() => setFaq(faq === i ? -1 : i)}
                  aria-expanded={faq === i}
                >
                  {q}
                  <span>{faq === i ? "−" : "+"}</span>
                </button>
                {faq === i && <p>{a}</p>}
              </div>
            ))}
          </section>
          <section className="cta">
            <span className="eyebrow">READY WHEN YOU ARE</span>
            <h2>
              Your Vehicle. Your Journey.
              <br />
              <em>We’re here to help.</em>
            </h2>
            <p>Connect with our team to explore your next steps.</p>
            <Link href="/contact" className="button-primary">
              Contact Us →
            </Link>
          </section>
        </>
      ) : (
        <section className="inner-page">
          <span className="eyebrow">UNITED INSURANCE · VEHICLE SERVICES</span>
          <h1>
            {page === "about"
              ? "Vehicle support, with you at every turn."
              : page === "services"
                ? "Motor services for your journey."
                : "Let’s talk about your vehicle."}
          </h1>
          <p>
            Reliable vehicle insurance services and dedicated assistance to help
            protect your vehicle and keep you moving with confidence.
          </p>
          {page === "services" && (
            <>
              <div className="service-grid">
                {services.map(([a, b], i) => (
                  <article className="service-card" key={a}>
                    <small>0{i + 1}</small>
                    <h3>{a}</h3>
                    <p>{b}</p>
                    <Link href="/#enquiry">Ask our team →</Link>
                  </article>
                ))}
              </div>
              <h2 className="service-doc-heading">
                Vehicle documentation assistance
              </h2>
              <div className="service-grid">
                {docs.map(([a, b]) => (
                  <article className="service-card" key={a}>
                    <span className="material-symbols-outlined">
                      description
                    </span>
                    <h3>{a}</h3>
                    <p>{b}</p>
                    <Link href="/#enquiry">Learn more →</Link>
                  </article>
                ))}
              </div>
            </>
          )}
          <Link className="button-primary" href="/#enquiry">
            Get Insurance Assistance →
          </Link>
        </section>
      )}
      <Footer />
      <a
        className="float-contact"
        href="/contact"
        aria-label="Contact United Insurance"
        title="Contact United Insurance"
      >
        <span className="material-symbols-outlined" aria-hidden="true">
          call
        </span>
      </a>
    </>
  );
}

