import { useMemo, type RefObject } from "react";
import { resolveAgentAppearance, type CharacterState } from "@paperclipai/shared";
import { cn } from "@/lib/utils";
import { AgentAvatar, avatarSizeClasses, type AgentAvatarProps } from "./AgentAvatar";

export interface AgentCharacterProps extends Omit<AgentAvatarProps, "pose"> {
  state?: CharacterState;
  motion?: "auto" | "still";
  trackingRegion?: RefObject<HTMLElement | null>;
  trackingScope?: "region" | "page";
  followCursor?: boolean;
  followRotation?: boolean;
  animationGroup?: "hero" | "org-chart";
}

/**
 * Orqad: an agent is shown as its brand teammate face. A calm float plays
 * while the agent is active (never under reduced motion); the face itself
 * changes with the state (working, success, confused, sleepy).
 */
export function AgentCharacter({ agent, appearance, size = 256, state = "idle", muted = false, motion = "auto", className, label, name }: AgentCharacterProps) {
  const identity = useMemo(() => resolveAgentAppearance(appearance ?? agent?.appearance, agent?.id), [appearance, agent?.appearance, agent?.id]);
  const animate = motion === "auto" && state !== "rest" && state !== "sleepy" && !identity.customAvatarAssetId;
  return <span role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}
    className={cn("relative inline-block shrink-0", avatarSizeClasses[size], animate && "orqad-agent-float", className)}>
    <AgentAvatar agent={agent} appearance={identity} size={size < 256 ? 256 : size} name={name} pose={state} muted={muted} className="size-full" />
  </span>;
}
