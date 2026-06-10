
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
  LogOut,
  ShieldOff,
  UserCog,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { getAccessibleSections } from "@/lib/admin-access";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

export function AppSidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, role, permissions, signOut, refreshProfile } = useAuth();

  const handleLogout = async () => {
    await signOut();
    router.push("/");
  };

  const handleLeaveSubadmin = async () => {
    if (!user || !confirm("Leave subadmin access? You will lose access to this dashboard.")) return;

    const [{ error: permissionError }, { error: profileError }] = await Promise.all([
      supabase.from("subadmin_permissions").delete().eq("user_id", user.id),
      supabase.from("profiles").update({ role: "user" }).eq("id", user.id),
    ]);

    if (permissionError || profileError) {
      toast.error(permissionError?.message || profileError?.message || "Could not leave subadmin access");
      return;
    }

    toast.success("Subadmin access removed");
    await refreshProfile();
    router.push("/");
  };

  const menuItems = getAccessibleSections(role, permissions);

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
            {role === "admin" && (
              <SidebarMenu className="mt-3 border-t border-white/10 pt-3">
                <SidebarMenuItem className="relative group/item">
                  {pathname === "/settings/subadmins" && (
                    <div className="absolute left-0 top-1 bottom-1 w-1 bg-[#F4821F] rounded-r-full z-10 animate-in fade-in slide-in-from-left-1 duration-300" />
                  )}
                  <SidebarMenuButton asChild isActive={pathname === "/settings/subadmins"} className="data-[active=true]:bg-white/10 data-[active=true]:text-white">
                    <Link href="/settings/subadmins" className="flex items-center gap-2">
                      <UserCog className={pathname === "/settings/subadmins" ? "text-[#F4821F]" : ""} />
                      <span className={pathname === "/settings/subadmins" ? "font-bold" : ""}>Subadmins</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            )}
          </SidebarGroupContent>
        </SidebarGroup>
        {/* Footer Group for Logout */}
        <SidebarGroup className="mt-auto">
          <SidebarGroupContent>
            <SidebarMenu>
              {role === "subadmin" && (
                <SidebarMenuItem>
                  <SidebarMenuButton asChild>
                    <button onClick={handleLeaveSubadmin} type="button">
                      <ShieldOff />
                      <span>Leave Subadmin</span>
                    </button>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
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
