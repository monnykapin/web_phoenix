import AppDialog from "@/components/AppDialog";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";

function ConfirmDialog({
  title,
  description,
  confirmLabel,
  destructive = false,
  busy = false,
  onConfirm,
  onClose,
}) {
  return (
    <AppDialog
      open
      onClose={onClose}
      busy={busy}
      title={title}
      description={description}
      className="sm:max-w-md"
    >
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={busy}
        >
          Cancel
        </Button>
        <Button
          type="button"
          variant={destructive ? "destructive" : "default"}
          onClick={onConfirm}
          disabled={busy}
        >
          {confirmLabel}
        </Button>
      </DialogFooter>
    </AppDialog>
  );
}

export default ConfirmDialog;
