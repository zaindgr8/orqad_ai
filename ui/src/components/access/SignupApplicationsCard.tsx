import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, UserPlus } from "lucide-react";
import { accessApi, type ApprovedSignup, type SignupApplication } from "@/api/access";
import { QueryErrorState, useQueryView } from "@/components/QueryView";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/context/ToastContext";
import { queryKeys } from "@/lib/queryKeys";

function describeError(error: unknown): string {
  return error instanceof Error && error.message ? error.message : "Something went wrong. Try again.";
}

function onboardingLink(signup: ApprovedSignup): string {
  return signup.onboardingUrl ?? `${window.location.origin}${signup.onboardingPath}`;
}

/** One approved person: their onboarding link, ready to copy or email. */
function ApprovedRow({ signup }: { signup: ApprovedSignup }) {
  const [copied, setCopied] = useState(false);
  const { pushToast } = useToast();
  const link = onboardingLink(signup);
  const subject = "You're in: set up your Orqad squad";
  const body = `Hi,\n\nYour Orqad account is approved. Set up your squad here:\n${link}\n\nSign in with the email and password you signed up with.`;
  const mailto = `mailto:${encodeURIComponent(signup.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border px-3 py-3">
      <div className="min-w-0">
        <div className="truncate font-medium">{signup.email}</div>
        <div className="break-all text-sm text-muted-foreground select-all">{link}</div>
      </div>
      <div className="flex items-center gap-2">
        <Button asChild size="sm" variant="outline">
          <a href={mailto}>Write email</a>
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            navigator.clipboard.writeText(link).then(
              () => setCopied(true),
              () => pushToast({ title: "Could not copy", body: "Select the link and copy it instead.", tone: "error" }),
            );
          }}
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copied" : "Copy link"}
        </Button>
      </div>
    </li>
  );
}

/**
 * The sign-up waitlist. Approving gives the applicant their own organization;
 * declining deletes the account, so it asks for a second click first.
 */
export function SignupApplicationsCard() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const [confirmDeclineId, setConfirmDeclineId] = useState<string | null>(null);

  const applicationsQuery = useQuery({
    queryKey: queryKeys.access.signupApplications,
    queryFn: () => accessApi.listSignupApplications(),
  });
  const applicationsView = useQueryView(applicationsQuery);

  const approvedQuery = useQuery({
    queryKey: queryKeys.access.approvedSignups,
    queryFn: () => accessApi.listApprovedSignups(),
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.access.approvedSignups });
    await queryClient.invalidateQueries({ queryKey: queryKeys.access.signupApplications });
    await queryClient.invalidateQueries({ queryKey: ["access", "admin-users"] });
  };

  const approveMutation = useMutation({
    mutationFn: (application: SignupApplication) => accessApi.approveSignupApplication(application.userId),
    onSuccess: async (result, application) => {
      await refresh();
      pushToast({ title: `${application.name || application.email} approved`, body:
          result.emailStatus === "sent"
            ? "We emailed them their onboarding link."
            : "No email was sent. Copy their onboarding link below and share it with them.",
        tone: result.emailStatus === "sent" ? "success" : "warn",
      });
    },
    onError: (error) => pushToast({ title: "Could not approve", body: describeError(error), tone: "error" }),
  });

  const declineMutation = useMutation({
    mutationFn: (application: SignupApplication) => accessApi.declineSignupApplication(application.userId),
    onSuccess: async (_result, application) => {
      setConfirmDeclineId(null);
      await refresh();
      pushToast({ title: `${application.email} declined`, body: "Their account was removed.", tone: "success" });
    },
    onError: (error) => pushToast({ title: "Could not decline", body: describeError(error), tone: "error" }),
  });

  const applications = applicationsQuery.data ?? [];
  const busy = approveMutation.isPending || declineMutation.isPending;

  return (
    <Card className="block space-y-4 p-4" data-testid="signup-applications">
      <div className="flex items-center gap-2">
        <UserPlus className="h-4 w-4 text-muted-foreground" />
        <h2 className="text-sm font-semibold">Sign-up applications</h2>
        {applications.length > 0 && (
          <span className="rounded-full bg-primary px-2 text-xs font-medium text-primary-foreground">
            {applications.length}
          </span>
        )}
      </div>
      <p className="text-sm text-muted-foreground">
        People who signed up wait here. Approve to give them their own organization and onboarding link, or decline to remove the account.
      </p>

      {applicationsView.kind === "error" ? (
        <QueryErrorState
          error={applicationsQuery.error}
          action="load sign-up applications"
          onRetry={applicationsView.retry}
          retrying={applicationsView.isFetching}
        />
      ) : applicationsQuery.isLoading ? (
        <div className="text-sm text-muted-foreground">Loading applications…</div>
      ) : applications.length === 0 ? (
        <div className="text-sm text-muted-foreground">No one is waiting right now.</div>
      ) : (
        <ul className="space-y-2">
          {applications.map((application) => {
            const confirming = confirmDeclineId === application.userId;
            return (
              <li
                key={application.userId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border px-3 py-3"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">{application.name || application.email}</div>
                  <div className="truncate text-sm text-muted-foreground">
                    {application.email} · applied {new Date(application.appliedAt).toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {confirming ? (
                    <>
                      <span className="text-sm text-muted-foreground">Delete this account?</span>
                      <Button size="sm" variant="ghost" disabled={busy} onClick={() => setConfirmDeclineId(null)}>
                        Cancel
                      </Button>
                      <Button size="sm" variant="destructive" disabled={busy} onClick={() => declineMutation.mutate(application)}>
                        {declineMutation.isPending ? "Declining…" : "Yes, decline"}
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button size="sm" variant="outline" disabled={busy} onClick={() => setConfirmDeclineId(application.userId)}>
                        Decline
                      </Button>
                      <Button size="sm" disabled={busy} onClick={() => approveMutation.mutate(application)}>
                        {approveMutation.isPending && approveMutation.variables?.userId === application.userId ? "Approving…" : "Approve"}
                      </Button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {approvedQuery.data && approvedQuery.data.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Recently approved</h3>
          <p className="text-sm text-muted-foreground">Share the link so they can sign in and set up their squad.</p>
          <ul className="space-y-2">
            {approvedQuery.data.map((signup) => <ApprovedRow key={`${signup.userId}-${signup.approvedAt}`} signup={signup} />)}
          </ul>
        </div>
      )}
    </Card>
  );
}
