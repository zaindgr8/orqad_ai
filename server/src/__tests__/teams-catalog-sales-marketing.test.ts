import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { agents, companies, createDb, issues, routineTriggers, routines } from "@paperclipai/db";
import {
  getEmbeddedPostgresTestSupport,
  startEmbeddedPostgresTestDatabase,
} from "./helpers/embedded-postgres.js";
import { teamsCatalogService } from "../services/teams-catalog.js";

const support = await getEmbeddedPostgresTestSupport();

describe.skipIf(!support.supported)("Sales & Marketing catalog team", () => {
  let tempDb: Awaited<ReturnType<typeof startEmbeddedPostgresTestDatabase>> | null = null;
  let db!: ReturnType<typeof createDb>;

  beforeAll(async () => {
    tempDb = await startEmbeddedPostgresTestDatabase("paperclip-sales-marketing-");
    db = createDb(tempDb.connectionString);
  }, 30_000);

  afterAll(async () => {
    await tempDb?.cleanup();
  });

  it("installs the whole team without starting any work", async () => {
    const [company] = await db.insert(companies).values({ name: "Team Co", issuePrefix: "TEAM" }).returning();
    const svc = teamsCatalogService(db);

    const result = await svc.installCatalogTeam(company!.id, "sales-marketing", {
      actor: { actorType: "user", actorId: "owner-1", userId: "owner-1" },
    });
    expect(result.portabilityImport.agents).toHaveLength(4);

    const rows = await db.select().from(agents).where(eq(agents.companyId, company!.id));
    const lead = rows.find((agent) => agent.name === "Sales & Marketing Lead")!;
    expect(lead.reportsTo).toBeNull();
    expect(rows.filter((agent) => agent.reportsTo === lead.id).map((agent) => agent.name).sort()).toEqual([
      "Content Writer",
      "Market Researcher",
      "Sales Rep",
    ]);

    const installedRoutines = await db.select().from(routines).where(eq(routines.companyId, company!.id));
    const triggers = await db.select().from(routineTriggers).where(eq(routineTriggers.companyId, company!.id));
    const teamRoutines = installedRoutines.filter((routine) => rows.some((agent) => agent.id === routine.assigneeAgentId));
    expect(teamRoutines.map((routine) => routine.title).sort()).toEqual([
      "Friday results review",
      "Lead follow-up drafts",
      "Morning market brief",
      "Weekly content plan",
    ]);
    const teamTriggers = triggers.filter((trigger) => teamRoutines.some((routine) => routine.id === trigger.routineId));
    expect(teamTriggers).toHaveLength(4);
    expect(result.warnings.filter((warning) => warning.includes("schemaVersion"))).toEqual([]);
    // Adding the team must not start spending: the owner switches each routine on.
    expect(teamRoutines.every((routine) => routine.status === "paused")).toBe(true);
    expect(teamTriggers.every((trigger) => trigger.kind === "schedule" && trigger.enabled)).toBe(true);
    expect(teamTriggers.map((trigger) => trigger.cronExpression).sort()).toEqual([
      "0 10 * * 1-5",
      "0 16 * * 5",
      "0 8 * * 1-5",
      "0 9 * * 1",
    ]);

    const [task] = await db.select().from(issues).where(eq(issues.title, "Learn our business"));
    expect(task).toMatchObject({ status: "backlog", assigneeAgentId: lead.id });
  }, 60_000);
});
