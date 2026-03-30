"use client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Motorbike, CheckCircle, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import RiderList from "./rider-list";

const RiderStats = () => {
    const [stats, setStats] = useState({
        total: 0,
        active: 0,
        pending: 0,
    });
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("all");

    const fetchRiderStats = async () => {
        try {
            setLoading(true);

            const [
                { count: totalCount },
                { count: activeCount },
                { count: pendingCount }
            ] = await Promise.all([
                supabase.from('riders').select('*', { count: 'exact', head: true }),
                supabase.from('riders').select('*', { count: 'exact', head: true }).eq('status', 'active'),
                supabase.from('riders').select('*', { count: 'exact', head: true }).eq('status', 'pending')
            ]);

            setStats({
                total: totalCount || 0,
                active: activeCount || 0,
                pending: pendingCount || 0
            });
        } catch (error) {
            console.error("Error fetching rider stats:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRiderStats();
    }, []);

    const registeredDataArr = [
        {
            title: 'Total Riders',
            value: stats.total,
            icon: Motorbike,
            gradient: "from-blue-600 to-cyan-600",
            shadow: "shadow-blue-500/20",
        },
        {
            title: 'Active Fleet',
            value: stats.active,
            icon: CheckCircle,
            gradient: "from-emerald-500 to-teal-600",
            shadow: "shadow-emerald-500/20",
        },
        {
            title: 'Pending Approval',
            value: stats.pending,
            icon: Clock,
            gradient: "from-amber-500 to-orange-600",
            shadow: "shadow-amber-500/20",
        },
    ];

    return (
        <div className="flex flex-col w-full p-6 space-y-8 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-[#1F2050]">Logistics Management</h1>
                    <p className="text-gray-500 mt-1">Manage delivery riders, fleet status, and approvals.</p>
                </div>
            </div>

            <Tabs defaultValue="all" className="w-full" onValueChange={setActiveTab}>
                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    {registeredDataArr.map((card, index) => (
                        <div
                            key={index}
                            className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${card.gradient} p-6 text-white shadow-lg ${card.shadow} hover:shadow-xl transition-all duration-300 hover:-translate-y-1`}
                        >
                            <div className="absolute right-0 top-0 h-32 w-32 translate-x-8 translate-y--8 opacity-10">
                                <card.icon className="h-full w-full" />
                            </div>
                            <div className="relative z-10 flex flex-col justify-between h-full">
                                <div className="mb-4 rounded-xl bg-white/20 p-2.5 w-fit backdrop-blur-sm">
                                    <card.icon className="h-6 w-6 text-white" />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-blue-50/80 mb-1">{card.title}</p>
                                    {loading ? (
                                        <div className="h-8 w-16 bg-white/20 animate-pulse rounded col-span-2"></div>
                                    ) : (
                                        <h3 className="text-3xl font-bold tracking-tight">{card.value}</h3>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="flex items-center justify-between mb-6">
                    <TabsList className="bg-white border p-1 h-auto shadow-sm">
                        <TabsTrigger
                            value="all"
                            className="data-[state=active]:bg-[#1F2050] data-[state=active]:text-white px-4 py-2 font-medium transition-all"
                        >
                            All Riders
                        </TabsTrigger>
                        <TabsTrigger
                            value="pending"
                            className="data-[state=active]:bg-[#1F2050] data-[state=active]:text-white px-4 py-2 font-medium transition-all group"
                        >
                            Pending Review
                            {stats.pending > 0 && (
                                <span className="ml-2 inline-flex items-center justify-center bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] group-data-[state=active]:bg-white group-data-[state=active]:text-red-600">
                                    {stats.pending}
                                </span>
                            )}
                        </TabsTrigger>
                    </TabsList>
                </div>

                <TabsContent value="all" className="mt-0">
                    <RiderList key="all" onUpdate={fetchRiderStats} />
                </TabsContent>

                <TabsContent value="pending" className="mt-0">
                    <RiderList key="pending" pendingOnly onUpdate={fetchRiderStats} />
                </TabsContent>
            </Tabs>
        </div>
    );
};

export default RiderStats;
