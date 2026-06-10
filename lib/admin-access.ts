import {
  BarChart3,
  Bell,
  Building2,
  ClipboardCheck,
  Gift,
  LayoutDashboard,
  LucideIcon,
  Megaphone,
  MessageCircle,
  MessageSquare,
  PocketKnife,
  Store,
  Tag,
  Users,
  Van,
  Wallet,
  Wrench,
} from "lucide-react";

export type AdminRole = "admin" | "subadmin" | "rider" | "restaurant" | "store" | "user" | null;

export type DashboardSection =
  | "dashboard"
  | "analytics"
  | "inbox"
  | "approvals"
  | "promotions"
  | "restaurants"
  | "logistics"
  | "stores"
  | "categories"
  | "users"
  | "wallet"
  | "notifications"
  | "feedback"
  | "support_settings"
  | "referral_settings"
  | "business_controls"
  | "settings";

export type DashboardNavItem = {
  section: DashboardSection;
  title: string;
  url: string;
  icon: LucideIcon;
  description: string;
};

export const dashboardSections: DashboardNavItem[] = [
  { section: "dashboard", title: "Dashboard", url: "/dashboard", icon: LayoutDashboard, description: "Main dashboard overview" },
  { section: "analytics", title: "Analytics", url: "/analytics", icon: BarChart3, description: "Platform analytics and insights" },
  { section: "inbox", title: "Inbox", url: "/inbox", icon: MessageSquare, description: "Customer and order conversations" },
  { section: "approvals", title: "Registration Approvals", url: "/approvals", icon: ClipboardCheck, description: "Approve or reject business applications" },
  { section: "promotions", title: "Promotions", url: "/promotions", icon: Megaphone, description: "Promotion reviews and campaign controls" },
  { section: "restaurants", title: "Resturant", url: "/resturant", icon: PocketKnife, description: "Restaurant management and profiles" },
  { section: "logistics", title: "Delivery/Logistic", url: "/logistics", icon: Van, description: "Rider and logistics management" },
  { section: "stores", title: "Stores", url: "/stores", icon: Store, description: "Store management and profiles" },
  { section: "categories", title: "Categories", url: "/categories", icon: Tag, description: "Restaurant and store categories" },
  { section: "users", title: "User Management", url: "/users", icon: Users, description: "User profiles and role management" },
  { section: "wallet", title: "Wallet System", url: "/wallet", icon: Wallet, description: "Platform wallet and transactions" },
  { section: "notifications", title: "Notifications", url: "/notifications", icon: Bell, description: "Send and review notifications" },
  { section: "feedback", title: "Feedback & Support", url: "/feedback", icon: MessageCircle, description: "Feedback and support inbox" },
  { section: "support_settings", title: "Support & FAQs", url: "/settings/support", icon: MessageCircle, description: "FAQ and support settings" },
  { section: "referral_settings", title: "Referral Settings", url: "/settings/referrals", icon: Gift, description: "Referral reward controls" },
  { section: "business_controls", title: "Business Controls", url: "/settings/business-controls", icon: Building2, description: "Business creation controls" },
  { section: "settings", title: "Settings", url: "/settings", icon: Wrench, description: "General dashboard settings" },
];

const settingsSubroutes: Record<string, DashboardSection> = {
  "/settings/support": "support_settings",
  "/settings/referrals": "referral_settings",
  "/settings/business-controls": "business_controls",
};

export function getSectionForPath(pathname: string): DashboardSection {
  const cleanPath = pathname.split("?")[0] || "/dashboard";

  const settingsMatch = Object.entries(settingsSubroutes).find(([path]) => cleanPath.startsWith(path));
  if (settingsMatch) return settingsMatch[1];

  if (cleanPath.startsWith("/analytics")) return "analytics";
  if (cleanPath.startsWith("/inbox")) return "inbox";
  if (cleanPath.startsWith("/approvals")) return "approvals";
  if (cleanPath.startsWith("/promotions")) return "promotions";
  if (cleanPath.startsWith("/resturant")) return "restaurants";
  if (cleanPath.startsWith("/logistics")) return "logistics";
  if (cleanPath.startsWith("/stores")) return "stores";
  if (cleanPath.startsWith("/categories")) return "categories";
  if (cleanPath.startsWith("/users")) return "users";
  if (cleanPath.startsWith("/wallet")) return "wallet";
  if (cleanPath.startsWith("/notifications")) return "notifications";
  if (cleanPath.startsWith("/feedback")) return "feedback";
  if (cleanPath.startsWith("/settings")) return "settings";
  return "dashboard";
}

export function canAccessSection(role: AdminRole, permissions: DashboardSection[], section: DashboardSection) {
  if (role === "admin") return true;
  if (role !== "subadmin") return false;
  return permissions.includes(section);
}

export function getAccessibleSections(role: AdminRole, permissions: DashboardSection[]) {
  if (role === "admin") return dashboardSections;
  if (role !== "subadmin") return [];
  return dashboardSections.filter((item) => permissions.includes(item.section));
}

export function getDefaultDashboardPath(role: AdminRole, permissions: DashboardSection[]) {
  return getAccessibleSections(role, permissions)[0]?.url || "/";
}
