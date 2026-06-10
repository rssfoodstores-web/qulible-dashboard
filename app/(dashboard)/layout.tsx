"use client";

import { DashboardHeader } from "@/components/header/dashboard-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/sidebar/app-sidebar";

import { useAuth } from "@/hooks/use-auth";
import { canAccessSection, getDefaultDashboardPath, getSectionForPath } from "@/lib/admin-access";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { user, role, permissions, loading, refreshProfile } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;

    if (!user || (role !== "admin" && role !== "subadmin")) {
      router.push("/");
      return;
    }

    if (pathname.startsWith("/settings/subadmins") && role !== "admin") {
      router.push(getDefaultDashboardPath(role, permissions));
      return;
    }

    const section = getSectionForPath(pathname);
    if (!canAccessSection(role, permissions, section)) {
      router.push(getDefaultDashboardPath(role, permissions));
    }
  }, [user, role, permissions, loading, router, pathname]);

  useEffect(() => {
    if (!user) return;

    const refreshOnFocus = () => {
      if (document.visibilityState === "visible") {
        void refreshProfile();
      }
    };

    const intervalId = window.setInterval(() => {
      void refreshProfile();
    }, 30000);

    document.addEventListener("visibilitychange", refreshOnFocus);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", refreshOnFocus);
    };
  }, [refreshProfile, user]);

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[#132246] text-white">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
      </div>
    );
  }

  if (!user || (role !== "admin" && role !== "subadmin")) {
    return null;
  }

  if (role === "subadmin") {
    const section = getSectionForPath(pathname);
    if (!canAccessSection(role, permissions, section)) return null;
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <AppSidebar />

        {/* Main Content Area */}
        <SidebarInset className="flex flex-col flex-1">
          <DashboardHeader />

          {/* Main Content */}
          <main>
            {children}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
