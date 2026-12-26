import { Navigate } from "react-router-dom";
import FormError from "@/components/FormError";
import { Spinner } from "@/components/ui/spinner";
import { useRole } from "../hooks/use-role";

function RoleRoute({ roles, children }) {
  const { role, error } = useRole();

  if (error || !role) {
    return (
      <div className="flex min-h-svh items-center justify-center p-4">
        {error ? (
          <FormError>{error} Reload the page to try again.</FormError>
        ) : (
          <Spinner className="size-6" />
        )}
      </div>
    );
  }

  return roles.includes(role) ? children : <Navigate to="/dashboard" replace />;
}

export default RoleRoute;
