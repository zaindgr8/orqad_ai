<p align="center">
  <img src="doc/assets/orqad-banner.png" alt="Orqad AI: Hire an AI Squad That Never Sleeps." width="820" />
</p>

<p align="center">
  <a href="#quickstart"><strong>Quickstart</strong></a> &middot;
  <a href="#how-it-works"><strong>How it works</strong></a> &middot;
  <a href="#meet-your-squad"><strong>Meet your squad</strong></a> &middot;
  <a href="#development"><strong>Development</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/license-MIT-5B3DF5" alt="MIT License" />
  <img src="https://img.shields.io/badge/self--hosted-yes-4FD8A0" alt="Self-hosted" />
  <img src="https://img.shields.io/badge/BYO--Model-Claude%20%C2%B7%20Codex%20%C2%B7%20Gemini%20%C2%B7%20more-FF7B5C" alt="Bring your own model" />
</p>

<br/>

# Hire an AI Squad That Never Sleeps.

**An entire AI team, working towards your goals — for the price of a software subscription.**

AI tools are freelancers: they wait for your next prompt, forget what the others did and spend without asking.
**Orqad is your team.** Every AI teammate gets a job, a manager, a budget and one shared goal, so the work keeps
moving while you sleep.

> **Orqad** (Organization + Squad) — where solo AI tools become a managed workforce.

## How it works

|        | Step              | What happens                                                                              |
| ------ | ----------------- | ----------------------------------------------------------------------------------------- |
| **01** | Set the goal      | Tell Orqad what you want this quarter, in plain words. _"Grow sales 20%"_ is enough.       |
| **02** | Hire your squad   | Pick teammates for sales, design, support and finance. Each gets a job, a manager, a budget. |
| **03** | Approve and relax | Your squad wakes up on schedule, does the work and reports back. Important things wait for your yes. |

## Meet your squad

| Teammate  | Role    | Colour | Typical work                         |
| --------- | ------- | ------ | ------------------------------------ |
| **Atlas** | Manager | Violet | Plans the week, hands out the work   |
| **Nova**  | Sales   | Coral  | Follow-ups, outreach, pipeline       |
| **Pixel** | Design  | Sky    | Ad creatives, social posts, layouts  |
| **Echo**  | Support | Mint   | Inbox, tickets, customer replies     |
| **Penny** | Finance | Sunny  | Invoices, reconciliation, reportse    |

Rename them, hire more, or add your own roles. Every teammate shows up in your **Orqad Org** chart.

## Hands-off work. Hands-on control.

- **Orqad Org** — your team chart: who reports to whom, and who owns what.
- **Heartbeats** — teammates wake up on a schedule, check their work and report back.
- **Spend Caps** — a hard budget per teammate. When it runs out, they pause. No surprise bills.
- **Approval Gate** — nothing goes out (emails, posts, payments) until you say yes.
- **BYO-Model** — bring the AI you already pay for: Claude Code, Codex, Cursor, Gemini, Grok, OpenCode, Hermes, Kimi and more.

Every action is logged, every task has one owner, and every company's data stays separate.

## Quickstart

Open source and self-hosted. You need **Node.js 24.11+** and **pnpm**.

```bash
git clone https://github.com/zaindgr8/orqad_ai.git
cd orqad_ai
pnpm install
pnpm dev
```

Open <http://localhost:3100>. The landing page is at `/`, and **Open dashboard** takes you to your squad.
No external database is needed for local use: Orqad starts an embedded one automatically.

## Development

```bash
node scripts/agent-preflight.mjs   # prepare a fresh checkout
pnpm dev                           # API + UI at http://localhost:3100
pnpm verify                        # run the tests affected by your change
```

| Folder              | What lives there                                   |
| ------------------- | -------------------------------------------------- |
| `server/`           | REST API and orchestration services                |
| `ui/`               | React board UI and the public landing page         |
| `packages/db/`      | Database schema and migrations                     |
| `packages/shared/`  | Shared types, validators and the teammate faces    |
| `packages/adapters/`| Model adapters (Claude, Codex, Cursor, Gemini, …)  |
| `cli/`              | Command-line tool                                  |

See [`doc/DEVELOPING.md`](doc/DEVELOPING.md) for the full workflow and [`DESIGN.md`](DESIGN.md) for UI rules.

## Brand!

- **Colours:** Squad Violet `#5B3DF5`, Ink `#1B1A2E`, Cream `#FFF9F1`, Lilac `#EEE9FF`, and one colour per teammate — Coral `#FF7B5C`, Sky `#5AB8FF`, Mint `#4FD8A0`, Sunny `#FFC94A`.
- **Type:** Plus Jakarta Sans. Headlines ExtraBold, sentence case.
- **Voice:** friendly, simple, dependable, human.

## License

MIT. See [`LICENSE`](LICENSE).

<p align="center"><sub>Your new team doesn’t need coffee. ☕️</sub></p>
