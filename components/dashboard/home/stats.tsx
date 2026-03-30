"use client";

import { ShoppingBagIcon, DollarSign, UsersIcon, Motorbike } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import StatisticsCard from "./card";
import { LoadingAnimation } from "@/components/ui/loading-screen";
import Promo from "./promo";
import PayoutRequest from "./payout";
import BestSelling from "./best-selling";
import PendingApprovalsWidget from "./pending-widget";

type StatItem = {
  title: string;
  value: string;
  icon: React.ReactNode;
  trend: string;
  color: string;
};

const BASE_STATS: StatItem[] = [
  { title: "Total Revenue", value: "NGN 0", icon: <DollarSign className="h-6 w-6" />, trend: "0%", color: "bg-green-500" },
  { title: "Total Restaurants", value: "0", icon: <UsersIcon className="h-6 w-6" />, trend: "0%", color: "bg-blue-500" },
  { title: "Active Orders", value: "0", icon: <ShoppingBagIcon className="h-6 w-6" />, trend: "0%", color: "bg-purple-500" },
  { title: "Platform Users", value: "0", icon: <UsersIcon className="h-6 w-6" />, trend: "0%", color: "bg-indigo-500" },
  { title: "Active Riders", value: "0", icon: <Motorbike className="h-6 w-6" />, trend: "0%", color: "bg-pink-500" },
];

const HomeStats = () => {
  const [stats, setStats] = useState<StatItem[]>(BASE_STATS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        setLoading(true);

        // 1. Fetch total revenue from delivered orders.
        const { data: revenueData, error: revenueError } = await supabase
          .from("orders")
          .select("total_amount")
          .eq("status", "delivered");
        if (revenueError) throw revenueError;

        const totalRevenue =
          revenueData?.reduce((acc, curr) => acc + (Number(curr.total_amount) || 0), 0) || 0;

        // 2. Fetch count metrics.
        const [restaurantsRes, ridersRes, usersRes, activeOrdersRes] = await Promise.all([
          supabase.from("restaurants").select("*", { count: "exact", head: true }),
          supabase.from("riders").select("*", { count: "exact", head: true }).eq("status", "active"),
          supabase.from("profiles").select("*", { count: "exact", head: true }),
          supabase
            .from("orders")
            .select("*", { count: "exact", head: true })
            .neq("status", "delivered")
            .neq("status", "cancelled"),
        ]);

        if (restaurantsRes.error) throw restaurantsRes.error;
        if (ridersRes.error) throw ridersRes.error;
        if (usersRes.error) throw usersRes.error;
        if (activeOrdersRes.error) throw activeOrdersRes.error;

        const restaurantCount = restaurantsRes.count || 0;
        const riderCount = ridersRes.count || 0;
        const userCount = usersRes.count || 0;
        const activeOrdersCount = activeOrdersRes.count || 0;

        setStats([
          { title: "Total Revenue", value: `NGN ${totalRevenue.toLocaleString()}`, icon: <DollarSign className="h-6 w-6" />, trend: "+0%", color: "bg-green-500" },
          { title: "Total Restaurants", value: restaurantCount.toString(), icon: <UsersIcon className="h-6 w-6" />, trend: "+0%", color: "bg-blue-500" },
          { title: "Active Orders", value: activeOrdersCount.toString(), icon: <ShoppingBagIcon className="h-6 w-6" />, trend: "+0%", color: "bg-purple-500" },
          { title: "Platform Users", value: userCount.toString(), icon: <UsersIcon className="h-6 w-6" />, trend: "+0%", color: "bg-indigo-500" },
          { title: "Active Riders", value: riderCount.toString(), icon: <Motorbike className="h-6 w-6" />, trend: "+0%", color: "bg-pink-500" },
        ]);
      } catch (error) {
        console.error("Error fetching stats:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="p-6 flex flex-col items-center justify-center min-h-[400px] bg-white/50 rounded-2xl border border-dashed border-gray-200 mx-6 my-6">
        <LoadingAnimation className="h-48 w-auto mb-6" />
        <p className="text-lg font-semibold text-[#1F2050] animate-pulse uppercase tracking-widest">
          Gathering Insights...
        </p>
      </div>
    );
  }

  return (
    <div>
      <Promo />
      <PendingApprovalsWidget />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
        {stats.map((data) => (
          <StatisticsCard key={data.title} title={data.title} value={data.value} icon={data.icon} color={data.color} trend={data.trend} />
        ))}
      </div>
      <PayoutRequest />
      <BestSelling />
    </div>
  );
};

export default HomeStats;
