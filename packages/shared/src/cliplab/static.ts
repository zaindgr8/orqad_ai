import type { AgentAppearance, AgentAvatarSize, AgentAvatarView, CharacterState } from "../agent-appearance.js";
import { orqadFaceSvg } from "../orqad-face.js";

/** Same geometry/face projection as the live character, without DOM or WebGL. */
export function renderAgentSvg(appearance: AgentAppearance, size: AgentAvatarSize, scale: 1 | 2, state: CharacterState = "rest", muted = false, _view: AgentAvatarView = "front"): string {
  // Orqad: every agent avatar is a brand teammate face in the agent's colour.
  return orqadFaceSvg(appearance.paletteId, size, scale, state, muted);
}
