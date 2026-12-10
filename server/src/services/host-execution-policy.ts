import { and, eq, inArray } from "drizzle-orm";
import type { Db } from "@paperclipai/db";
import { companyMemberships, instanceUserRoles } from "@paperclipai/db";
import type { DeploymentMode } from "@paperclipai/shared";
import { isCloudManagedInstance } from "./cloud-instance.js";

/**
 * Who may make something run on the computer that hosts Orqad.
 *
 * Agents, workspace commands and adapter sign-ins run as the operating-system
 * user that started the server, so on an instance other people can sign up to,
 * only instance admins may set them up. Two checks share this module: the
 * request guard (`middleware/host-execution-guard.ts`) refuses the setup, and
 * the run-time check below refuses the run however the agent came to exist.
 */

export const HOST_EXECUTION_DENIED_CODE = "host_execution_admin_only";
export const HOST_EXECUTION_DENIED_MESSAGE =
  "Only the Orqad administrator can set up agents and commands that run on this computer. Ask them to set this up for you.";
export const HOST_RUN_DENIED_MESSAGE =
  "This organization can't run agents on this computer yet. The Orqad administrator has to join the organization first.";

let restricted = false;

/** Called once at startup. A local, single-user instance stays unrestricted. */
export function configureHostExecutionPolicy(input: { deploymentMode: DeploymentMode }): void {
  restricted = input.deploymentMode === "authenticated" && !isCloudManagedInstance();
}

export function isHostExecutionRestricted(): boolean {
  return restricted;
}

export async function isInstanceAdminUser(db: Db, userId: string | null | undefined): Promise<boolean> {
  if (!userId) return false;
  const rows = await db
    .select({ id: instanceUserRoles.id })
    .from(instanceUserRoles)
    .where(and(eq(instanceUserRoles.userId, userId), eq(instanceUserRoles.role, "instance_admin")))
    .limit(1);
  return rows.length > 0;
}

/**
 * True when an instance admin has joined the organization. Membership takes the
 * admin's own action, so nobody else can grant their organization this.
 */
export async function hasInstanceAdminMember(db: Db, companyId: string): Promise<boolean> {
  const rows = await db
    .select({ id: companyMemberships.id })
    .from(companyMemberships)
    .innerJoin(
      instanceUserRoles,
      and(eq(instanceUserRoles.userId, companyMemberships.principalId), eq(instanceUserRoles.role, "instance_admin")),
    )
    .where(
      and(
        eq(companyMemberships.companyId, companyId),
        eq(companyMemberships.principalType, "user"),
        eq(companyMemberships.status, "active"),
        inArray(companyMemberships.membershipRole, ["owner", "admin", "operator", "member"]),
      ),
    )
    .limit(1);
  return rows.length > 0;
}

/** The run-time backstop. */
export async function mayRunOnHost(db: Db, companyId: string): Promise<boolean> {
  return !restricted || hasInstanceAdminMember(db, companyId);
}
