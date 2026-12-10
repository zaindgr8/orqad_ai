import { and, desc, eq, inArray } from "drizzle-orm";
import type { Db } from "@paperclipai/db";
import { activityLog, authUsers, companies, companyMemberships, instanceUserRoles } from "@paperclipai/db";
import { conflict, notFound } from "../errors.js";
import { accessService } from "./access.js";
import { companyService } from "./companies.js";
import { logActivity } from "./activity-log.js";

/**
 * Sign-up waitlist. A person who signs up on their own lands here until an
 * instance admin approves them. There is no extra table: an applicant is any
 * account that is not an instance admin and has no active organization
 * membership. Invited people get a membership when they accept, so they never
 * wait here.
 */

export interface SignupApplication {
  userId: string;
  name: string;
  email: string;
  appliedAt: string;
}

/** Someone an admin has let in, with where their first visit should land. */
export interface ApprovedSignup {
  userId: string;
  email: string;
  companyName: string;
  approvedAt: string;
  onboardingPath: string;
}

const APPROVED_ACTION = "signup_application.approved";
const RECENT_APPROVALS = 10;

/**
 * The onboarding page of an approved applicant's own organization. It holds no
 * secret: the applicant still signs in with the password they chose.
 */
export function onboardingPathFor(issuePrefix: string): string {
  return `/${issuePrefix}/onboarding`;
}

export interface SignupWaitlistDeps {
  createWorkspace?: (input: { name: string; ownerUserId: string }) => Promise<{ id: string; name: string; issuePrefix: string }>;
}

/** The organization name an approved applicant starts with. */
export function workspaceNameFor(user: { name?: string | null; email?: string | null }): string {
  const name = user.name?.trim();
  if (name) return `${name}'s workspace`;
  const local = user.email?.split("@")[0]?.trim();
  return local ? `${local}'s workspace` : "New workspace";
}

export function signupWaitlistService(db: Db, deps: SignupWaitlistDeps = {}) {
  const access = accessService(db);
  const createWorkspace =
    deps.createWorkspace ??
    (async ({ name, ownerUserId }) => {
      const company = await companyService(db).create({ name, defaultResponsibleUserId: ownerUserId });
      return { id: company.id, name: company.name, issuePrefix: company.issuePrefix };
    });

  async function pendingUserIds(userIds: string[]): Promise<Set<string>> {
    if (userIds.length === 0) return new Set();
    const [members, admins] = await Promise.all([
      db
        .select({ principalId: companyMemberships.principalId })
        .from(companyMemberships)
        .where(
          and(
            eq(companyMemberships.principalType, "user"),
            eq(companyMemberships.status, "active"),
            inArray(companyMemberships.principalId, userIds),
          ),
        ),
      db
        .select({ userId: instanceUserRoles.userId })
        .from(instanceUserRoles)
        .where(and(eq(instanceUserRoles.role, "instance_admin"), inArray(instanceUserRoles.userId, userIds))),
    ]);
    const excluded = new Set([...members.map((row) => row.principalId), ...admins.map((row) => row.userId)]);
    return new Set(userIds.filter((id) => !excluded.has(id)));
  }

  async function loadPendingUser(userId: string) {
    const user = await db
      .select({ id: authUsers.id, name: authUsers.name, email: authUsers.email })
      .from(authUsers)
      .where(eq(authUsers.id, userId))
      .then((rows) => rows[0] ?? null);
    if (!user) throw notFound("Applicant not found");
    const pending = await pendingUserIds([userId]);
    if (!pending.has(userId)) {
      throw conflict("This account already has access, so it is not on the waitlist", {
        code: "signup_application_not_pending",
      });
    }
    return user;
  }

  return {
    async listPending(): Promise<SignupApplication[]> {
      const users = await db
        .select({ id: authUsers.id, name: authUsers.name, email: authUsers.email, createdAt: authUsers.createdAt })
        .from(authUsers)
        .orderBy(desc(authUsers.createdAt));
      const pending = await pendingUserIds(users.map((user) => user.id));
      return users
        .filter((user) => pending.has(user.id))
        .map((user) => ({
          userId: user.id,
          name: user.name,
          email: user.email,
          appliedAt: user.createdAt.toISOString(),
        }));
    },

    /** Gives the applicant their own organization, with them as owner. */
    async approve(userId: string, actorUserId: string) {
      const user = await loadPendingUser(userId);
      const company = await createWorkspace({ name: workspaceNameFor(user), ownerUserId: user.id });
      await access.ensureMembership(company.id, "user", user.id, "owner", "active");
      await access.ensureRoleDefaultGrants(company.id, user.id, "owner", actorUserId);
      await logActivity(db, {
        companyId: company.id,
        actorType: "user",
        actorId: actorUserId,
        action: APPROVED_ACTION,
        entityType: "company",
        entityId: company.id,
        details: { applicantUserId: user.id, applicantEmail: user.email, name: company.name },
      });
      return {
        userId: user.id,
        name: user.name,
        email: user.email,
        companyId: company.id,
        companyName: company.name,
        onboardingPath: onboardingPathFor(company.issuePrefix),
      };
    },

    /** The latest approvals, so an admin can share an onboarding link again. */
    async listApproved(): Promise<ApprovedSignup[]> {
      const rows = await db
        .select({
          details: activityLog.details,
          approvedAt: activityLog.createdAt,
          companyName: companies.name,
          issuePrefix: companies.issuePrefix,
        })
        .from(activityLog)
        .innerJoin(companies, eq(activityLog.companyId, companies.id))
        .where(eq(activityLog.action, APPROVED_ACTION))
        .orderBy(desc(activityLog.createdAt))
        .limit(RECENT_APPROVALS);
      return rows.map((row) => ({
        userId: String(row.details?.applicantUserId ?? ""),
        email: String(row.details?.applicantEmail ?? ""),
        companyName: row.companyName,
        approvedAt: row.approvedAt.toISOString(),
        onboardingPath: onboardingPathFor(row.issuePrefix),
      }));
    },

    /** Removes the applicant's account. Sessions and credentials go with it. */
    async decline(userId: string) {
      const user = await loadPendingUser(userId);
      await db.delete(authUsers).where(eq(authUsers.id, user.id));
      return { userId: user.id, email: user.email };
    },
  };
}
