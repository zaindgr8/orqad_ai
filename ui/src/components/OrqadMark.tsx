import type { SVGProps } from "react";
import { cn } from "../lib/utils";

/**
 * The Orqad mark: a friendly face made of an O (the organisation). The small
 * tail turns the O into a Q for sQuad and doubles as a chat bubble.
 * Brand rules: never remove or move the tail, never change the face, no
 * gradients, shadows or outlines. Colour comes from `currentColor` so the
 * mark follows the token of whatever surface it sits on.
 */
export function OrqadMark({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" className={cn("text-primary", className)} aria-hidden="true" {...props}>
      <circle cx="28" cy="28" r="24" fill="currentColor" />
      <rect x="19.5" y="17" width="5.5" height="11" rx="2.75" className="orqad-mark-face-fill" />
      <rect x="31" y="17" width="5.5" height="11" rx="2.75" className="orqad-mark-face-fill" />
      <path d="M18 34.5q10 8.5 20 0" fill="none" strokeWidth="4.5" strokeLinecap="round" className="orqad-mark-face-stroke" />
      <circle cx="53" cy="53" r="6.5" fill="currentColor" />
    </svg>
  );
}

/**
 * A teammate face: the same smile without the tail, filled with the
 * teammate's colour. Use it for Atlas, Nova, Pixel, Echo and Penny.
 */
export function TeammateFace({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" {...props}>
      <circle cx="24" cy="24" r="24" fill="currentColor" />
      <rect x="15.5" y="13" width="5" height="10" rx="2.5" className="orqad-teammate-face-fill" />
      <rect x="27.5" y="13" width="5" height="10" rx="2.5" className="orqad-teammate-face-fill" />
      <path d="M14.5 29q9.5 8 19 0" fill="none" strokeWidth="4" strokeLinecap="round" className="orqad-teammate-face-stroke" />
    </svg>
  );
}

/** Mark + lowercase wordmark + the AI badge. Always lowercase "orqad" in the logo. */
export function OrqadLogo({ className, showBadge = true }: { className?: string; showBadge?: boolean }) {
  return (
    <span className={cn("orqad-logo", className)} aria-label="Orqad AI">
      <OrqadMark className="orqad-logo-mark" />
      <span className="orqad-logo-word" aria-hidden="true">orqad</span>
      {showBadge ? <span className="orqad-logo-badge" aria-hidden="true">AI</span> : null}
    </span>
  );
}
