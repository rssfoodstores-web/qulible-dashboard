"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { LoadingAnimation } from "@/components/ui/loading-screen";
import {
    Store,
    Clock,
    CheckCircle2,
    XCircle,
    TrendingUp,
    TrendingDown,
    Activity
} from "lucide-react";

interface Stats {
    total: number;
    pending: number;
    active: number;
    rejected: number;
}

const StoreStats = () => {
    const [stats, setStats] = useState<Stats>({
        total: 0,
        pending: 0,
        active: 0,
        rejected: 0,
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                setLoading(true);
                const countStores = async (status?: string) => {
                    let query = supabase
                        .from("stores")
                        .select("id", { count: "exact", head: true });

                    if (status) {
                        query = query.eq("status", status);
                    }

                    const { count, error } = await query;
                    if (error) throw error;
                    return count || 0;
                };

                const [total, pending, active, rejected] = await Promise.all([
                    countStores(),
                    countStores("pending"),
                    countStores("active"),
                    countStores("rejected"),
                ]);

                const newStats = {
                    total,
                    pending,
                    active,
                    rejected,
                };

                setStats(newStats);
            } catch (error) {
                console.error("Error fetching store stats:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, []);

    const cards = [
        {
            label: "Total Stores",
            value: stats.total,
            icon: Store,
            color: "text-blue-600",
            bg: "bg-blue-50",
            trend: "+12%",
            trendIcon: TrendingUp,
            trendColor: "text-emerald-500"
        },
        {
            label: "Pending Review",
            value: stats.pending,
            icon: Clock,
            color: "text-amber-600",
            bg: "bg-amber-50",
            trend: "Urgent",
            trendIcon: Activity,
            trendColor: "text-amber-500"
        },
        {
            label: "Active Stores",
            value: stats.active,
            icon: CheckCircle2,
            color: "text-emerald-600",
            bg: "bg-emerald-50",
            trend: "+5%",
            trendIcon: TrendingUp,
            trendColor: "text-emerald-500"
        },
        {
            label: "Rejected",
            value: stats.rejected,
            icon: XCircle,
            color: "text-red-600",
            bg: "bg-red-50",
            trend: "-2%",
            trendIcon: TrendingDown,
            trendColor: "text-red-400"
        },
    ];

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center p-12 bg-white/50 rounded-2xl border border-dashed border-gray-200 mb-6">
                <LoadingAnimation className="h-32 w-auto mb-4" />
                <p className="text-sm font-medium text-[#F4821F] animate-pulse uppercase tracking-widest">
                    Auditing Store Network...
                </p>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {cards.map((card, i) => (
                <div
                    key={i}
                    className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-300"
                >
                    <div className="flex justify-between items-start mb-3">
                        <div className={`p-2.5 rounded-xl ${card.bg}`}>
                            <card.icon className={`h-5 w-5 ${card.color}`} />
                        </div>
                        <div className={`flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-50 ${card.trendColor}`}>
                            <card.trendIcon className="h-3 w-3" />
                            {card.trend}
                        </div>
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-gray-400 mb-0.5">{card.label}</p>
                        <h3 className="text-2xl font-bold text-[#1F2050] tracking-tight">{card.value}</h3>
                    </div>
                </div>
            ))}
        </div>
    );
};

export default StoreStats;
