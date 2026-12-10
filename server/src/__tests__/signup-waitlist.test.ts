import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { authUsers, companies, companyMemberships, createDb, instanceUserRoles } from "@paperclipai/db";
import { eq } from "drizzle-orm";
import {
  getEmbeddedPostgresTestSupport,
  startEmbeddedPostgresTestDatabase,
} from "./helpers/embedded-postgres.js";
import { signupWaitlistService, workspaceNameFor } from "../services/signup-waitlist.js";

const embeddedPostgresSupport = await getEmbeddedPostgresTestSupport();
const describeEmbeddedPostgres = embeddedPostgresSupport.supported ? describe : describe.skip;

describe("workspaceNameFor", () => {
  it("uses the name, then the email's first part", () => {
    expect(workspaceNameFor({ name: "Ada", email: "ada@example.com" })).toBe("Ada's workspace");
    expect(workspaceNameFor({ name: " ", email: "ada@example.com" })).toBe("ada's workspace");
    expect(workspaceNameFor({})).toBe("New workspace");
  });
});

describeEmbeddedPostgres("signupWaitlistService", () => {
  let db!: ReturnType<typeof createDb>;
  let tempDb: Awaited<ReturnType<typeof startEmbeddedPostgresTestDatabase>> | null = null;

  beforeAll(async () => {
    tempDb = await startEmbeddedPostgresTestDatabase("paperclip-signup-waitlist-");
    db = createDb(tempDb.connectionString);
  }, 20_000);

  afterEach(async () => {
    await db.delete(companyMemberships);
    await db.delete(instanceUserRoles);
    await db.delete(authUsers);
  });

  afterAll(async () => {
    await tempDb?.cleanup();
  });

  async function addUser(name: string) {
    const id = `user-${randomUUID()}`;
    const now = new Date();
    await db.insert(authUsers).values({ id, name, email: `${id}@example.com`, createdAt: now, updatedAt: now });
    return id;
  }

  // Avoids provisioning a full organization: only the row the membership needs.
  function service() {
    return signupWaitlistService(db, {
      createWorkspace: async ({ name }) => {
        const [company] = await db
          .insert(companies)
          .values({ name, issuePrefix: `T${randomUUID().slice(0, 6).toUpperCase()}` })
          .returning({ id: companies.id, name: companies.name, issuePrefix: companies.issuePrefix });
        return company!;
      },
    });
  }

  it("lists only accounts with no organization and no admin role", async () => {
    const applicant = await addUser("Applicant");
    const admin = await addUser("Admin");
    await db.insert(instanceUserRoles).values({ userId: admin, role: "instance_admin" });

    const pending = await service().listPending();
    expect(pending.map((row) => row.userId)).toEqual([applicant]);
  });

  it("approves by making the applicant owner of a new organization", async () => {
    const applicant = await addUser("Ada");
    const result = await service().approve(applicant, "admin-user");

    expect(result.companyName).toBe("Ada's workspace");
    expect(result.onboardingPath).toMatch(/^\/T[A-Z0-9]+\/onboarding$/);
    expect(await service().listApproved()).toMatchObject([
      { userId: applicant, email: result.email, onboardingPath: result.onboardingPath },
    ]);
    const memberships = await db.select().from(companyMemberships).where(eq(companyMemberships.principalId, applicant));
    expect(memberships).toMatchObject([{ companyId: result.companyId, membershipRole: "owner", status: "active" }]);
    expect(await service().listPending()).toEqual([]);
  });

  it("refuses to approve or decline someone who already has access", async () => {
    const admin = await addUser("Admin");
    await db.insert(instanceUserRoles).values({ userId: admin, role: "instance_admin" });

    await expect(service().approve(admin, "admin-user")).rejects.toMatchObject({ status: 409 });
    await expect(service().decline(admin)).rejects.toMatchObject({ status: 409 });
    expect(await db.select().from(authUsers).where(eq(authUsers.id, admin))).toHaveLength(1);
  });

  it("declines by deleting the applicant's account", async () => {
    const applicant = await addUser("Spam");
    await service().decline(applicant);
    expect(await db.select().from(authUsers).where(eq(authUsers.id, applicant))).toHaveLength(0);
  });
});
