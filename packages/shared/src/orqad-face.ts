import type { AgentPaletteId, CharacterState } from "./agent-appearance.js";
import { AGENT_PALETTE_IDS } from "./agent-appearance.js";

/**
 * Orqad teammate faces: the brand's round smiling face (the logo mark without
 * its tail), filled with one of the five teammate colours. Every agent avatar
 * is drawn from this, on the server (PNG) and in the browser (inline SVG).
 */
export const ORQAD_FACE_TONES = {
  violet: { fill: "#5B3DF5", feature: "#FFFFFF" },
  coral: { fill: "#FF7B5C", feature: "#1B1A2E" },
  sky: { fill: "#5AB8FF", feature: "#1B1A2E" },
  mint: { fill: "#4FD8A0", feature: "#1B1A2E" },
  sunny: { fill: "#FFC94A", feature: "#1B1A2E" },
} as const;
export type OrqadFaceTone = keyof typeof ORQAD_FACE_TONES;
const TONE_ORDER: OrqadFaceTone[] = ["violet", "coral", "sky", "mint", "sunny"];
const MUTED = { fill: "#D9D4E6", feature: "#6B6880" } as const;

/** Stable tone for a saved palette, so an agent keeps its colour everywhere. */
export function orqadToneForPalette(paletteId: AgentPaletteId): OrqadFaceTone {
  const index = (AGENT_PALETTE_IDS as readonly string[]).indexOf(paletteId);
  return TONE_ORDER[(index < 0 ? 0 : index) % TONE_ORDER.length];
}

function features(state: CharacterState, color: string): string {
  const eye = (x: number) => `<rect x="${x}" y="13" width="5" height="10" rx="2.5" fill="${color}"/>`;
  const closedEye = (x: number) => `<path d="M${x - 0.5} 19q3 3 6 0" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round"/>`;
  const smile = `<path d="M14.5 29q9.5 8 19 0" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`;
  switch (state) {
    case "success":
      return `${eye(15.5)}${eye(27.5)}<path d="M14 28h20q-1.5 9-10 9t-10-9z" fill="${color}"/>`;
    case "confused":
      return `${eye(15.5)}${eye(27.5)}<path d="M15 32q3-3 6 0t6 0t6 0" fill="none" stroke="${color}" stroke-width="3.4" stroke-linecap="round"/>`;
    case "sleepy":
      return `${closedEye(15.5)}${closedEye(27.5)}<path d="M19 31q5 3 10 0" fill="none" stroke="${color}" stroke-width="3.4" stroke-linecap="round"/>`;
    case "thinking":
      return `<rect x="16.5" y="11" width="5" height="10" rx="2.5" fill="${color}"/><rect x="28.5" y="11" width="5" height="10" rx="2.5" fill="${color}"/><path d="M19 31h10" stroke="${color}" stroke-width="3.6" stroke-linecap="round"/>`;
    default:
      return `${eye(15.5)}${eye(27.5)}${smile}`;
  }
}

export function orqadFaceSvg(paletteId: AgentPaletteId, size: number, scale: 1 | 2 = 1, state: CharacterState = "idle", muted = false): string {
  const tone = muted ? MUTED : ORQAD_FACE_TONES[orqadToneForPalette(paletteId)];
  const px = size * scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 48 48"><circle cx="24" cy="24" r="24" fill="${tone.fill}"/>${features(state, tone.feature)}</svg>`;
}
