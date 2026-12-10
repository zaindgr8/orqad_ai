import { eq } from "drizzle-orm";
import type { Request, RequestHandler } from "express";
import type { Db } from "@paperclipai/db";
import { approvals, joinRequests } from "@paperclipai/db";
import { forbidden } from "../errors.js";
import { parseSkillImportSourceInput } from "../services/company-skills.js";
import {
  HOST_EXECUTION_DENIED_CODE,
  HOST_EXECUTION_DENIED_MESSAGE,
  hasInstanceAdminMember,
  isHostExecutionRestricted,
  isInstanceAdminUser,
} from "../services/host-execution-policy.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/** Paths (below /api) whose changes reach the host whatever the body says. */
const HOST_PATHS: RegExp[] = [
  // Creating, importing or reconfiguring agents.
  /^\/companies\/[^/]+\/(agents|agent-hires)$/,
  /^\/companies\/[^/]+\/built-in-agents\/[^/]+\/(provision|reset|reconcile)$/,
  /^\/companies\/[^/]+\/teams\/catalog\/[^/]+\/install$/,
  /^\/companies\/import$/,
  /^\/companies\/import\/.*\/apply$/,
  /^\/companies\/[^/]+\/imports\/apply$/,
  /^\/agents\/[^/]+\/(qualify-runner|permissions|approve|keys|claude-login|instructions-path|instructions-bundle|lifecycle\/retry)$/,
  /^\/agents\/[^/]+\/config-revisions\/[^/]+\/rollback$/,
  // Adapter checks and sign-ins start programs on the host.
  /^\/companies\/[^/]+\/adapters\//,
  /^\/companies\/[^/]+\/setup-token-login-sessions(\/|$)/,
  /^\/companies\/[^/]+\/ai-connections\/local(\/|$)/,
  /^\/adapters(\/|$)/,
  // Commands and services in a workspace.
  /^\/projects\/[^/]+\/workspaces\/[^/]+\/runtime-(services|commands)\//,
  /^\/execution-workspaces(\/|$)/,
  /^\/environments(\/|$)/,
  /^\/companies\/[^/]+\/environments(\/|$)/,
  // Local tools, devices and folders.
  /^\/companies\/[^/]+\/tools\/(stdio-templates|examples|mcp\/import-json)(\/|$)/,
  /^\/tool-connections\/[^/]+\/railway\/ssh$/,
  /^\/companies\/[^/]+\/tailscale-connections(\/|$)/,
  /^\/companies\/[^/]+\/smoke-lab(\/|$)/,
  /^\/plugins\/[^/]+\/companies\/[^/]+\/local-folders\//,
  /^\/plugins\/[^/]+\/config\/test$/,
  /^\/health\/dev-server\/restart$/,
];

/** The agent fields that cannot change what runs. Any other field is refused. */
const SAFE_AGENT_FIELDS = new Set([
  "name", "title", "icon", "appearance", "reportsTo", "capabilities", "role",
  "budgetMonthlyCents", "status", "expectedConfigurationRevision",
]);

const WORK_PATHS = /^\/(companies\/[^/]+\/)?(issues|projects|routines|workflows|cases|execution-workspaces)(\/|$)/;

/** Keys that carry a program, its arguments, its environment or a host folder. */
const HOST_KEYS = new Set([
  "adapterType", "command", "hermesCommand", "filesystemSandboxCommand",
  "provisionCommand", "runtimeProvisionCommand", "teardownCommand", "cleanupCommand",
  "args", "extraArgs", "cwd", "env", "workspaceRuntime",
]);
/** A task may pick its model. Every other adapter setting is the admin's. */
const MODEL_KEYS = new Set(["model", "modelReasoningEffort", "reasoningEffort", "effort", "thinking", "variant", "fastMode"]);
const REPO_ONLY_CWD = "/__paperclip_repo_only__";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isEmpty(value: unknown): boolean {
  return value === null || value === undefined || value === "" || value === REPO_ONLY_CWD
    || (Array.isArray(value) && value.length === 0)
    || (isRecord(value) && Object.keys(value).length === 0);
}

export function hasHostKey(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(hasHostKey);
  if (!isRecord(value)) return false;
  return Object.entries(value).some(([key, child]) =>
    (key === "adapterConfig" && isRecord(child) && Object.keys(child).some((name) => !MODEL_KEYS.has(name))) || (HOST_KEYS.has(key) && !isEmpty(child)) || hasHostKey(child));
}

function isHostSkillSource(source: unknown): boolean {
  if (typeof source !== "string" || !source.trim()) return false;
  try {
    return !/^https:\/\//i.test(parseSkillImportSourceInput(source).resolvedSource);
  } catch {
    return true;
  }
}

/** Whether this request would set up or change something that runs on the host. */
export async function reachesHost(db: Db, method: string, rawPath: string, body: unknown): Promise<boolean> {
  const path = rawPath.toLowerCase().replace(/\/+$/, "");
  if (HOST_PATHS.some((pattern) => pattern.test(path))) return true;
  const fields = isRecord(body) ? body : {};

  if (method === "PATCH" && /^\/agents\/[^/]+$/.test(path)) {
    return Object.keys(fields).some((key) => !SAFE_AGENT_FIELDS.has(key));
  }
  if (/^\/companies\/[^/]+\/skills\/import$/.test(path)) return isHostSkillSource(fields.source);
  if (/^\/companies\/[^/]+\/skill-sources(\/|$)/.test(path)) {
    return isHostSkillSource(fields.source ?? fields.url);
  }
  if (/^\/companies\/[^/]+\/approvals$/.test(path)) return fields.type === "hire_agent";
  // A hire or an agent's join request becomes an agent when it is approved.
  const approvalId = path.match(/^\/approvals\/([0-9a-f-]{36})\/(approve|resubmit)$/)?.[1];
  if (approvalId) {
    const rows = await db.select({ type: approvals.type }).from(approvals).where(eq(approvals.id, approvalId)).limit(1);
    return rows[0]?.type === "hire_agent";
  }
  const joinId = path.match(/^\/companies\/[^/]+\/join-requests\/([0-9a-f-]{36})\/approve$/)?.[1];
  if (joinId) {
    const rows = await db.select({ type: joinRequests.requestType }).from(joinRequests).where(eq(joinRequests.id, joinId)).limit(1);
    return rows[0]?.type === "agent";
  }
  return WORK_PATHS.test(path) && hasHostKey(body);
}

async function mayUseHost(db: Db, actor: Request["actor"]): Promise<boolean> {
  if (actor.type === "none") return true; // Every route refuses these itself.
  if (actor.source === "local_implicit" || actor.source === "cloud_control" || actor.isInstanceAdmin) return true;
  // An admin's narrowed key or assistant connection still acts for the admin.
  if (actor.type === "board") return isInstanceAdminUser(db, actor.userId);
  if (!actor.companyId || !(await hasInstanceAdminMember(db, actor.companyId))) return false;
  // In the admin's own organization an agent may act for a colleague. It must
  // not become their way around the rule.
  const onBehalfOf = actor.authorizingUserId ?? actor.onBehalfOfUserId;
  return !onBehalfOf || onBehalfOf === "local-board" || isInstanceAdminUser(db, onBehalfOf);
}

export function hostExecutionGuard(db: Db): RequestHandler {
  return async (req, _res, next) => {
    try {
      if (!isHostExecutionRestricted() || SAFE_METHODS.has(req.method.toUpperCase())) return next();
      if (req.actor.isInstanceAdmin || req.actor.source === "local_implicit") return next();
      if (!(await reachesHost(db, req.method.toUpperCase(), req.path, req.body)) || (await mayUseHost(db, req.actor))) {
        return next();
      }
      next(forbidden(HOST_EXECUTION_DENIED_MESSAGE, { code: HOST_EXECUTION_DENIED_CODE }));
    } catch (error) {
      next(error);
    }
  };
}
