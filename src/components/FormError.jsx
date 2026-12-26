import { CircleAlertIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

function FormError({ children, ...props }) {
  if (!children) return null;

  return (
    <Alert variant="destructive" {...props}>
      <CircleAlertIcon />
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}

export default FormError;
