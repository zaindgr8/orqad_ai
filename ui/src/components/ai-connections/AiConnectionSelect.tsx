import { useId } from "react";
import { Plus, UserRound } from "lucide-react";
import {
  aiConnectionCatalogSlug,
} from "@paperclipai/shared";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AppLogo } from "@/pages/apps/AppLogo";
import { Button } from "@/components/ui/button";
import { aiConnectionBinding, aiConnectionDisplayLabel, aiConnectionProblem, aiModelChoice, isAiConnectionCompatibleForSelection, personalAiDefault } from "./model";
import type { AiConnectionPickerProps } from "./AiConnectionPicker";
import type { AiConnectionSummary, AiModelChoice } from "./model";
import { aiRoutingModel } from "@paperclipai/shared";
import { getAdapterLabel } from "@/adapters/adapter-display-registry";
import { ANALYTICS_MASK_CLASS } from "@/lib/analytics/privacy";
import { cn } from "@/lib/utils";

function ConnectionLabel({ connection, label, wrap = false }: { connection: AiConnectionSummary; label?: string; wrap?: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <AppLogo name={connection.name} brandKey={aiConnectionCatalogSlug(connection.provider, connection.routing)} size={20} compact />
      <span className={cn(wrap ? "min-w-0 break-words whitespace-normal" : "truncate", ANALYTICS_MASK_CLASS)}>{label ?? aiConnectionDisplayLabel(connection)}</span>
    </span>
  );
}

/** The same connection control on Create agent and Harness / Runtime. */
export function AiConnectionSelect({
  requirement,
  connections,
  value,
  currentUserId,
  readOnly,
  loading,
  error,
  onRetry,
  onConnect,
  onReconnect,
  onChange,
  adapterType,
  model,
  onUseHarnessAuth,
  onUseModel,
}: AiConnectionPickerProps & { adapterType: string; model?: string; onUseModel?: (choice: AiModelChoice) => void; onUseHarnessAuth?: () => void }) {
  const selectId = useId();
  const personal = personalAiDefault(connections, requirement, currentUserId);
  const selected =
    value?.mode === "responsible_user"
      ? personal
      : connections.find(
          (c) => c.companyId === requirement.companyId && c.id === value?.connectionId && c.grantId === value?.grantId,
        );
  const compatible = connections
    .filter(
      (c) =>
        c.companyId === requirement.companyId &&
        isAiConnectionCompatibleForSelection(
          c,
          adapterType,
          model,
        ),
    )
    .sort(
      (a, b) =>
        Number(b.id === selected?.id) - Number(a.id === selected?.id) ||
        Number(Boolean(a.routing)) - Number(Boolean(b.routing)) ||
        a.name.localeCompare(b.name),
    );
  // Models added on connections this agent's harness cannot run. Choosing one
  // moves the agent to the harness that can.
  const otherModels = onUseModel
    ? connections
        .filter((c) => c.companyId === requirement.companyId && !compatible.includes(c) && c.id !== selected?.id && !aiConnectionProblem(c))
        .flatMap((c) => (c.routing?.models ?? []).flatMap((m) => {
          const choice = aiModelChoice(c, adapterType, m.id);
          return choice ? [{ key: `model:${c.id}:${m.id}`, connection: c, label: m.label ?? m.id, choice }] : [];
        }))
    : [];
  const unavailable = Boolean(
    value &&
      value.mode !== "responsible_user" &&
      !selected &&
      !loading &&
      !error,
  );
  const canUseDefault = isAiConnectionCompatibleForSelection(
    personal ?? {
      provider: requirement.provider,
      method: "api_key",
      mode: "responsible_user",
    },
    adapterType,
    model,
  );
  const incompatible =
    selected && !compatible.some((c) => c.id === selected.id);
  const change = (id: string) => {
    if (id === "connect") return onConnect();
    if (id === "harness_auth") return onUseHarnessAuth?.();
    if (id === "responsible_user" && canUseDefault)
      return onChange({
        provider: requirement.provider,
        method: personal?.method ?? "api_key",
        mode: "responsible_user",
      });
    const other = otherModels.find((item) => item.key === id);
    if (other) return onUseModel?.(other.choice);
    const connection = compatible.find((c) => c.id === id);
    if (!connection || aiConnectionProblem(connection)) return;
    const routing = connection.routing;
    // The agent's old model does not exist on this account, so take one that does.
    const choice = onUseModel && routing?.models.length
      && !routing.models.some((m) => aiRoutingModel(routing, adapterType, m.id) === model)
      ? aiModelChoice(connection, adapterType) : undefined;
    if (choice) return onUseModel?.(choice);
    onChange(aiConnectionBinding(connection));
  };
  return (
    <div className="space-y-2">
      <label className="text-xs text-muted-foreground" htmlFor={selectId}>
        Connection
      </label>
      <Select
        value={
          value?.mode === "responsible_user"
            ? "responsible_user"
            : (value?.connectionId ?? (onUseHarnessAuth ? "harness_auth" : ""))
        }
        onValueChange={change}
        disabled={readOnly || loading || Boolean(error)}
      >
        <SelectTrigger id={selectId} aria-label="Connection" title={selected ? aiConnectionDisplayLabel(selected) : undefined} className={cn("w-full", ANALYTICS_MASK_CLASS)}>
          <SelectValue
            placeholder={
              loading ? "Loading connections…" : "Choose a connection"
            }
          >
            {selected
              ? <ConnectionLabel connection={selected} label={value?.mode === "responsible_user" ? "Responsible user’s default" : undefined} />
              : value?.mode === "responsible_user"
                ? "Responsible user’s default"
                : value ? "Unavailable connection" : onUseHarnessAuth ? "Use harness sign-in" : undefined}
          </SelectValue>
        </SelectTrigger>
        <SelectContent className={ANALYTICS_MASK_CLASS}>
          {onUseHarnessAuth && <SelectItem value="harness_auth">Use harness sign-in</SelectItem>}
          {incompatible && selected && (
            <SelectItem value={selected.id} disabled>
              <ConnectionLabel connection={selected} label={`${aiConnectionDisplayLabel(selected)} · Incompatible with this harness and model`} wrap />
            </SelectItem>
          )}
          {compatible.map((c) => (
            <SelectItem
              key={c.id}
              value={c.id}
              disabled={Boolean(aiConnectionProblem(c))}
            >
              <ConnectionLabel connection={c} label={`${aiConnectionDisplayLabel(c)}${c.status !== "connected" ? " · Reconnect" : ""}`} wrap />
            </SelectItem>
          ))}
          {(canUseDefault || value?.mode === "responsible_user") && (
            <SelectItem value="responsible_user" disabled={!canUseDefault}>
              <span className="flex size-5 shrink-0 items-center justify-center"><UserRound className="size-4" /></span>
              Responsible user’s default
              {!canUseDefault && " · Incompatible with this harness and model"}
            </SelectItem>
          )}
          {otherModels.length > 0 && <SelectGroup>
            <SelectLabel>Other added models</SelectLabel>
            {otherModels.map(({ key, connection, label, choice }) => (
              <SelectItem key={key} value={key}>
                <ConnectionLabel connection={connection} label={`${label} · ${connection.name} · Runs on ${getAdapterLabel(choice.harness)}`} wrap />
              </SelectItem>
            ))}
          </SelectGroup>}
          <SelectItem value="connect">
            <span className="flex size-5 shrink-0 items-center justify-center"><Plus className="size-4" /></span>
            Connect an account…
          </SelectItem>
        </SelectContent>
      </Select>
      {!readOnly && onReconnect && !loading && !error && (
        <Button type="button" variant="outline" onClick={onReconnect}>Reconnect account</Button>
      )}
      {error && (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
          <Button type="button" variant="outline" onClick={onRetry}>
            Retry connections
          </Button>
        </div>
      )}
      {value?.mode === "responsible_user" && !personal && !loading && !error ? (
        <p role="alert" className="text-sm text-destructive">
          You have no default account for this provider.{" "}
          {!readOnly && <Button type="button" variant="link" className="h-auto p-0 text-sm" onClick={onConnect}>Connect an account</Button>}
          {readOnly ? " Connect an account or choose another connection." : " or choose another connection."}
        </p>
      ) : unavailable ? (
        <p role="alert" className="text-sm text-destructive">
          This connection is unavailable. Choose another connection.
        </p>
      ) : incompatible ? (
        <p role="alert" className="text-sm text-destructive">
          This connection does not support the selected harness. Choose a
          compatible connection.
        </p>
      ) : selected && aiConnectionProblem(selected) ? (
        <p role="alert" className="text-sm text-destructive">
          {aiConnectionProblem(selected)}
        </p>
      ) : null}
    </div>
  );
}
