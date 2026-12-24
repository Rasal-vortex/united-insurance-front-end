"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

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
const motorServiceIcons = ["verified_user", "shield", "autorenew", "support_agent"];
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
const documentationServices = [
  [
    "RC Transfer",
    "Support with vehicle ownership transfer documentation.",
    "drive_file_move",
  ],
  [
    "HP Cancellation",
    "Assistance with hire-purchase cancellation documentation.",
    "fact_check",
  ],
  [
    "Driving Licence Renewal",
    "Guidance on driving licence renewal documentation.",
    "badge",
  ],
  [
    "Vehicle Fitness Assistance",
    "Help understanding vehicle fitness documentation steps.",
    "directions_car",
  ],
];
function DocumentationCard({ title, description, icon, index, reduceMotion }) {
  const cardVariants = reduceMotion
    ? {
        hidden: { opacity: 1, y: 0, scale: 1 },
        show: { opacity: 1, y: 0, scale: 1 },
      }
    : {
        hidden: { opacity: 0, y: 32, scale: 0.97 },
        show: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.56, ease: [0.22, 1, 0.36, 1] },
        },
      };
  const iconVariants = reduceMotion
    ? { hidden: { opacity: 1, scale: 1 }, show: { opacity: 1, scale: 1 } }
    : {
        hidden: { opacity: 0, scale: 0.84 },
        show: {
          opacity: 1,
          scale: 1,
          transition: { duration: 0.38, delay: 0.12, ease: "easeOut" },
        },
      };

  return (
    <motion.article
      className={`documentation-card documentation-card-${index + 1}`}
      variants={cardVariants}
      whileHover={reduceMotion ? undefined : { y: -6 }}
      transition={{ duration: 0.28, ease: "easeOut" }}
    >
      <span className="documentation-number">
        {String(index + 1).padStart(2, "0")}
      </span>
      <motion.span
        className="material-symbols-outlined documentation-icon"
        aria-hidden="true"
        variants={iconVariants}
      >
        {icon}
      </motion.span>
      <h3>{title}</h3>
      <p>{description}</p>
      <Link href="#enquiry" className="documentation-link">
        Explore Service <span aria-hidden="true">→</span>
      </Link>
    </motion.article>
  );
}
function Header() {
  const [open, setOpen] = useState(false),
    [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const menuButtonRef = useRef(null);
  const menuPanelRef = useRef(null);
  const navigation = [
    ["Home", "/", "home"],
    ["About Us", "/about", "info"],
    ["Services", "/services", "shield"],
    ["Branches", "/branches", "location_on"],
    ["Contact Us", "/contact", "mail"],
  ];
  const closeMenu = () => {
    setOpen(false);
    requestAnimationFrame(() => menuButtonRef.current?.focus());
  };
  useEffect(() => {
    const update = () => setScrolled(window.scrollY >= window.innerHeight);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusFrame = requestAnimationFrame(() => {
      menuPanelRef.current?.querySelector("nav a")?.focus();
    });
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu();
        return;
      }
      if (event.key !== "Tab" || !menuPanelRef.current) return;
      const focusable = menuPanelRef.current.querySelectorAll(
        "a[href], button:not([disabled])",
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelAnimationFrame(focusFrame);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);
  useEffect(() => {
    if (open) closeMenu();
    // A route change always dismisses the menu; closeMenu is intentionally
    // omitted from dependencies because it only references stable state/ref APIs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
  return (
    <header
      className={`site-header${scrolled ? " is-scrolled" : ""}${open ? " menu-is-open" : ""}`}
    >
      <Link href="/" className="site-logo">
        <Image
          src="/united-insurance-logo-photoroom.png"
          alt="United Insurance Agency"
          width={196}
          height={110}
        />
      </Link>
      <nav className="desktop-navigation" aria-label="Main navigation">
        {navigation.map(([label, href]) => {
          const active =
            pathname === href ||
            (href !== "/" && pathname?.startsWith(`${href}/`));
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
            >
              {label}
            </Link>
          );
        })}
      </nav>
      <button
        ref={menuButtonRef}
        type="button"
        className="mobile-menu"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-controls="mobile-navigation"
        aria-label={open ? "Close navigation" : "Open navigation"}
      >
        {open ? (
          <span className="menu-close-icon" aria-hidden="true">×</span>
        ) : (
          <Image
            src="/menu-icon.png"
            alt=""
            width={40}
            height={40}
            className="menu-icon-image"
            unoptimized
          />
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            ref={menuPanelRef}
            className="mobile-navigation-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="United Insurance navigation"
            initial={{ opacity: 0 }}
            animate={{
              opacity: 1,
              transition: {
                duration: reduceMotion ? 0 : 0.32,
                ease: "easeOut",
              },
            }}
            exit={{
              opacity: 0,
              transition: { duration: reduceMotion ? 0 : 0.2, ease: "easeIn" },
            }}
            onClick={(event) => {
              if (
                event.target === event.currentTarget ||
                event.target.classList?.contains("mobile-navigation-panel")
              )
                closeMenu();
            }}
          >
            <div className="mobile-navigation-panel">
              <div className="mobile-navigation-brand">
                <Image
                  src="/united-insurance-logo-photoroom.png"
                  alt=""
                  width={196}
                  height={110}
                />
                <span>
                  UNITED
                  <br />
                  INSURANCE
                </span>
              </div>
              <button
                type="button"
                className="mobile-nav-close"
                onClick={closeMenu}
                aria-label="Close navigation"
              >
                <span aria-hidden="true">×</span>
              </button>
              <p className="mobile-navigation-eyebrow">
                YOUR JOURNEY, PROTECTED
              </p>
              <h2 id="mobile-navigation-heading">Explore United</h2>
              <nav
                id="mobile-navigation"
                aria-labelledby="mobile-navigation-heading"
              >
                {navigation.map(([label, href, icon], index) => {
                  const active =
                    pathname === href ||
                    (href !== "/" && pathname?.startsWith(`${href}/`));
                  return (
                    <motion.div
                      className={`mobile-navigation-item${active ? " is-active" : ""}`}
                      key={href}
                      initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: reduceMotion ? 0 : 0.34,
                        delay: reduceMotion ? 0 : 0.08 + index * 0.075,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      <Link
                        href={href}
                        onClick={closeMenu}
                        aria-current={active ? "page" : undefined}
                      >
                        <span className="mobile-navigation-number">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span
                          className="mobile-navigation-icon material-symbols-outlined"
                          aria-hidden="true"
                        >
                          {icon}
                        </span>
                        <span className="mobile-navigation-label">{label}</span>
                        <span
                          className="mobile-navigation-arrow"
                          aria-hidden="true"
                        >
                          ↗
                        </span>
                      </Link>
                    </motion.div>
                  );
                })}
              </nav>
              <motion.div
                className="mobile-navigation-bottom"
                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reduceMotion ? 0 : 0.38,
                  delay: reduceMotion ? 0 : 0.48,
                  ease: "easeOut",
                }}
              >
                <Link
                  className="mobile-navigation-cta"
                  href="/contact"
                  onClick={closeMenu}
                >
                  Get Insurance Assistance <span aria-hidden="true">→</span>
                </Link>
                <p>Every Journey Deserves Protection.</p>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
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
            src="/united-insurance-logo-photoroom.png"
            alt="United Insurance Agency"
            width={150}
            height={85}
          />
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
        <Link href="/branches">Branches</Link>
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
        <p>Phone: 9846448108</p>
        <p>Email: hello@example.com</p>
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
    [contact, setContact] = useState(""),
    [error, setError] = useState("");
  const continueStep = () => {
    if (step === 0 && !vehicle) return setError("Please choose a vehicle.");
    if (step === 1 && !service) return setError("Please choose a service.");
    if (step === 2 && (!name.trim() || !contact.trim()))
      return setError("Please enter your name and phone or email.");
    setError("");
    setStep(step + 1);
  };
  const send = () => {
    if (!vehicle || !service || !name.trim() || !contact.trim()) {
      setError("Please complete all enquiry details before continuing.");
      setStep(!vehicle ? 0 : !service ? 1 : 2);
      return;
    }
    setError("");
    const message = [
      "United Insurance enquiry",
      `Name: ${name}`,
      `Contact: ${contact}`,
      `Vehicle: ${vehicle}`,
      `Service: ${service}`,
    ].join("\n");
    window.open(
      `https://wa.me/919846448108?text=${encodeURIComponent(message)}`,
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
                onClick={() => {
                  setVehicle(v);
                  setError("");
                  setStep(1);
                }}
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
                  onClick={() => {
                    setService(v);
                    setError("");
                    setStep(2);
                  }}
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
              onChange={(e) => {
                setName(e.target.value);
                if (e.target.value.trim() && contact.trim()) setError("");
              }}
              placeholder="Your name"
              aria-label="Your name"
            />
            <input
              value={contact}
              onChange={(e) => {
                setContact(e.target.value);
                if (name.trim() && e.target.value.trim()) setError("");
              }}
              placeholder="Phone or email"
              aria-label="Phone or email"
            />
          </>
        ) : (
          <>
            <h3>Your enquiry is ready</h3>
            <p>Continue to WhatsApp to send your details to our team.</p>
            <button
              type="button"
              className="button-primary whatsapp-send"
              onClick={send}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                chat
              </span>
              Send via WhatsApp
            </button>
          </>
        )}
        {error && (
          <p className="enquiry-error" role="alert">
            {error}
          </p>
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
              onClick={continueStep}
            >
              Continue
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
  const reduceMotion = useReducedMotion();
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
                  Explore Our Services
                </a>
                <a className="button-quiet" href="#enquiry">
                  Enquiry
                </a>
                <a className="button-quiet" href="/branches">
                  Nearest Branch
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
            <motion.div
              className="service-deck"
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.18 }}
              variants={{
                hidden: {},
                show: {
                  transition: { staggerChildren: 0.1, delayChildren: 0.12 },
                },
              }}
            >
              {services.map(([a, b], i) => (
                <motion.div
                  className="service-deck-item"
                  key={a}
                  variants={{
                    hidden: { opacity: 0, y: 24 },
                    show: {
                      opacity: 1,
                      y: 0,
                      transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
                    },
                  }}
                >
                  <article className="service-card service-deck-card">
                    <small>0{i + 1}</small>
                    <h3>{a}</h3>
                    <p>{b}</p>
                  </article>
                </motion.div>
              ))}
            </motion.div>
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
            <motion.div
              className="documentation-intro"
              initial={reduceMotion ? false : "hidden"}
              whileInView="show"
              viewport={{ once: true, amount: 0.18 }}
              variants={{
                hidden: {},
                show: {
                  transition: { staggerChildren: reduceMotion ? 0 : 0.12 },
                },
              }}
            >
              <motion.span
                className="eyebrow"
                variants={{
                  hidden: {
                    opacity: reduceMotion ? 1 : 0,
                    y: reduceMotion ? 0 : 20,
                  },
                  show: {
                    opacity: 1,
                    y: 0,
                    transition: {
                      duration: reduceMotion ? 0 : 0.48,
                      ease: "easeOut",
                    },
                  },
                }}
              >
                DOCUMENTATION &amp; VEHICLE SERVICES
              </motion.span>
              <motion.h2
                variants={{
                  hidden: {
                    opacity: reduceMotion ? 1 : 0,
                    y: reduceMotion ? 0 : 20,
                  },
                  show: {
                    opacity: 1,
                    y: 0,
                    transition: {
                      duration: reduceMotion ? 0 : 0.52,
                      ease: [0.22, 1, 0.36, 1],
                    },
                  },
                }}
              >
                More Than Just
                <br />
                <em>Insurance.</em>
              </motion.h2>
              <motion.p
                variants={{
                  hidden: {
                    opacity: reduceMotion ? 1 : 0,
                    y: reduceMotion ? 0 : 16,
                  },
                  show: {
                    opacity: 1,
                    y: 0,
                    transition: {
                      duration: reduceMotion ? 0 : 0.48,
                      ease: "easeOut",
                    },
                  },
                }}
              >
                Beyond motor insurance, we’re here to help with essential
                vehicle documentation and related services.
              </motion.p>
            </motion.div>
            <motion.div
              className="documentation-grid"
              initial={reduceMotion ? false : "hidden"}
              whileInView="show"
              viewport={{ once: true, amount: 0.12 }}
              variants={{
                hidden: {},
                show: {
                  transition: {
                    staggerChildren: reduceMotion ? 0 : 0.13,
                    delayChildren: reduceMotion ? 0 : 0.08,
                  },
                },
              }}
            >
              {documentationServices.map(
                ([title, description, icon], index) => (
                  <DocumentationCard
                    key={title}
                    title={title}
                    description={description}
                    icon={icon}
                    index={index}
                    reduceMotion={reduceMotion}
                  />
                ),
              )}
            </motion.div>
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
              <motion.div className="service-section-intro" initial={reduceMotion ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.55 }}>
                <span className="eyebrow">MOTOR INSURANCE SERVICES</span>
                <h2>Support for every <em>road ahead.</em></h2>
                <p>Explore vehicle insurance services and assistance for the journeys ahead.</p>
              </motion.div>
              <motion.div className="service-grid services-motor-deck" initial={reduceMotion ? false : "hidden"} whileInView="show" viewport={{ once: true, amount: 0.12 }} variants={{ hidden: {}, show: { transition: { staggerChildren: 0.1 } } }}>
                {services.map(([a, b], i) => (
                  <motion.a href="/#enquiry" className="service-card motor-service-link" key={a} variants={reduceMotion ? { hidden: { opacity: 1 }, show: { opacity: 1 } } : { hidden: { opacity: 0, y: 28, scale: 0.97 }, show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } } }}>
                    <small>0{i + 1}</small>
                    <span className="material-symbols-outlined service-deck-icon" aria-hidden="true">{motorServiceIcons[i]}</span>
                    <h3>{a}</h3>
                    <p>{b}</p>
                    <span className="service-action" aria-hidden="true"><b>→</b></span>
                  </motion.a>
                ))}
              </motion.div>
              <h2 className="service-doc-heading">
                Documentation &amp; vehicle services
              </h2>
              <p className="service-doc-intro">Beyond motor insurance, we’re here to help with essential vehicle documentation and related services.</p>
              <motion.div className="service-grid services-doc-bento" initial={reduceMotion ? false : "hidden"} whileInView="show" viewport={{ once: true, amount: 0.12 }} variants={{ hidden: {}, show: { transition: { staggerChildren: 0.1 } } }}>
                {documentationServices.map(([a, b, icon], i) => (
                  <motion.article className={`service-card documentation-card-${i + 1}`} key={a} variants={{ hidden: { opacity: 0, y: 28, scale: 0.97 }, show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } } }}>
                    <small>0{i + 1}</small><span className="material-symbols-outlined">{icon}</span><h3>{a}</h3><p>{b}</p>
                    <Link href="/#enquiry" aria-label={`Enquire about ${a}`}><span aria-hidden="true">→</span></Link>
                  </motion.article>
                ))}
              </motion.div>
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
