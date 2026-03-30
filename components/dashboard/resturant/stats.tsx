"use client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Store, CheckCircle, Clock, Ban, TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import ResturantList from "./resturant-list";
import { LoadingAnimation } from "@/components/ui/loading-screen";

const ResturantStats = () => {
    const [stats, setStats] = useState({
        total: 0,
        active: 0,
        pending: 0,
        rejected: 0,
    });
    const [loading, setLoading] = useState(true);

    const fetchRestaurantStats = async () => {
        try {
            setLoading(true);
            const [totalRes, activeRes, pendingRes, rejectedRes] = await Promise.all([
                supabase.from("restaurants").select("*", { count: "exact", head: true }),
                supabase.from("restaurants").select("*", { count: "exact", head: true }).eq("status", "active"),
                supabase.from("restaurants").select("*", { count: "exact", head: true }).eq("status", "pending"),
                supabase.from("restaurants").select("*", { count: "exact", head: true }).eq("status", "rejected"),
            ]);

            setStats({
                total: totalRes.count || 0,
                active: activeRes.count || 0,
                pending: pendingRes.count || 0,
                rejected: rejectedRes.count || 0,
            });
        } catch (error: any) {
            if (error.name === 'AbortError' || error?.message?.includes('aborted')) return;
            console.error("Error fetching restaurant stats:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRestaurantStats();
    }, []);

    const statCards = [
        {
            label: "Total",
            value: stats.total,
            icon: Store,
            gradient: "from-blue-600 to-indigo-700",
            glow: "shadow-blue-500/20",
        },
        {
            label: "Active",
            value: stats.active,
            icon: CheckCircle,
            gradient: "from-emerald-500 to-green-600",
            glow: "shadow-emerald-500/20",
        },
        {
            label: "Pending",
            value: stats.pending,
            icon: Clock,
            gradient: "from-amber-500 to-orange-600",
            glow: "shadow-amber-500/20",
        },
        {
            label: "Rejected",
            value: stats.rejected,
            icon: Ban,
            gradient: "from-rose-500 to-red-600",
            glow: "shadow-rose-500/20",
        },
    ];

    return (
        <div className="w-full p-6 lg:p-8 max-w-[1400px] mx-auto">
            {/* Header */}
            <div className="mb-8">
                <div className="flex items-center gap-3 mb-1">
                    <div className="p-2 bg-[#1F2050] rounded-xl">
                        <Store className="h-5 w-5 text-white" />
                    </div>
                    <h1 className="text-2xl lg:text-3xl font-extrabold text-[#1F2050] tracking-tight">
                        Restaurant Management
                    </h1>
                </div>
                <p className="text-sm text-gray-500 ml-12">
                    Review applications, manage listings, and monitor restaurant performance.
                </p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {statCards.map((card) => (
                    <div
                        key={card.label}
                        className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${card.gradient} p-5 text-white shadow-lg ${card.glow} hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5`}
                    >
                        <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -translate-y-6 translate-x-6" />
                        <div className="absolute bottom-0 left-0 w-12 h-12 bg-white/5 rounded-full translate-y-4 -translate-x-4" />
                        <div className="relative z-10">
                            <card.icon className="h-5 w-5 mb-3 opacity-80" />
                            {loading ? (
                                <LoadingAnimation className="h-9 w-9 text-white/50" />
                            ) : (
                                <p className="text-3xl font-extrabold tracking-tight">{card.value}</p>
                            )}
                            <p className="text-xs font-medium mt-1 opacity-80">{card.label}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Tabs */}
            <Tabs defaultValue="all" className="w-full">
                <TabsList className="bg-white border border-gray-200 rounded-xl p-1 h-auto shadow-sm mb-6">
                    <TabsTrigger
                        value="all"
                        className="rounded-lg px-6 py-2.5 text-sm font-semibold data-[state=active]:bg-[#1F2050] data-[state=active]:text-white transition-all duration-200"
                    >
                        <Store className="h-4 w-4 mr-2" />
                        All Restaurants
                    </TabsTrigger>
                    <TabsTrigger
                        value="pending"
                        className="rounded-lg px-6 py-2.5 text-sm font-semibold data-[state=active]:bg-amber-500 data-[state=active]:text-white transition-all duration-200 relative"
                    >
                        <Clock className="h-4 w-4 mr-2" />
                        Pending Review
                        {stats.pending > 0 && (
                            <span className="ml-2 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-bold bg-red-500 text-white rounded-full animate-pulse">
                                {stats.pending}
                            </span>
                        )}
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="all" className="mt-0">
                    <ResturantList key="all" onUpdate={fetchRestaurantStats} />
                </TabsContent>

                <TabsContent value="pending" className="mt-0">
                    <ResturantList key="pending" pendingOnly onUpdate={fetchRestaurantStats} />
                </TabsContent>
            </Tabs>
        </div>
    );
};

export default ResturantStats;