import type { SVGProps } from "react";
import { cn } from "../lib/utils";
import { OrqadLogo, OrqadMark } from "./OrqadMark";

interface PaperclipLockupProps extends Omit<SVGProps<SVGSVGElement>, "children"> {
  decorative?: boolean;
  title?: string;
}

/**
 * Brand lockup used by sign-in and other product chrome. Rebranded to Orqad:
 * the export names stay so existing imports keep working.
 */
export function PaperclipLockup({ decorative = false, title = "Orqad AI", className }: PaperclipLockupProps) {
  return (
    <span
      className={cn("inline-flex items-center", className)}
      role={decorative ? undefined : "img"}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : title}
    >
      <OrqadLogo className="orqad-logo-compact" />
    </span>
  );
}

/** The mark alone. */
export function PaperclipMark({ decorative = false, title = "Orqad AI", className, ...rest }: PaperclipLockupProps) {
  return (
    <OrqadMark
      {...rest}
      className={className}
      role={decorative ? undefined : "img"}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : title}
    />
  );
}
