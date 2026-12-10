import { ArrowRight, Check, X } from "lucide-react";
import { AppLink, LandingShell } from "./LandingShell";
import { TeammateFace } from "../components/OrqadMark";
import { cn } from "../lib/utils";

/** Opens the ready-made team inside the app. */
const TEAM_PATH = "/teams-catalog/sales-marketing";

const TEAM = [
  { name: "Lead", tone: "violet", job: "Plans the week, checks every draft and brings it to you." },
  { name: "Researcher", tone: "sky", job: "Watches competitors and links each finding to its source." },
  { name: "Writer", tone: "coral", job: "Drafts posts, newsletters and web pages in your voice." },
  { name: "Sales rep", tone: "mint", job: "Researches leads and drafts personal emails and follow-ups." },
] as const;

const MORNING = [
  { who: "Researcher", tone: "sky", text: "A competitor added a free plan. Brief and links are ready.", state: "Done" },
  { who: "Writer", tone: "coral", text: "Drafted a post answering the question buyers will now ask.", state: "Needs your yes" },
  { who: "Sales rep", tone: "mint", text: "Drafted five follow-ups for leads that went quiet.", state: "Needs your yes" },
] as const;

const STORY = [
  ["Goal", "Win back customers comparing us with a rival"],
  ["Owner", "The Lead gives the job to the Writer"],
  ["Work", "The Researcher checks the facts, the Writer drafts a fair comparison page"],
  ["Review", "The Lead checks it, then asks you"],
  ["Done", "You say yes. The final version and every step stay on the task"],
];

const WEEK = [
  ["Weekdays", "Morning market brief", "Researcher"],
  ["Mondays", "Weekly content plan", "Lead"],
  ["Weekdays", "Lead follow-up drafts", "Sales rep"],
  ["Fridays", "Results review", "Lead"],
];

const FIT = {
  yes: ["You sell something and marketing keeps slipping", "You want drafts ready, with the last word yours", "You can spend ten minutes explaining your business"],
  no: ["You want mass email blasts", "You want posts published with nobody checking", "You have no leads, offer or customers yet"],
};

const QUESTIONS: [string, string][] = [
  ["Will it send emails or post without asking me?", "The team is told to get your yes first. When you connect an app, set sending and posting to “Ask first” so Orqad holds those actions for you."],
  ["How does it learn our voice?", "It interviews you once about your customers, competitors and style, then saves a one-page profile that every teammate reads before working."],
  ["Can it find leads for me?", "It researches and writes to leads you supply, or ones in an app you connect. It doesn’t guess email addresses."],
  ["Which apps does it work with?", "Orqad connects to Gmail, Slack, Google Docs, Google Sheets, Webflow and more. You can also start with none: drafts stay in Orqad for you to copy."],
  ["What does it cost to run?", "You use the AI you already pay for and set a monthly spend cap for each teammate. Every schedule starts switched off, so nothing runs until you turn it on."],
];

function Face({ tone, className }: { tone: string; className: string }) {
  return <TeammateFace className={cn(className, `orqad-tone-${tone}`)} />;
}

function AddTeam({ className }: { className: string }) {
  return <AppLink to={TEAM_PATH} className={cn("orqad-button orqad-button-lg", className)}>Add this team <ArrowRight className="size-5" aria-hidden="true" /></AppLink>;
}

export function SalesMarketingPage() {
  return (
    <LandingShell title="AI Sales and Marketing Team | Orqad AI">
      <main>
        <section className="orqad-band orqad-hero" aria-labelledby="orqad-sm-title">
          <div className="orqad-wrap orqad-hero-grid">
            <div className="orqad-hero-copy">
              <h1 id="orqad-sm-title" className="orqad-display">Marketing that’s ready when you wake up.</h1>
              <p className="orqad-lede">A ready-made AI sales and marketing team. It watches your market, drafts your posts and follows up with leads, then waits for your yes.</p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <AddTeam className="orqad-button-primary" />
                <a href="#sm-story" className="orqad-button orqad-button-quiet orqad-button-lg">See it work</a>
              </div>
            </div>
            <div className="orqad-card orqad-ticket">
              <div className="orqad-ticket-head"><b>This morning</b><span className="orqad-tag orqad-tone-violet">Sample</span></div>
              {MORNING.map(({ who, tone, text, state }) => (
                <div key={who} className="flex gap-3">
                  <Face tone={tone} className="orqad-face-sm" />
                  <div className="min-w-0">
                    <p className="text-sm"><b>{who}</b> · {text}</p>
                    <span className={cn("orqad-tag mt-2", state === "Done" ? "orqad-tone-mint" : "orqad-tone-sunny")}>{state}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="orqad-band orqad-band-soft" aria-labelledby="orqad-sm-team">
          <div className="orqad-reveal orqad-wrap">
            <h2 id="orqad-sm-team" className="orqad-heading">Four teammates. One shared goal.</h2>
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              {TEAM.map(({ name, tone, job }) => (
                <article key={name} className="orqad-card flex gap-4">
                  <Face tone={tone} className="orqad-face-md" />
                  <div><h3 className="text-lg font-bold">{name}</h3><p className="mt-1 text-muted-foreground">{job}</p></div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="sm-story" className="orqad-band" aria-labelledby="orqad-sm-story">
          <div className="orqad-reveal orqad-wrap orqad-split">
            <div>
              <h2 id="orqad-sm-story" className="orqad-heading">One task, start to finish.</h2>
              <p className="orqad-body mt-4">You set the goal. The team passes the work along, and it comes back to you for the final say.</p>
            </div>
            <ol className="orqad-ladder">{STORY.map(([label, text]) => <li key={label}><small>{label}</small><b>{text}</b></li>)}</ol>
          </div>
        </section>

        <section className="orqad-band orqad-band-soft" aria-labelledby="orqad-sm-yes">
          <div className="orqad-reveal orqad-wrap orqad-split">
            <div className="orqad-card orqad-ticket">
              <div className="orqad-ticket-head"><b>Send follow-up email?</b><span className="orqad-tag orqad-tone-sunny">Waiting for you</span></div>
              <p className="orqad-bubble"><small><Face tone="mint" className="orqad-face-xs" /> Sales rep</small>Hi Sam, you asked about delivery to two shops. We now do both on one order. Shall I send a price?</p>
              <div className="flex flex-wrap gap-2 text-sm font-bold" aria-hidden="true">
                <span className="orqad-tag orqad-tone-mint">Approve</span><span className="orqad-tag orqad-tone-coral">Decline</span>
              </div>
            </div>
            <div>
              <h2 id="orqad-sm-yes" className="orqad-heading">You get the last word.</h2>
              <p className="orqad-body mt-4">Your team drafts; you decide. Set an app’s sending and posting actions to “Ask first” and Orqad holds each one until you approve it.</p>
            </div>
          </div>
        </section>

        <section className="orqad-band" aria-labelledby="orqad-sm-week">
          <div className="orqad-reveal orqad-wrap orqad-split">
            <div>
              <h2 id="orqad-sm-week" className="orqad-heading">A week that runs itself.</h2>
              <p className="orqad-body mt-4">Four routines come with the team. Pick your times and turn on the ones you want.</p>
            </div>
            <div className="orqad-card">
              <table className="orqad-budget">
                <thead><tr><th scope="col">Routine</th><th scope="col">When</th><th scope="col">Who</th></tr></thead>
                <tbody>{WEEK.map(([when, what, who]) => <tr key={what}><th scope="row">{what}</th><td>{when}</td><td>{who}</td></tr>)}</tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="orqad-band orqad-band-soft" aria-labelledby="orqad-sm-fit">
          <div className="orqad-reveal orqad-wrap">
            <h2 id="orqad-sm-fit" className="orqad-heading">Is it right for you?</h2>
            <div className="orqad-squad-grid mt-8">
              <div className="orqad-card"><h3 className="text-lg font-bold">A good fit if</h3><ul className="mt-4 grid gap-3">{FIT.yes.map(item => <li key={item} className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />{item}</li>)}</ul></div>
              <div className="orqad-card"><h3 className="text-lg font-bold">Not a fit if</h3><ul className="mt-4 grid gap-3">{FIT.no.map(item => <li key={item} className="flex gap-2 text-muted-foreground"><X className="mt-1 size-4 shrink-0" aria-hidden="true" />{item}</li>)}</ul></div>
            </div>
          </div>
        </section>

        <section className="orqad-band" aria-labelledby="orqad-sm-questions">
          <div className="orqad-wrap orqad-faq-grid">
            <h2 id="orqad-sm-questions" className="orqad-heading">Before you start.</h2>
            <div>{QUESTIONS.map(([question, answer]) => <details key={question} className="orqad-faq"><summary>{question}</summary><p>{answer}</p></details>)}</div>
          </div>
        </section>

        <section className="orqad-band" aria-labelledby="orqad-sm-cta">
          <div className="orqad-wrap">
            <div className="orqad-reveal orqad-cta">
              <h2 id="orqad-sm-cta" className="orqad-heading">Give marketing a team.</h2>
              <p className="mt-3 max-w-xl">Add four teammates, answer a few questions and choose when they work.</p>
              <AddTeam className="orqad-button-on-violet mt-8" />
            </div>
          </div>
        </section>
      </main>
    </LandingShell>
  );
}
