import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { resolveCommandForLogs } from "./server-utils.js";

it.skipIf(process.platform === "win32")("resolves a relative PATH entry to an absolute command", async () => {
  const bin = await fs.mkdtemp(path.join(os.tmpdir(), "relative-path-bin-"));
  const agentCwd = await fs.mkdtemp(path.join(os.tmpdir(), "relative-path-cwd-"));
  try {
    const tool = path.join(bin, "example-agent");
    await fs.writeFile(tool, "#!/bin/sh\n", { mode: 0o755 });
    const relative = path.relative(process.cwd(), bin);
    expect(await resolveCommandForLogs("example-agent", agentCwd, { PATH: relative })).toBe(tool);
  } finally {
    await fs.rm(bin, { recursive: true, force: true });
    await fs.rm(agentCwd, { recursive: true, force: true });
  }
});
