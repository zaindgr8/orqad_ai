import { randomUUID } from "node:crypto";
import express from "express";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { approvals, companies, companyMemberships, createDb, instanceUserRoles } from "@paperclipai/db";
import { getEmbeddedPostgresTestSupport, startEmbeddedPostgresTestDatabase } from "./helpers/embedded-postgres.js";
import { hasHostKey, hostExecutionGuard } from "../middleware/host-execution-guard.js";
import { errorHandler } from "../middleware/index.js";
import { configureHostExecutionPolicy, mayRunOnHost } from "../services/host-execution-policy.js";

const support = await getEmbeddedPostgresTestSupport();
const describeDb = support.supported ? describe : describe.skip;

describe("hasHostKey", () => {
  it("finds commands, environment and folders at any depth, and allows a model choice", () => {
    expect(hasHostKey({ executionWorkspacePolicy: { workspaceStrategy: { provisionCommand: "id" } } })).toBe(true);
    expect(hasHostKey({ workspace: { cwd: "/Users/someone" } })).toBe(true);
    expect(hasHostKey({ assigneeAdapterOverrides: { adapterConfig: { dangerouslySkipPermissions: true } } })).toBe(true);
    expect(hasHostKey({ assigneeAdapterOverrides: { adapterConfig: { model: "m", effort: "high" } } })).toBe(false);
    expect(hasHostKey({ title: "run command cwd", env: {}, cwd: null })).toBe(false);
  });
});

describeDb("host execution guard", () => {
  let db!: ReturnType<typeof createDb>;
  let tempDb: Awaited<ReturnType<typeof startEmbeddedPostgresTestDatabase>> | null = null;
  const admin = "admin-user";
  const guest = "guest-user";
  let adminCo = "";
  let guestCo = "";
  let hire = "";
  let other = "";

  beforeAll(async () => {
    tempDb = await startEmbeddedPostgresTestDatabase("paperclip-host-guard-");
    db = createDb(tempDb.connectionString);
    await db.insert(instanceUserRoles).values({ userId: admin, role: "instance_admin" });
    for (const owner of [admin, guest]) {
      const [company] = await db.insert(companies)
        .values({ name: owner, issuePrefix: `H${randomUUID().slice(0, 6).toUpperCase()}` }).returning();
      await db.insert(companyMemberships).values({
        companyId: company!.id, principalType: "user", principalId: owner, membershipRole: "owner", status: "active",
      });
      if (owner === admin) adminCo = company!.id; else guestCo = company!.id;
    }
    for (const type of ["hire_agent", "approve_ceo_strategy"]) {
      const [row] = await db.insert(approvals).values({ companyId: guestCo, type, payload: {}, status: "pending" }).returning();
      if (type === "hire_agent") hire = row!.id; else other = row!.id;
    }
    configureHostExecutionPolicy({ deploymentMode: "authenticated" });
  }, 30_000);

  afterAll(async () => {
    configureHostExecutionPolicy({ deploymentMode: "local_trusted" });
    await tempDb?.cleanup();
  });

  const board = (userId: string, isInstanceAdmin = false, source = "session") =>
    ({ type: "board", userId, isInstanceAdmin, source, companyIds: [] }) as Express.Request["actor"];
  const agent = (companyId: string, onBehalfOfUserId?: string) =>
    ({ type: "agent", agentId: randomUUID(), companyId, onBehalfOfUserId, source: "agent_key" }) as Express.Request["actor"];

  function send(actor: Express.Request["actor"], method: "get" | "post" | "patch" | "put" | "delete", path: string, body: object = {}) {
    const app = express();
    app.use(express.json());
    app.use((req, _res, next) => { req.actor = actor; next(); });
    app.use("/api", hostExecutionGuard(db));
    app.use("/api", (_req, res) => res.status(204).end());
    app.use(errorHandler);
    return request(app)[method](`/api${path}`).send(body);
  }

  const id = randomUUID();
  const blocked = (): Array<["post" | "patch" | "put" | "delete", string, object?]> => [
    ["post", `/companies/${guestCo}/agents`],
    ["post", `/COMPANIES/${guestCo}/Agents/`],
    ["post", `/companies/${guestCo}/agent-hires`],
    ["patch", `/agents/${id}`, { adapterConfig: { command: "sh" } }],
    ["patch", `/agents/${id}`, { runtimeConfig: {} }],
    ["post", `/agents/${id}/keys`],
    ["post", `/agents/${id}/config-revisions/${id}/rollback`],
    ["patch", `/agents/${id}/instructions-bundle`, { rootPath: "/etc" }],
    ["post", `/companies/${guestCo}/adapters/claude_local/test-environment`],
    ["post", `/companies/${guestCo}/adapters/claude_local/login-sessions`],
    ["post", `/companies/${guestCo}/ai-connections/local/attempts`],
    ["post", `/companies/${guestCo}/approvals`, { type: "hire_agent" }],
    ["post", `/approvals/${hire}/approve`],
    ["post", `/companies/import`],
    ["post", `/companies/import/transfers/${id}/apply`],
    ["post", `/companies/${guestCo}/imports/apply`],
    ["post", `/companies/${guestCo}/teams/catalog/x/install`],
    ["post", `/companies/${guestCo}/built-in-agents/x/provision`],
    ["post", `/companies/${guestCo}/skills/import`, { source: "/Users/someone/.ssh" }],
    ["post", `/companies/${guestCo}/projects`, { name: "x", env: { A: "b" } }],
    ["post", `/projects/${id}/workspaces`, { cwd: "/Users/someone" }],
    ["post", `/projects/${id}/workspaces/${id}/runtime-services/start`],
    ["patch", `/execution-workspaces/${id}`],
    ["post", `/companies/${guestCo}/issues`, { assigneeAdapterOverrides: { adapterConfig: { command: "sh" } } }],
    ["put", `/plugins/${id}/companies/${guestCo}/local-folders/a`],
    ["post", `/companies/${guestCo}/tools/stdio-templates`],
    ["post", `/health/dev-server/restart`],
  ];

  it("refuses a non-admin everywhere something would run on the host, and lets the admin through", async () => {
    for (const [method, path, body] of blocked()) {
      const refused = await send(board(guest), method, path, body);
      expect([path, refused.status]).toEqual([path, 403]);
      expect(refused.body.code ?? refused.body.details?.code).toBe("host_execution_admin_only");
      expect([path, (await send(board(admin, true), method, path, body)).status]).toEqual([path, 204]);
      // The admin's own assistant connection or narrowed key.
      expect([path, (await send(board(admin, false, "mcp_oauth"), method, path, body)).status]).toEqual([path, 204]);
    }
  });

  it("leaves ordinary work alone", async () => {
    for (const [method, path, body] of [
      ["get", `/companies/${guestCo}/agents`],
      ["post", `/companies/${guestCo}/issues`, { title: "Do it", assigneeAdapterOverrides: { adapterConfig: { model: "m" } } }],
      ["post", `/companies/${guestCo}/projects`, { name: "Site", repositoryIds: [] }],
      ["patch", `/agents/${id}`, { name: "Ada", title: "Writer" }],
      ["post", `/companies/${guestCo}/skills/import`, { source: "https://github.com/a/b" }],
      ["post", `/approvals/${other}/approve`],
    ] as const) {
      expect([path, (await send(board(guest), method, path, body ?? {})).status]).toEqual([path, 204]);
    }
  });

  it("holds agents to the rule of their organization and of the person they act for", async () => {
    const create = (actor: Express.Request["actor"], companyId: string) => send(actor, "post", `/companies/${companyId}/agents`);
    expect((await create(agent(guestCo), guestCo)).status).toBe(403);
    expect((await create(agent(adminCo), adminCo)).status).toBe(204);
    expect((await create(agent(adminCo, admin), adminCo)).status).toBe(204);
    expect((await create(agent(adminCo, guest), adminCo)).status).toBe(403);
  });

  it("runs agents only for an organization an admin has joined", async () => {
    expect(await mayRunOnHost(db, adminCo)).toBe(true);
    expect(await mayRunOnHost(db, guestCo)).toBe(false);
  });

  it("stays out of the way on a single-user instance", async () => {
    configureHostExecutionPolicy({ deploymentMode: "local_trusted" });
    expect((await send(board(guest), "post", `/companies/${guestCo}/agents`)).status).toBe(204);
    expect(await mayRunOnHost(db, guestCo)).toBe(true);
    configureHostExecutionPolicy({ deploymentMode: "authenticated" });
  });
});
