"use client";
import { LanguageButton, usePublicLanguage } from "@/lib/public-language";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  BellRing,
  CalendarDays,
  CheckCheck,
  ChevronDown,
  FileCheck2,
  Files,
  FolderLock,
  LockKeyhole,
  Route,
  ShieldCheck,
  Wallet,
  Waypoints,
} from "lucide-react";
import { Brand } from "@/lib/brand";
import { DemoButton } from "@/lib/demo-button";
const spaces = [
  {
    icon: Files,
    title: "Documents & renewals",
    text: "Keep your licences, policies and warranties together. See what expires next.",
    tint: "sage",
  },
  {
    icon: Wallet,
    title: "Money & commitments",
    text: "See bills, subscriptions and expected refunds alongside upcoming renewals.",
    tint: "sand",
  },
  {
    icon: Route,
    title: "Assets & activities",
    text: "Connect a trip to your vehicle and paperwork. Find gaps while there’s time to act.",
    tint: "blue",
  },
];
export default function Home() {
  const { t, language } = usePublicLanguage();
  return (
    <main className="lg-home" lang={language}>
      <header className="lg-header">
        <div className="lg-nav">
          <Brand />
          <nav aria-label={t("Primary")}>
            <a href="#features">{t("Features")}</a>
            <a href="#how">{t("How it works")}</a>
            <a href="#privacy">{t("Privacy")}</a>
          </nav>
          <div className="lg-nav-end">
            <LanguageButton />
            <Link href="/login">{t("Log in")}</Link>
            <Link className="lg-btn lg-dark" href="/register">
              {t("Get started")} <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </header>
      <div className="lg-main">
        <section className="lg-hero">
          <div className="lg-hero-copy">
            <div className="lg-kicker">
              <span className="lg-dot" />{" "}
              {t("PERSONAL LIFE ADMINISTRATION")}{" "}
            </div>
            <h1>
              {t("Your life admin,")} <br />
              <em>{t("in order.")}</em>
            </h1>
            <p>
              {t(
                "Documents, renewals, bills and family responsibilities. One private workspace to keep track of what’s due and what to do next.",
              )}{" "}
            </p>
            <div className="lg-hero-buttons">
              <Link className="lg-btn lg-primary" href="/register">
                {t("Create your workspace")} <ArrowRight size={17} />
              </Link>
              <DemoButton />
            </div>
          </div>
          <div className="lg-photo">
            <Image
              src="/planner.webp"
              alt={t("A green planner, keys and a calendar on a sunlit desk")}
              fill
              priority
              sizes="(max-width: 800px) 100vw, 48vw"
            />
            <div className="lg-photo-card">
              <span className="lg-photo-icon">
                <ShieldCheck size={23} />
              </span>
              <div>
                <small>{t("EXAMPLE RENEWAL")}</small>
                <strong>{t("Vehicle insurance")}</strong>
              </div>
              <span className="lg-pill">
                <span /> {t("In 7 days")}{" "}
              </span>
            </div>
          </div>
        </section>
        <div className="lg-strip">
          <span>
            <FolderLock /> {t("Private document vault")}{" "}
          </span>
          <span>
            <BellRing /> {t("Timely reminders")}{" "}
          </span>
          <span>
            <Waypoints /> {t("Connected responsibilities")}{" "}
          </span>
        </div>
        <section id="features" className="lg-features">
          <div className="lg-kicker">
            <span className="lg-line" /> {t("THE WORKSPACE")}{" "}
          </div>
          <div className="lg-section-head">
            <h2>
              {t("Everything that needs")} <br />
              <em>{t("your attention.")}</em>
            </h2>
            <p>
              {t(
                "Bring the paperwork, payments and plans that usually live in different places into one view.",
              )}{" "}
            </p>
          </div>
          <div className="lg-feat-grid">
            {spaces.map(({ icon: Icon, title, text, tint }) => (
              <article key={title} className={"lg-feature " + tint}>
                <span className="lg-ft-icon">
                  <Icon size={24} />
                </span>
                <h3>{t(title)}</h3>
                <p>{t(text)}</p>
              </article>
            ))}
          </div>
        </section>
        <section id="how" className="lg-how">
          <div>
            <div className="lg-kicker">
              <span className="lg-line" /> {t("HOW IT WORKS")}{" "}
            </div>
            <h2>
              {t("From a document")} <br />
              {t("to a")} <em>{t("done deal.")}</em>
            </h2>
            <p>
              {t(
                "A bike trip starts with a date. LifeGuard connects the trip with the records that could affect it.",
              )}{" "}
            </p>
          </div>
          <ol>
            {[
              {
                i: FileCheck2,
                t: "Capture the details",
                d: "Upload an insurance document or enter its expiry yourself. Review the date before saving.",
              },
              {
                i: CalendarDays,
                t: "Plan ahead",
                d: "Link your bike to a trip. Check whether its insurance will cover the full travel period.",
              },
              {
                i: CheckCheck,
                t: "Close the loop",
                d: "Confirm the renewed policy, record the expense and review the updated trip readiness.",
              },
            ].map(({ i: I, t: name, d }) => (
              <li key={name}>
                <span>
                  <I />
                </span>
                <div>
                  <h3>{t(name)}</h3>
                  <p>{t(d)}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section id="privacy" className="lg-privacy">
          <LockKeyhole size={35} />
          <div>
            <h2>{t("Your records stay personal.")}</h2>
            <p>
              {t(
                "Private records belong to their owner. Choose which responsibilities to share with family and review extracted information before it becomes a reminder.",
              )}{" "}
            </p>
          </div>
        </section>
        <section className="lg-faq">
          <div>
            <div className="lg-kicker">{t("GETTING STARTED")}</div>
            <h2>{t("A few details.")}</h2>
          </div>
          <div>
            {[
              [
                "Can I try LifeGuard before signing up?",
                "Yes. Explore a separate demo workspace with fictional assets, dates and commitments.",
              ],
              [
                "How much does it cost?",
                "This local edition is free to use. Paid hosting and optional AI services would have their own costs. There are no paid plans or billing in this edition.",
              ],
              [
                "Do I need an AI account?",
                "You can enter responsibilities, review dates, track money and check activity readiness without an AI provider.",
              ],
              [
                "Which responsibilities can I track?",
                "Start with a licence, vehicle service, monthly payment, job application or an appointment. You can also add a custom responsibility.",
              ],
            ].map(([q, a]) => (
              <details key={q}>
                <summary>
                  {t(q)}
                  <ChevronDown size={16} />
                </summary>
                <p>{t(a)}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
      <footer className="lg-footer">
        <Brand />
        <span>{t("One Platform. Every Responsibility.")}</span>
        <a href="#privacy">
          {t("Privacy")} <ArrowUpRight size={14} />
        </a>
      </footer>
    </main>
  );
}
