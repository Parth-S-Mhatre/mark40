import {
  Database,
  LayoutDashboard,
  Settings,
} from "lucide-react";

export const dashboardNavGroups = [
  {
    label: "Workspace",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
      { href: "/repositories", label: "Repositories", icon: Database },
    ],
  },
  {
    label: "Account",
    items: [{ href: "/settings", label: "Settings", icon: Settings }],
  },
] as const;
