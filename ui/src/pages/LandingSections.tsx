import { useState } from "react";
import {
  Building2, Bot, CalendarClock, Check, CircleCheck, CircleDot, Coins, GitFork, Inbox, LayoutDashboard, ListTodo,
  Network, Plug, ShieldCheck, Target, type LucideIcon,
} from "lucide-react";
import { TeammateFace } from "../components/OrqadMark";
import { cn } from "../lib/utils";

export const ORQAD_REPO_URL = "https://github.com/zaindgr8/orqad_ai";

type Tone = "violet" | "coral" | "sky" | "mint" | "sunny";
type Mate = { name: string; role: string; tone: Tone; ai: string };

const ATLAS: Mate = { name: "Atlas", role: "Manager", tone: "violet", ai: "Claude Code" };
const CREW: Mate[] = [
  { name: "Nova", role: "Sales", tone: "coral", ai: "Codex" },
  { name: "Pixel", role: "Design", tone: "sky", ai: "Gemini" },
  { name: "Echo", role: "Support", tone: "mint", ai: "Kimi" },
  { name: "Penny", role: "Finance", tone: "sunny", ai: "Grok" },
];
const TEAM = [ATLAS, ...CREW];
const toneOf = (name: string) => `orqad-tone-${TEAM.find(mate => mate.name === name)!.tone}`;

function Face({ name, className = "orqad-face-xs" }: { name: string; className?: string }) {
  return <TeammateFace className={cn(className, toneOf(name))} />;
}

/** Atlas on top, the crew below. */
function OrgChart({ showAi = false }: { showAi?: boolean }) {
  const node = (mate: Mate) => (
    <div className="orqad-org-node">
      <Face name={mate.name} className="orqad-face-sm" />
      <span className="min-w-0"><b>{mate.name}</b><small>{showAi ? mate.ai : mate.role}</small></span>
    </div>
  );
  return (
    <div className="orqad-org" role="img" aria-label="Team chart: Nova, Pixel, Echo and Penny report to Atlas">
      {node(ATLAS)}
      <div className="orqad-org-row">{CREW.map(mate => <div key={mate.name} className="orqad-org-leaf">{node(mate)}</div>)}</div>
    </div>
  );
}

const DEMO_TASKS = [
  { status: "In progress", icon: CircleDot, tasks: [
    { id: "ORQ-24", title: "Write follow-ups for this week’s leads", who: "Nova", live: true },
    { id: "ORQ-22", title: "Design three spring ad variations", who: "Pixel", live: false },
  ] },
  { status: "In review", icon: ShieldCheck, tasks: [{ id: "ORQ-19", title: "Refund request: needs your yes", who: "Echo", live: false }] },
  { status: "Done", icon: CircleCheck, tasks: [{ id: "ORQ-17", title: "Reconcile November invoices", who: "Penny", live: false }] },
];
const DEMO_VIEWS = [
  { id: "tasks", label: "Tasks", icon: ListTodo },
  { id: "org", label: "Team chart", icon: Network },
] as const;

/** A sketch of the real app, with sample work in it. */
export function ProductDemo() {
  const [view, setView] = useState<(typeof DEMO_VIEWS)[number]["id"]>("tasks");
  return (
    <section id="product" className="orqad-band orqad-demo-band" aria-labelledby="orqad-demo-title">
      <div className="orqad-reveal orqad-wrap">
        <h2 id="orqad-demo-title" className="orqad-heading orqad-center">Run your whole team from one screen.</h2>
        <p className="orqad-body orqad-center mt-4">See who is working, what they are doing and what needs you. This is a sample team.</p>
        <div className="orqad-demo mt-10">
          <div className="orqad-demo-side" aria-hidden="true">
            <span className="orqad-demo-item"><LayoutDashboard /> Dashboard <em className="orqad-live">1 live</em></span>
            <span className="orqad-demo-item"><Inbox /> Inbox</span>
            <span className="orqad-demo-label">Projects</span>
            <span className="orqad-demo-item"><i className="orqad-dot orqad-tone-coral" /> Spring campaign</span>
            <span className="orqad-demo-item"><i className="orqad-dot orqad-tone-sky" /> New website</span>
            <span className="orqad-demo-label">Agents</span>
            {TEAM.map(mate => <span key={mate.name} className="orqad-demo-item"><Face name={mate.name} /> {mate.name}{mate.name === "Nova" ? <em className="orqad-live">1 live</em> : null}</span>)}
          </div>
          <div className="orqad-demo-main">
            <div className="orqad-demo-tabs" role="group" aria-label="Choose a sample screen">
              {DEMO_VIEWS.map(({ id, label, icon: Icon }) => (
                <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}><Icon aria-hidden /> {label}</button>
              ))}
            </div>
            {view === "org" ? <OrgChart /> : DEMO_TASKS.map(({ status, icon: Icon, tasks }) => (
              <div key={status} className="orqad-demo-group">
                <h3><Icon aria-hidden /> {status}</h3>
                {tasks.map(task => (
                  <div key={task.id} className="orqad-demo-task">
                    <code>{task.id}</code>
                    <span className="min-w-0 flex-1">{task.title}</span>
                    {task.live ? <em className="orqad-live">Live</em> : null}
                    <span className="orqad-demo-who"><Face name={task.who} /> {task.who}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const FEATURES: { title: string; body: string; icon: LucideIcon; tone: Tone; href: string }[] = [
  { href: "#your-ai", title: "Bring your own AI", body: "Give each teammate the AI you like best, and mix several on one team.", icon: Bot, tone: "sky" },
  { href: "#product", title: "Team chart", body: "Everyone has a job, a manager and a clear line to the top.", icon: Network, tone: "violet" },
  { href: "#goals", title: "Shared goals", body: "Link work to projects and goals, so the team knows why it matters.", icon: Target, tone: "coral" },
  { href: "#heartbeats", title: "Heartbeats", body: "Teammates wake on a schedule, or the moment you give them a task.", icon: CalendarClock, tone: "mint" },
  { href: "#costs", title: "Spend caps", body: "Set a monthly budget for a teammate. At the limit, new work stops.", icon: Coins, tone: "sunny" },
  { href: "#history", title: "Task history", body: "Read every message and follow each step a teammate took.", icon: ListTodo, tone: "sky" },
  { href: "#control", title: "You’re in charge", body: "Review hires, pause anyone and reassign any task.", icon: ShieldCheck, tone: "violet" },
  { href: "#your-ai", title: "Plugins and skills", body: "Connect your tools and teach your team new tricks.", icon: Plug, tone: "coral" },
  { href: "#questions", title: "Many companies", body: "Run several businesses side by side, each with its own team.", icon: Building2, tone: "mint" },
];

export function FeatureGrid() {
  return (
    <section id="features" className="orqad-band" aria-labelledby="orqad-features-title">
      <div className="orqad-reveal orqad-wrap">
        <h2 id="orqad-features-title" className="orqad-heading">Everything you need to run an AI team.</h2>
        <div className="orqad-features mt-10">
          {FEATURES.map(({ title, body, icon: Icon, tone, href }) => (
            <a key={title} href={href}>
              <span className={cn("orqad-feature-icon", `orqad-tone-${tone}`)}><Icon aria-hidden /></span>
              <h3>{title}</h3>
              <p>{body}</p>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

const MODELS = ["Claude Code", "Codex", "Cursor", "Gemini", "Grok", "Kimi", "OpenCode", "Hermes", "OpenClaw", "Pi"];

export function BringYourOwnAi() {
  return (
    <section className="orqad-band orqad-band-soft" aria-labelledby="orqad-byo-title" id="your-ai">
      <div className="orqad-reveal orqad-wrap orqad-split">
        <div>
          <h2 id="orqad-byo-title" className="orqad-heading">Bring the AI you already pay for.</h2>
          <p className="orqad-body mt-4">Put Claude on strategy, Codex on sales and Kimi on support. They all join the same team and follow the same chart.</p>
          <ul className="mt-6 flex flex-wrap gap-2">{MODELS.map(model => <li key={model} className="orqad-model-chip">{model}</li>)}</ul>
        </div>
        <div className="orqad-card"><OrgChart showAi /></div>
      </div>
    </section>
  );
}

const GOAL_LADDER = [
  ["Goal", "Grow sales 20% this quarter"],
  ["Project", "Launch the spring campaign"],
  ["Teammate", "Nova fills the sales pipeline"],
  ["Task", "Write follow-ups for this week’s leads"],
];

export function GoalAlignment() {
  return (
    <section className="orqad-band" aria-labelledby="orqad-goals-title" id="goals">
      <div className="orqad-reveal orqad-wrap orqad-split">
        <div>
          <h2 id="orqad-goals-title" className="orqad-heading">Every task points at your goal.</h2>
          <p className="orqad-body mt-4">Start with what you want. Your manager breaks it into projects and tasks, so the whole squad pulls the same way.</p>
        </div>
        <ol className="orqad-ladder">
          {GOAL_LADDER.map(([label, text]) => <li key={label}><small>{label}</small><b>{text}</b></li>)}
        </ol>
      </div>
    </section>
  );
}

/** Work blocks as [start hour, hours, label]. */
const SHIFTS: { name: string; blocks: [number, number, string][] }[] = [
  { name: "Nova", blocks: [[1, 4, "Find leads"], [9, 4, "Follow-ups"], [18, 4, "Report"]] },
  { name: "Pixel", blocks: [[3, 5, "Ad designs"], [14, 5, "Revisions"]] },
  { name: "Echo", blocks: [[0, 3, "Inbox"], [7, 4, "Inbox"], [13, 4, "Inbox"], [20, 4, "Inbox"]] },
  { name: "Penny", blocks: [[5, 5, "Invoices"], [16, 5, "Daily costs"]] },
];

export function Heartbeats() {
  return (
    <section className="orqad-band orqad-band-soft" aria-labelledby="orqad-heartbeats-title" id="heartbeats">
      <div className="orqad-reveal orqad-wrap">
        <h2 id="orqad-heartbeats-title" className="orqad-heading">They work while you sleep.</h2>
        <p className="orqad-body mt-4">A heartbeat wakes each teammate on the schedule you set. They check their work, do the next job and go back to rest.</p>
        <div className="orqad-card orqad-timeline mt-8" role="img" aria-label="A sample day: teammates wake and work at different hours, day and night">
          <div className="orqad-timeline-inner">
            <div className="orqad-timeline-hours">{["12 am", "6 am", "12 pm", "6 pm"].map(hour => <span key={hour}>{hour}</span>)}</div>
            {SHIFTS.map(({ name, blocks }) => (
              <div key={name} className="orqad-timeline-row">
                <span className="orqad-demo-who"><Face name={name} /> {name}</span>
                <div className="orqad-timeline-track">
                  {blocks.map(([start, hours, label]) => <span key={start} className={cn("orqad-timeline-block", toneOf(name))} style={{ left: `${start / 24 * 100}%`, width: `${hours / 24 * 100}%` }}><b>{label}</b></span>)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const BUDGETS: [string, number, number][] = [["Atlas", 23, 60], ["Nova", 25, 40], ["Pixel", 18, 40], ["Echo", 8, 30], ["Penny", 24, 30]];

export function CostControl() {
  const spent = BUDGETS.reduce((sum, row) => sum + row[1], 0);
  const cap = BUDGETS.reduce((sum, row) => sum + row[2], 0);
  return (
    <section id="costs" className="orqad-band" aria-labelledby="orqad-costs-title">
      <div className="orqad-reveal orqad-wrap orqad-split">
        <div>
          <h2 id="orqad-costs-title" className="orqad-heading">Know the cost. Set the limit.</h2>
          <p className="orqad-body mt-4">Give each teammate a monthly cap. When they reach it, Orqad pauses them and tells you. Track spending by teammate and project.</p>
        </div>
        <div className="orqad-card">
          <table className="orqad-budget">
            <caption className="sr-only">Sample monthly budgets</caption>
            <thead><tr><th scope="col">Teammate</th><th scope="col">Budget used</th><th scope="col">Cost</th></tr></thead>
            <tbody>
              {BUDGETS.map(([name, used, limit]) => (
                <tr key={name}>
                  <th scope="row"><span className="orqad-demo-who"><Face name={name} /> {name}</span></th>
                  <td><div className="orqad-cap-track"><span className={cn("orqad-cap-fill", toneOf(name))} style={{ width: `${used / limit * 100}%` }} /></div></td>
                  <td>${used} / ${limit}</td>
                </tr>
              ))}
            </tbody>
            <tfoot><tr><th scope="row">Total</th><td /><td>${spent} / ${cap}</td></tr></tfoot>
          </table>
        </div>
      </div>
    </section>
  );
}

const TRACE = [["Read the customer’s email", "Done"], ["Checked the order", "Done"], ["Drafted the refund", "Done"], ["Send refund", "Waiting for you"]];

export function TaskHistory() {
  return (
    <section className="orqad-band orqad-band-soft" aria-labelledby="orqad-history-title" id="history">
      <div className="orqad-reveal orqad-wrap orqad-split">
        <div className="orqad-card orqad-ticket">
          <div className="orqad-ticket-head"><code>ORQ-19</code><b>Refund request</b><span className="orqad-tag orqad-tone-sunny">In review</span></div>
          <p className="orqad-bubble orqad-bubble-you"><small>You</small>Please sort out this refund, but ask me before you send it.</p>
          <p className="orqad-bubble"><small><Face name="Echo" /> Echo</small>The order qualifies. I’ve drafted a $40 refund. OK to send?</p>
          <ul className="orqad-trace" aria-label="What Echo did">
            {TRACE.map(([step, state]) => <li key={step}><span>{step}</span><em>{state === "Done" ? <Check aria-hidden /> : null}{state}</em></li>)}
          </ul>
        </div>
        <div>
          <h2 id="orqad-history-title" className="orqad-heading">See exactly what happened.</h2>
          <p className="orqad-body mt-4">Talk to your team in plain words. Each task keeps the conversation, the steps taken and the result together, so you never have to guess.</p>
        </div>
      </div>
    </section>
  );
}

const CONTROLS = ["Approve", "Pause", "Resume", "Reassign", "Change budget", "Let go"];

export function Governance() {
  return (
    <section id="control" className="orqad-band" aria-labelledby="orqad-control-title">
      <div className="orqad-reveal orqad-wrap orqad-center">
        <h2 id="orqad-control-title" className="orqad-heading">Hands-off work. Hands-on control.</h2>
        <p className="orqad-body orqad-center mt-4">You’re the boss. Turn on hiring approval, decide what needs your yes and step in whenever you like.</p>
        <ul className="orqad-controls mt-8">{CONTROLS.map(control => <li key={control}>{control}</li>)}</ul>
      </div>
    </section>
  );
}

const QUESTIONS: [string, string][] = [
  ["How is Orqad different from ChatGPT or Claude Code?", "Those are single AI tools that wait for you. Orqad turns them into a team, with jobs, a manager, budgets and a schedule, so work carries on without you."],
  ["Can I use the AI I already pay for?", "Yes. Connect Claude Code, Codex, Cursor, Gemini, Grok, Kimi and more. Each teammate can use a different one."],
  ["What happens when a teammate reaches the spend cap?", "Orqad pauses that teammate and tells you. Nothing new starts until you raise the cap or a new month begins."],
  ["How do I stop my team doing something I don’t want?", "Choose which actions need your approval, and pause any teammate at any time. What an AI may do also depends on the tool it runs on, so check its permissions before you connect it to anything important."],
  ["Do they really work around the clock?", "They wake on the schedule you set, or when you give them a task. Orqad needs to be running for that to happen."],
  ["Can I run more than one business?", "Yes. Each company has its own team, goals, tasks and budgets."],
  ["Is Orqad open source?", "Yes. The code is free on GitHub under the MIT license, and you can run it on your own computer."],
];

export function Questions() {
  return (
    <section id="questions" className="orqad-band orqad-band-soft" aria-labelledby="orqad-questions-title">
      <div className="orqad-wrap orqad-faq-grid">
        <div>
          <h2 id="orqad-questions-title" className="orqad-heading">Good questions.</h2>
          <a href={ORQAD_REPO_URL} className="orqad-button orqad-button-quiet mt-6"><GitFork className="size-4" aria-hidden /> View the code</a>
        </div>
        <div>{QUESTIONS.map(([question, answer]) => <details key={question} className="orqad-faq"><summary>{question}</summary><p>{answer}</p></details>)}</div>
      </div>
    </section>
  );
}
