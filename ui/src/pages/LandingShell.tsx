import { useEffect, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { authApi } from "@/api/auth";
import { queryKeys } from "@/lib/queryKeys";
import { Link, useLocation } from "@/lib/router";
import { ORQAD_REPO_URL } from "./LandingSections";
import { OrqadLogo, OrqadMark } from "../components/OrqadMark";
import { useSuppressConnectionBanner } from "../components/ConnectionStatusBanner";

/** Where every "open the app" button goes: the signed-in home of the user's organisation. */
export const ORQAD_APP_HOME_PATH = "/home";

/**
 * When the landing page is hosted on its own (for example on Vercel), set
 * VITE_ORQAD_APP_URL at build time to the app's public address so every
 * "open the app" button leaves the static site for the running Orqad server.
 */
export function orqadAppHref(
  appUrl: string | undefined = import.meta.env.VITE_ORQAD_APP_URL,
  path: string = ORQAD_APP_HOME_PATH,
): string | null {
  const base = appUrl?.trim().replace(/\/+$/, "");
  return base ? `${base}${path}` : null;
}

/** Where a visitor without an account starts: the sign-up form, then on to `next`. */
export function orqadSignUpPath(next: string = ORQAD_APP_HOME_PATH): string {
  return `/auth?mode=sign_up&next=${encodeURIComponent(next)}`;
}

/**
 * Whether this visitor is signed in. The separately hosted site cannot see the
 * app's session, so there everyone counts as signed out; the app's sign-in page
 * sends people who already have a session straight on.
 */
function useSignedIn(): boolean {
  const { data } = useQuery({
    queryKey: queryKeys.auth.session,
    queryFn: () => authApi.getSession(),
    enabled: orqadAppHref() === null,
    retry: false,
  });
  return !!data;
}

/** Opens the app for people who are signed in, and the sign-up form for everyone else. */
export function AppLink({ to = ORQAD_APP_HOME_PATH, ...rest }: { className?: string; to?: string; children: ReactNode }) {
  const signedIn = useSignedIn();
  return <AppPathLink to={signedIn ? to : orqadSignUpPath(to)} {...rest} />;
}

function AppPathLink({ className, to, children }: { className?: string; to: string; children: ReactNode }) {
  const external = orqadAppHref(undefined, to);
  if (external) return <a href={external} className={className}>{children}</a>;
  return <Link to={to} className={className}>{children}</Link>;
}

export const SALES_MARKETING_PATH = "/solutions/sales-marketing";

/** Header, footer and motion shared by every public page. */
export function LandingShell({ title, children }: { title: string; children: ReactNode }) {
  const { pathname, hash } = useLocation();
  const signedIn = useSignedIn();
  // On the home page the menu jumps; elsewhere it goes home first.
  const base = pathname === "/" ? "" : "/";

  // A separately hosted landing page has no Orqad server behind it, so the
  // app-wide "Connection interrupted" notice would be wrong there.
  useSuppressConnectionBanner(orqadAppHref() !== null);
  useEffect(() => {
    const previous = document.title;
    document.title = title;
    return () => {
      document.title = previous;
    };
  }, [title]);

  // Scroll reveal: sections fade up as they enter the viewport.
  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLElement>(".orqad-reveal");
    if (typeof IntersectionObserver === "undefined") {
      nodes.forEach((node) => node.classList.add("is-revealed"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.08 },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  // Arriving from another page at /#features: the page loads after the browser looked for it.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <div className="orqad-landing">
      <header className="orqad-band orqad-nav">
        <div className="orqad-wrap flex items-center justify-between gap-4">
          <Link to="/" className="orqad-nav-logo" aria-label="Orqad AI home">
            <OrqadLogo />
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main">
            <a href={`${base}#how-it-works`} className="orqad-nav-link max-md:hidden">How it works</a>
            <a href={`${base}#features`} className="orqad-nav-link max-md:hidden">Features</a>
            <Link to={SALES_MARKETING_PATH} className="orqad-nav-link max-md:hidden">Sales &amp; marketing</Link>
            <a href={`${base}#costs`} className="orqad-nav-link max-md:hidden">Costs</a>
            <a href={`${base}#questions`} className="orqad-nav-link max-md:hidden">Questions</a>
            {!signedIn && <AppPathLink to="/auth" className="orqad-nav-link whitespace-nowrap">Sign in</AppPathLink>}
            <AppLink className="orqad-button orqad-button-primary">
              {signedIn ? "Open dashboard" : "Join waitlist"}
            </AppLink>
          </nav>
        </div>
      </header>

      {children}

      <footer className="orqad-band orqad-footer">
        <div className="orqad-wrap flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-md">
            <OrqadLogo />
            <p className="mt-3 text-sm text-muted-foreground">
              Orqad (Organization + Squad): where solo AI tools become a managed workforce.
            </p>
          </div>
          <div className="flex flex-col items-start gap-3 text-sm">
            <AppLink className="font-semibold text-primary">{signedIn ? "Open dashboard" : "Join waitlist"}</AppLink>
            <Link to={SALES_MARKETING_PATH} className="font-semibold text-primary">Sales &amp; marketing team</Link>
            <a href={ORQAD_REPO_URL} className="font-semibold text-primary">Code on GitHub</a>
            <span className="flex items-center gap-2 text-muted-foreground">
              <OrqadMark className="size-4" /> Orqad AI · hire your squad
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
