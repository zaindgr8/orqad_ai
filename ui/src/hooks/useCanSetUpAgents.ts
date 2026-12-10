import { useQuery } from "@tanstack/react-query";
import { accessApi } from "@/api/access";
import { healthApi } from "@/api/health";
import { queryKeys } from "@/lib/queryKeys";

/**
 * Whether this person may set up agents that run on the computer hosting Orqad.
 * Undefined while unknown. The server enforces the rule (`host-execution-guard`);
 * this only avoids opening a setup flow that would end in a permission error.
 */
export function useCanSetUpAgents(enabled: boolean): boolean | undefined {
  const health = useQuery({ queryKey: queryKeys.health, queryFn: () => healthApi.get(), enabled: false });
  const limited = health.data?.deploymentMode === "authenticated" && !health.data.cloud;
  const access = useQuery({
    queryKey: queryKeys.access.currentBoardAccess,
    queryFn: () => accessApi.getCurrentBoardAccess(),
    enabled: enabled && limited,
    staleTime: 30_000,
  });
  if (!limited) return true;
  if (access.isError) return true; // The server still decides.
  return access.data ? access.data.isInstanceAdmin || access.data.source === "local_implicit" : undefined;
}
