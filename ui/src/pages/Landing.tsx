import { useEffect, type ReactNode } from "react";
import { Link } from "@/lib/router";
import { ArrowRight, Check, X } from "lucide-react";
import { OrqadLogo, OrqadMark, TeammateFace } from "../components/OrqadMark";
import { cn } from "../lib/utils";
import { useSuppressConnectionBanner } from "../components/ConnectionStatusBanner";

/** Where every "open the app" button goes: the signed-in home of the user's organisation. */
export const ORQAD_APP_HOME_PATH = "/home";

/**
 * When the landing page is hosted on its own (for example on Vercel), set
 * VITE_ORQAD_APP_URL at build time to the app's public address so every
 * "open the app" button leaves the static site for the running Orqad server.
 */
export function orqadAppHref(appUrl: string | undefined = import.meta.env.VITE_ORQAD_APP_URL): string | null {
  const base = appUrl?.trim().replace(/\/+$/, "");
  return base ? `${base}${ORQAD_APP_HOME_PATH}` : null;
}

function AppLink({ className, children }: { className?: string; children: ReactNode }) {
  const external = orqadAppHref();
  if (external) return <a href={external} className={className}>{children}</a>;
  return <Link to={ORQAD_APP_HOME_PATH} className={className}>{children}</Link>;
}

type Teammate = {
  name: string;
  role: string;
  status: string;
  goal: string;
  capPercent: number;
  tone: "violet" | "coral" | "sky" | "mint" | "sunny";
};

const SQUAD: Teammate[] = [
  { name: "Atlas", role: "Manager", status: "Squad is on it.", goal: "Hit this quarter’s goal", capPercent: 38, tone: "violet" },
  { name: "Nova", role: "Sales", status: "Follow-ups sent", goal: "Fill the Q1 pipeline", capPercent: 62, tone: "coral" },
  { name: "Pixel", role: "Design", status: "New ad designs ready", goal: "Ship the spring campaign", capPercent: 45, tone: "sky" },
  { name: "Echo", role: "Support", status: "Inbox cleared", goal: "Reply within the hour", capPercent: 27, tone: "mint" },
  { name: "Penny", role: "Finance", status: "Invoices reconciled", goal: "Close the books by the 5th", capPercent: 81, tone: "sunny" },
];

const STEPS = [
  { title: "Set the goal", body: "Tell Orqad what you want this quarter, in plain words. “Grow sales 20%” is enough to start." },
  { title: "Hire your squad", body: "Pick teammates for sales, design, support and finance. Each one gets a job, a manager and a budget." },
  { title: "Approve and relax", body: "Your squad wakes up on schedule, does the work and reports back. Anything important waits for your yes." },
];

const PRODUCT_WORDS = [
  { term: "Orqad Org", body: "Your team chart: who does what, and who reports to whom.", tag: "Atlas → Nova, Pixel, Echo", tone: "violet" as const },
  { term: "Heartbeats", body: "When your teammates wake up and get to work, on a schedule you set.", tag: "On shift · next 2:00 am", tone: "mint" as const },
  { term: "Spend Caps", body: "A hard budget for each teammate and for the whole team. No surprise bills.", tag: "62% of cap", tone: "sunny" as const },
  { term: "Approval Gate", body: "Nothing goes out (emails, posts, payments) until you say yes.", tag: "Waiting for you", tone: "coral" as const },
  { term: "BYO-Model", body: "Bring the AI you already pay for: Claude Code, Codex, Cursor, Gemini, Grok and more.", tag: "Your model, your seat", tone: "sky" as const },
];

const FREELANCER_VS_TEAM = [
  ["Waits for your next prompt", "Wakes up on schedule and keeps going"],
  ["Forgets what the others did", "Shares one goal and one team chart"],
  ["Spends without asking", "Works inside a hard spend cap"],
  ["Acts on its own", "Asks before anything goes out"],
];

const MODELS = ["Claude Code", "Codex", "Cursor", "Gemini", "Grok", "OpenCode", "Hermes", "Kimi", "OpenClaw"];

function toneClass(tone: Teammate["tone"]) {
  return `orqad-tone-${tone}`;
}

function TeammateChip({ teammate, className }: { teammate: Teammate; className?: string }) {
  return (
    <div className={cn("orqad-orbit-mate", className)}>
      <TeammateFace className={cn("orqad-face-lg", toneClass(teammate.tone))} />
      <p className="mt-2 text-sm">
        <b className="font-bold">{teammate.name}</b>
        <span className="text-muted-foreground"> · {teammate.role}</span>
      </p>
      <span className="orqad-status-pill">{teammate.status}</span>
    </div>
  );
}

function TeammateCard({ teammate }: { teammate: Teammate }) {
  return (
    <article className="orqad-card orqad-teammate-card">
      <div className="flex items-center gap-3">
        <TeammateFace className={cn("orqad-face-md", toneClass(teammate.tone))} />
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-bold leading-tight">{teammate.name}</h3>
          <p className="text-sm text-muted-foreground">
            {teammate.role}
            {teammate.name === "Atlas" ? " · leads the squad" : " · reports to Atlas"}
          </p>
        </div>
        <span className="orqad-working-pill">Working</span>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-muted-foreground">Goal</dt>
          <dd className="font-semibold">{teammate.goal}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Spend cap</dt>
          <dd className="font-semibold">{teammate.capPercent}% used</dd>
        </div>
      </dl>
      <div className="orqad-cap-track mt-3" role="presentation">
        <span className={cn("orqad-cap-fill", toneClass(teammate.tone))} style={{ width: `${teammate.capPercent}%` }} />
      </div>
    </article>
  );
}

export function LandingPage() {
  // A separately hosted landing page has no Orqad server behind it, so the
  // app-wide "Connection interrupted" notice would be wrong there.
  useSuppressConnectionBanner(orqadAppHref() !== null);
  useEffect(() => {
    const previous = document.title;
    document.title = "Orqad AI: Hire an AI Squad That Never Sleeps";
    return () => {
      document.title = previous;
    };
  }, []);

  // Scroll reveal: sections fade up as they enter the viewport.
  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLElement>(".orqad-reveal");
    if (typeof IntersectionObserver === "undefined") {
      nodes.forEach((node) => node.classList.add("is-revealed"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.15 },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  const [atlas, ...crew] = SQUAD;

  return (
    <div className="orqad-landing">
      <header className="orqad-band orqad-nav">
        <div className="orqad-wrap flex items-center justify-between gap-4">
          <Link to="/" className="orqad-nav-logo" aria-label="Orqad AI home">
            <OrqadLogo />
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main">
            <a href="#how-it-works" className="orqad-nav-link max-md:hidden">How it works</a>
            <a href="#squad" className="orqad-nav-link max-md:hidden">Meet the squad</a>
            <a href="#control" className="orqad-nav-link max-md:hidden">Why it’s safe</a>
            <AppLink className="orqad-button orqad-button-primary">
              Open dashboard
            </AppLink>
          </nav>
        </div>
      </header>

      <main>
        <section className="orqad-band orqad-hero" aria-labelledby="orqad-hero-title">
          <div className="orqad-wrap orqad-hero-grid">
            <div className="orqad-hero-copy">
              <h1 id="orqad-hero-title" className="orqad-display">
                Hire an AI Squad That Never Sleeps.
              </h1>
              <p className="orqad-lede">
                An entire AI team, working towards your goals, for the price of a software subscription.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <AppLink className="orqad-button orqad-button-primary orqad-button-lg">
                  Build my squad <ArrowRight className="size-5" aria-hidden="true" />
                </AppLink>
                <a href="#squad" className="orqad-button orqad-button-quiet orqad-button-lg">
                  Meet your squad
                </a>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-1.5"><Check className="size-4 text-primary" aria-hidden="true" /> Works 24/7</li>
                <li className="flex items-center gap-1.5"><Check className="size-4 text-primary" aria-hidden="true" /> Hard spend caps</li>
                <li className="flex items-center gap-1.5"><Check className="size-4 text-primary" aria-hidden="true" /> You approve what goes out</li>
              </ul>
            </div>

            <div className="orqad-orbit orqad-orbit-live" aria-label="Your AI squad at work">
              <div className="orqad-orbit-ring" aria-hidden="true" />
              <div className="orqad-orbit-center">
                <TeammateFace className={cn("orqad-face-xl", toneClass(atlas.tone))} />
                <p className="mt-2 text-sm">
                  <b className="font-bold">{atlas.name}</b>
                  <span className="text-muted-foreground"> · {atlas.role}</span>
                </p>
                <span className="orqad-status-pill">{atlas.status}</span>
              </div>
              {crew.map((teammate, index) => (
                <TeammateChip key={teammate.name} teammate={teammate} className={`orqad-orbit-slot-${index + 1}`} />
              ))}
            </div>
          </div>
        </section>

        <section className="orqad-band" aria-labelledby="orqad-freelancers-title">
          <div className="orqad-reveal orqad-wrap orqad-split">
            <div>
              <h2 id="orqad-freelancers-title" className="orqad-heading">
                AI tools are freelancers. Orqad is your team.
              </h2>
              <p className="orqad-body mt-4">
                You already pay for AI, but you’re still the one telling it what to do every few minutes. Orqad gives
                every AI teammate a job, a manager, a budget and one shared goal, so the work keeps moving while you
                sleep.
              </p>
            </div>
            <div className="orqad-card orqad-compare" role="table" aria-label="AI tools compared with an Orqad squad">
              <div className="orqad-compare-row orqad-compare-head" role="row">
                <span role="columnheader">A solo AI tool</span>
                <span role="columnheader">An Orqad squad</span>
              </div>
              {FREELANCER_VS_TEAM.map(([solo, squad]) => (
                <div className="orqad-compare-row" role="row" key={solo}>
                  <span role="cell" className="flex gap-2 text-muted-foreground">
                    <X className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {solo}
                  </span>
                  <span role="cell" className="flex gap-2 font-semibold">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" /> {squad}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="orqad-band orqad-band-soft" aria-labelledby="orqad-how-title">
          <div className="orqad-reveal orqad-wrap">
            <h2 id="orqad-how-title" className="orqad-heading">Your team is ready in three steps.</h2>
            <ol className="orqad-steps mt-8">
              {STEPS.map((step, index) => (
                <li key={step.title} className="orqad-card">
                  <span className="orqad-step-number" aria-hidden="true">{index + 1}</span>
                  <h3 className="mt-4 text-xl font-bold">{step.title}</h3>
                  <p className="mt-2 text-muted-foreground">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="squad" className="orqad-band" aria-labelledby="orqad-squad-title">
          <div className="orqad-reveal orqad-wrap">
            <h2 id="orqad-squad-title" className="orqad-heading">Meet your squad.</h2>
            <p className="orqad-body mt-4">
              Every teammate gets a face, a colour, a job and a manager. Hire the ones you need, rename them, or add
              your own.
            </p>
            <div className="orqad-squad-grid mt-8">
              {SQUAD.map((teammate) => (
                <TeammateCard key={teammate.name} teammate={teammate} />
              ))}
            </div>
          </div>
        </section>

        <section id="control" className="orqad-band orqad-band-soft" aria-labelledby="orqad-control-title">
          <div className="orqad-reveal orqad-wrap">
            <h2 id="orqad-control-title" className="orqad-heading">Hands-off work. Hands-on control.</h2>
            <p className="orqad-body mt-4">
              Your squad works on its own, inside rules you set. You always know who did what, what it cost, and what
              is waiting for you.
            </p>
            <div className="orqad-words-grid mt-8">
              {PRODUCT_WORDS.map((word) => (
                <article key={word.term} className="orqad-card">
                  <div className="flex items-center gap-3">
                    <TeammateFace className={cn("orqad-face-sm", toneClass(word.tone))} />
                    <h3 className="text-lg font-bold">{word.term}</h3>
                  </div>
                  <p className="mt-3 text-muted-foreground">{word.body}</p>
                  <span className={cn("orqad-tag mt-4", toneClass(word.tone))}>{word.tag}</span>
                </article>
              ))}
            </div>
            <div className="mt-10">
              <p className="text-sm font-semibold text-muted-foreground">Works with the AI you already pay for</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {MODELS.map((model) => (
                  <li key={model} className="orqad-model-chip">{model}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="orqad-band" aria-labelledby="orqad-cta-title">
          <div className="orqad-wrap">
            <div className="orqad-reveal orqad-cta">
              <div className="flex gap-2" aria-hidden="true">
                {crew.map((teammate) => (
                  <TeammateFace key={teammate.name} className={cn("orqad-face-sm", toneClass(teammate.tone))} />
                ))}
              </div>
              <h2 id="orqad-cta-title" className="orqad-heading mt-6">Your new team doesn’t need coffee.</h2>
              <p className="mt-3 max-w-xl">Set a goal, hire your squad and see the first results on your dashboard today.</p>
              <AppLink className="orqad-button orqad-button-on-violet orqad-button-lg mt-8">
                Build my squad <ArrowRight className="size-5" aria-hidden="true" />
              </AppLink>
            </div>
          </div>
        </section>
      </main>

      <footer className="orqad-band orqad-footer">
        <div className="orqad-wrap flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-md">
            <OrqadLogo />
            <p className="mt-3 text-sm text-muted-foreground">
              Orqad (Organization + Squad): where solo AI tools become a managed workforce.
            </p>
          </div>
          <div className="flex flex-col items-start gap-3 text-sm">
            <AppLink className="font-semibold text-primary">Open dashboard</AppLink>
            <span className="flex items-center gap-2 text-muted-foreground">
              <OrqadMark className="size-4" /> Orqad AI · hire your squad
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
