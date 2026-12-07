import { resolveAgentAppearance, type AgentAppearance } from "@paperclipai/shared";
import { cn } from "@/lib/utils";
import { AgentAvatar } from "../AgentAvatar";

export interface OnboardingCharacterProps {
  appearance: AgentAppearance;
  /** Review is the first step where an agent exists; that is where it wakes. */
  awake: boolean;
  className?: string;
}

/**
 * The onboarding hero, as an Orqad teammate face: grey and dozing while the
 * agent is being specified, then in its colour, smiling, once it exists.
 */
export function OnboardingCharacter({ appearance, awake, className }: OnboardingCharacterProps) {
  const identity = resolveAgentAppearance(appearance);
  return (
    <span className={cn("relative inline-block", awake && "orqad-agent-float", className)} aria-hidden="true">
      <AgentAvatar appearance={identity} size={256} pose={awake ? "idle" : "sleepy"} muted={!awake} className="size-full" />
    </span>
  );
}
