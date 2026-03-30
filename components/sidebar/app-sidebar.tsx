
"use client";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem
} from "@/components/ui/sidebar";
import {
  Bell,
  Building2,
  ClipboardCheck,
  Gift,
  LayoutDashboard,
  LogOut,
  Megaphone,
  MessageCircle,
  MessageSquare,
  PocketKnife,
  Store,
  Tag,
  Users,
  Van,
  Wallet,
  Wrench
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";

// Menu items for user role (customize this array with the specific items/icons you want for users)
const userItems = [
  {
    title: "Dashboard",
    url: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Inbox",
    url: "/inbox",
    icon: MessageSquare,
  },
  {
    title: "Registration Approvals",
    url: "/approvals",
    icon: ClipboardCheck,
  },
  {
    title: "Promotions",
    url: "/promotions",
    icon: Megaphone,
  },
  {
    title: "Resturant",
    url: "/resturant",
    icon: PocketKnife,
  },
  {
    title: "Delivery/Logistic",
    url: "/logistics",
    icon: Van,
  },
  {
    title: "Stores",
    url: "/stores",
    icon: Store,
  },
  {
    title: "Categories",
    url: "/categories",
    icon: Tag,
  },
  {
    title: "User Management",
    url: "/users",
    icon: Users,
  },
  {
    title: "Wallet System",
    url: "/wallet",
    icon: Wallet,
  },
  {
    title: "Notifications",
    url: "/notifications",
    icon: Bell,
  },
  {
    title: "Feedback & Support",
    url: "/feedback",
    icon: MessageCircle,
  },
  {
    title: "Support & FAQs",
    url: "/settings/support",
    icon: MessageCircle,
  },
  {
    title: "Referral Settings",
    url: "/settings/referrals",
    icon: Gift,
  },
  {
    title: "Business Controls",
    url: "/settings/business-controls",
    icon: Building2,
  },
  {
    title: "Settings",
    url: "/settings",
    icon: Wrench,
  },
];

export function AppSidebar() {
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = async () => {
    // await dispatch(logout());
    router.push("/sign-in");
  };

  // Determine which menu items to use based on role
  const menuItems = userItems;

  return (
    <Sidebar collapsible="icon" className="bg-[#132246] text-white border-r border-[#1e293b]">
      <SidebarHeader className="bg-[#132246] border-b border-[#1e293b] p-4 group-data-[collapsible=icon]:p-2">
        <div className="flex justify-center group-data-[collapsible=icon]:hidden">
          <Image
            src="/qulible-logo.png"
            alt="Qulible Logo"
            width={120}
            height={60}
            className="w-auto h-12 object-contain"
            priority
          />
        </div>
        <div className="hidden justify-center group-data-[collapsible=icon]:flex">
          <Image
            src="/qulible-logo.png"
            alt="Qulible Logo"
            width={40}
            height={40}
            className="w-8 h-8 object-contain"
            priority
          />
        </div>
      </SidebarHeader>
      <SidebarContent className="bg-[#152242]">
        <SidebarGroup>
          <SidebarGroupContent className="gap-4">
            <SidebarMenu>
              {menuItems.map((item) => {
                // Check if the current path matches the item URL
                const isActive = pathname === item.url || (item.url !== "/dashboard" && pathname.startsWith(item.url));

                return (
                  <SidebarMenuItem key={item.title} className="relative group/item">
                    {/* Visual indicator bar on the left */}
                    {isActive && (
                      <div className="absolute left-0 top-1 bottom-1 w-1 bg-[#F4821F] rounded-r-full z-10 animate-in fade-in slide-in-from-left-1 duration-300" />
                    )}
                    <SidebarMenuButton asChild isActive={isActive} className="data-[active=true]:bg-white/10 data-[active=true]:text-white">
                      <Link href={item.url} className="flex items-center gap-2">
                        <item.icon className={isActive ? "text-[#F4821F]" : ""} />
                        <span className={isActive ? "font-bold" : ""}>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        {/* Footer Group for Logout */}
        <SidebarGroup className="mt-auto">
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <button onClick={handleLogout} type="button">
                    <LogOut />
                    <span>Logout</span>
                  </button>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
}
