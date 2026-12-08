import type { ReactNode } from "react";
import { cn } from "../lib/utils";

/**
 * Where the Orqad logo goes: the public landing page. Set VITE_ORQAD_SITE_URL
 * at build time when the landing page is hosted on its own domain; without it
 * the logo opens this server's own landing page at "/".
 */
export function orqadSiteHref(siteUrl: string | undefined): string {
  const base = siteUrl?.trim().replace(/\/+$/, "");
  return base ? `${base}/` : "/";
}

/** Wraps the Orqad logo in a link to the landing page. */
export function OrqadSiteLink({ className, children, label = "Orqad home page" }: { className?: string; children: ReactNode; label?: string }) {
  return (
    <a href={orqadSiteHref(import.meta.env.VITE_ORQAD_SITE_URL)} aria-label={label} title={label} className={cn("inline-flex shrink-0 items-center rounded-md focus-visible:ring-2 focus-visible:ring-ring", className)}>
      {children}
    </a>
  );
}
