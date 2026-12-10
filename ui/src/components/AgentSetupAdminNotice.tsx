import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog";

/** Shown in place of agent setup to people who can't run agents on this computer. */
export function AgentSetupAdminNotice({ onClose, welcome = false }: { onClose: () => void; welcome?: boolean }) {
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>{welcome ? "Your workspace is ready" : "Ask your Orqad administrator"}</DialogTitle>
        <p className="text-sm text-muted-foreground">
          Agents run on the administrator's computer, so only they can set them up. Ask them to add your first agent.
          {welcome ? " Until then, you can add tasks, projects and goals." : ""}
        </p>
        <div className="flex justify-end">
          <Button onClick={onClose}>{welcome ? "Go to dashboard" : "Close"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
