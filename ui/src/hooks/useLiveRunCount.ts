import { useQuery } from "@tanstack/react-query";
import { heartbeatsApi } from "@/api/heartbeats";
import { isWaitingToStart } from "@/lib/agent-queue-wait";
import { queryKeys } from "@/lib/queryKeys";
import { usePublishSharedQueryData, useSharedPollingQuery } from "./useSharedPolling";

/** Runs that are working now. Kept fresh by live events, so it never polls. */
export function useLiveRunCount(companyId: string | null): number {
  const queryKey = queryKeys.liveRuns(companyId!);
  const shared = useSharedPollingQuery({
    companyId, resourceKey: "live-runs", queryKey, enabled: !!companyId, refetchInterval: false, leaderOnly: true,
  });
  const { data, dataUpdatedAt } = useQuery({
    queryKey,
    queryFn: () => heartbeatsApi.liveRunsForCompany(companyId!),
    enabled: shared.enabled,
    refetchInterval: shared.refetchInterval,
  });
  usePublishSharedQueryData(shared, data, dataUpdatedAt);
  return (data ?? []).filter(run => !isWaitingToStart(run)).length;
}
