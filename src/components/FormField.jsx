import { cn } from "@/lib/utils";

// Wrapping <label> keeps every control associated with its caption.
function FormField({ label, className, children }) {
  return (
    <label className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <span className="text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

export default FormField;
