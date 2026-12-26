import { useState } from "react";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import FormError from "@/components/FormError";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";

function LoginForm({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      await onLogin(email.trim(), password);
    } catch (submitError) {
      setError(submitError.message || "Unable to sign in at the moment.");
    } finally {
      setLoading(false);
    }
  };

  const invalidProps = {
    "aria-invalid": error ? "true" : undefined,
    "aria-describedby": error ? "login-error" : undefined,
  };

  return (
    <Card className="w-full max-w-md py-8 [--card-spacing:--spacing(7)]">
      <CardHeader>
        <h2 className="text-2xl font-bold">Sign in</h2>
        <CardDescription>
          Use your work email and password to open the Phoenix Dashboard.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@company.com"
                {...invalidProps}
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <InputGroup>
                <InputGroupInput
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  {...invalidProps}
                  required
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    size="icon-xs"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
            </Field>

            <FormError id="login-error">{error}</FormError>

            <Button type="submit" size="lg" disabled={loading}>
              {loading ? <Spinner data-icon="inline-start" /> : null}
              {loading ? "Signing in..." : "Sign in"}
            </Button>

            <p className="text-center text-sm text-muted-foreground">
              Trouble signing in? Ask your workspace administrator to reset your
              access.
            </p>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}

export default LoginForm;
