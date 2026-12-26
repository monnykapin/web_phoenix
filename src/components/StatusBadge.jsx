import { Badge } from "@/components/ui/badge";

const VARIANTS = {
  paid: "success",
  active: "success",
  ongoing: "success",
  in_progress: "success",
  completed: "success",
  complete: "success",
  settled: "success",
  pending: "warning",
  unpaid: "orange",
  overdue: "danger",
  on_hold: "danger",
  incoming: "info",
};

function statusVariant(status) {
  const key = String(status || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  return VARIANTS[key] || "secondary";
}

function StatusBadge({ status, children, ...props }) {
  return (
    <Badge variant={statusVariant(status)} {...props}>
      {children}
    </Badge>
  );
}

export default StatusBadge;
