import { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  BanknoteIcon,
  CalendarIcon,
  ChartColumnIcon,
  HouseIcon,
  ImageDownIcon,
  LogOutIcon,
  MoonIcon,
  PanelsTopLeftIcon,
  SettingsIcon,
  SunIcon,
} from "lucide-react";
import ConfirmDialog from "@/components/ConfirmDialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { useRole } from "../hooks/use-role";
import { POSTER_ROLES } from "../lib/roles";
import heroImg from "../assets/hero.png";
import { clearAuthSession, getStoredUser } from "../services/auth";
import { useTheme } from "../context/ThemeContext";

const menuItems = [
  { label: "Monetary Contribution", path: "/dashboard", icon: BanknoteIcon },
  { label: "Rental Rooms", path: "/dashboard/rentals", icon: HouseIcon },
  { label: "Projects", path: "/dashboard/projects", icon: PanelsTopLeftIcon },
  {
    label: "Reservations",
    path: "/dashboard/reservations",
    icon: CalendarIcon,
  },
  {
    label: "Download Poster",
    path: "/dashboard/posters",
    icon: ImageDownIcon,
    roles: POSTER_ROLES,
  },
  { label: "Reports", path: "/dashboard/reports", icon: ChartColumnIcon },
  { label: "Settings", path: "/dashboard/settings", icon: SettingsIcon },
];

function AppSidebar({ onLogout }) {
  const { pathname } = useLocation();
  const { setOpenMobile } = useSidebar();
  const user = getStoredUser();
  const { role } = useRole();
  const visibleItems = menuItems.filter(
    (item) => !item.roles || item.roles.includes(role),
  );

  const userInitials = (user?.name || "U")
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const isActive = (path) =>
    path === "/dashboard" ? pathname === path : pathname.startsWith(path);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2.5 overflow-hidden p-1 group-data-[collapsible=icon]:p-0">
          <span
            className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-white p-1 group-data-[collapsible=icon]:size-8"
            aria-hidden="true"
          >
            <img src={heroImg} alt="" className="size-full object-contain" />
          </span>
          <span className="flex flex-col leading-tight group-data-[collapsible=icon]:hidden">
            <strong className="text-base">Phoenix</strong>
            <small className="text-muted-foreground">Workspace</small>
          </span>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {visibleItems.map(({ label, path, icon: Icon }) => (
                <SidebarMenuItem key={path}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(path)}
                    tooltip={label}
                    className="h-9"
                  >
                    <NavLink
                      to={path}
                      end={path === "/dashboard"}
                      onClick={() => setOpenMobile(false)}
                    >
                      <Icon />
                      <span>{label}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <Separator />
        <div className="flex items-center gap-2.5 overflow-hidden p-1 group-data-[collapsible=icon]:p-0">
          <Avatar aria-hidden="true">
            <AvatarFallback>{userInitials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1 leading-tight group-data-[collapsible=icon]:hidden">
            <p
              className="truncate text-sm font-medium"
              title={user?.name || "User"}
            >
              {user?.name || "User"}
            </p>
            <p
              className="truncate text-xs text-muted-foreground"
              title={user?.email || "Workspace Member"}
            >
              {user?.email || "Workspace Member"}
            </p>
          </div>
        </div>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Sign out" onClick={onLogout}>
              <LogOutIcon />
              <span>Logout</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

function DashboardLayout({
  title,
  kicker = "Phoenix",
  description,
  actions,
  children,
  footerNote,
}) {
  const navigate = useNavigate();
  const { resolvedTheme, toggleTheme } = useTheme();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const confirmLogout = () => {
    clearAuthSession();
    navigate("/login", { replace: true });
  };

  return (
    // The sidebar saves its collapsed state in a cookie; each page mounts its
    // own layout, so read it back here.
    <SidebarProvider
      defaultOpen={!document.cookie.includes("sidebar_state=false")}
    >
      <AppSidebar onLogout={() => setShowLogoutConfirm(true)} />

      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b bg-background/85 px-4 backdrop-blur">
          <SidebarTrigger />
          <Separator orientation="vertical" className="mr-1 data-vertical:h-5 data-vertical:self-center" />
          <span className="truncate text-sm text-muted-foreground">
            {kicker} / <span className="text-foreground">{title}</span>
          </span>
          <span className="ml-auto hidden items-center gap-1.5 text-sm text-muted-foreground sm:flex">
            <CalendarIcon className="size-4" aria-hidden="true" />
            {new Date().toLocaleDateString("en-US", {
              weekday: "short",
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="max-sm:ml-auto"
            title={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} mode`}
            aria-label="Toggle theme"
            onClick={toggleTheme}
          >
            {resolvedTheme === "dark" ? <SunIcon /> : <MoonIcon />}
          </Button>
        </header>

        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 p-4 md:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
              {description ? (
                <p className="text-sm text-muted-foreground">{description}</p>
              ) : null}
            </div>
            {actions ? (
              <div className="flex items-center gap-2">{actions}</div>
            ) : null}
          </div>

          {children}
        </div>

        <footer className="flex flex-wrap justify-between gap-2 border-t px-4 py-3 text-xs text-muted-foreground md:px-6">
          <p>Since 2026</p>
          <p>{footerNote || `${title} workspace`}</p>
        </footer>
      </SidebarInset>

      {showLogoutConfirm ? (
        <ConfirmDialog
          title="Logout"
          description="Are you sure you want to logout from this session?"
          confirmLabel="Logout"
          onClose={() => setShowLogoutConfirm(false)}
          onConfirm={confirmLogout}
        />
      ) : null}
    </SidebarProvider>
  );
}

export default DashboardLayout;
