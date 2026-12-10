import { lazy, useEffect } from "react";
import { useDialogActions, useDialogState } from "../context/DialogContext";
import { useLocation, useNavigate } from "../lib/router";
import { useCanSetUpAgents } from "../hooks/useCanSetUpAgents";
import { companyPrefixFromOnboardingPath, isOnboardingPath } from "../lib/onboarding-route";
import { AgentSetupAdminNotice } from "./AgentSetupAdminNotice";
import { DeferredOverlay } from "./DeferredOverlay";

const OnboardingWizard = lazy(() => import("./OnboardingWizard").then((module) => ({ default: module.OnboardingWizard })));

/**
 * Default onboarding wizard. Conference-room chat is now the only surface left
 * behind `enableConferenceRoomChat`; onboarding stays available without that
 * experimental flag.
 */
export function OnboardingWizardVariant() {
  const { onboardingOpen, onboardingRouteDismissed } = useDialogState();
  const { closeOnboarding, setOnboardingRouteDismissed } = useDialogActions();
  const { pathname } = useLocation();
  useEffect(() => {
    setOnboardingRouteDismissed(false);
  }, [pathname, setOnboardingRouteDismissed]);
  const requested = onboardingOpen || (isOnboardingPath(pathname) && !onboardingRouteDismissed);
  const canSetUpAgents = useCanSetUpAgents(requested);
  const navigate = useNavigate();
  const prefix = companyPrefixFromOnboardingPath(pathname);
  if (requested && canSetUpAgents === false) {
    return <AgentSetupAdminNotice welcome={Boolean(prefix)} onClose={() => {
      closeOnboarding();
      setOnboardingRouteDismissed(true);
      if (isOnboardingPath(pathname)) navigate(prefix ? `/${prefix}/dashboard` : "/");
    }} />;
  }
  // Wait for the answer instead of flashing a setup they may not be able to finish.
  if (requested && canSetUpAgents === undefined) return null;
  return <DeferredOverlay requested={requested} title="Setup" onClose={() => {
    closeOnboarding();
    if (isOnboardingPath(pathname)) setOnboardingRouteDismissed(true);
  }}><OnboardingWizard /></DeferredOverlay>;
}
