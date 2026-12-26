import { CheckIcon, MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import DashboardLayout from "../components/DashboardLayout";
import { useTheme } from "../context/ThemeContext";
import { getStoredUser } from "../services/auth";

function SettingsPage() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const user = getStoredUser();

  const themes = [
    {
      id: "light",
      label: "Light Mode",
      desc: "Bright, crisp appearance with clean contrast.",
      icon: SunIcon,
    },
    {
      id: "dark",
      label: "Dark Mode",
      desc: "Low-light dark palette that reduces eye strain.",
      icon: MoonIcon,
    },
    {
      id: "system",
      label: "System Default",
      desc: "Automatically adjusts based on your device preferences.",
      icon: MonitorIcon,
    },
  ];

  const accountRows = [
    ["User Name", user?.name || "Phoenix User"],
    ["Email", user?.email || "user@workspace.com"],
    ["Role", user?.role || "Administrator"],
    ["Application", "Phoenix Workspace v1.0.0"],
  ];

  return (
    <DashboardLayout
      title="Settings"
      kicker="Preferences"
      description="Manage your workspace appearance, theme, and account settings."
      footerNote="Workspace configuration panel"
    >
      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>
            Select your interface theme. Your preference is automatically saved
            and applied across your sessions.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-3 sm:grid-cols-3">
            {themes.map(({ id, label, desc, icon: Icon }) => {
              const isSelected = theme === id;
              return (
                <button
                  type="button"
                  key={id}
                  aria-pressed={isSelected}
                  className={cn(
                    "flex flex-col gap-2 rounded-xl border p-4 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                    isSelected && "border-primary bg-accent hover:bg-accent",
                  )}
                  onClick={() => setTheme(id)}
                >
                  <span className="flex items-center justify-between">
                    <Icon className="size-5" aria-hidden="true" />
                    {isSelected ? (
                      <CheckIcon
                        className="size-4 text-primary"
                        aria-hidden="true"
                      />
                    ) : null}
                  </span>
                  <strong>{label}</strong>
                  <span className="text-sm text-muted-foreground">{desc}</span>
                </button>
              );
            })}
          </div>
          <p className="text-sm text-muted-foreground">
            Active mode:{" "}
            <strong className="text-foreground">
              {resolvedTheme.charAt(0).toUpperCase() + resolvedTheme.slice(1)}
            </strong>{" "}
            {theme === "system" ? "(synced with system)" : "(manual preference)"}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Account & Workspace</CardTitle>
          <CardDescription>
            Current authenticated session and workspace details.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="divide-y">
            {accountRows.map(([label, value]) => (
              <div
                key={label}
                className="flex flex-wrap justify-between gap-2 py-2.5"
              >
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium break-all">{value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}

export default SettingsPage;
