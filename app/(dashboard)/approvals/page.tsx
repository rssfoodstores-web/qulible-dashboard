"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ResturantList from "@/components/dashboard/resturant/resturant-list";
import StoreList from "@/components/dashboard/stores/store-list";
import RiderList from "@/components/dashboard/logistics/rider-list";
import { Bike, ClipboardCheck, Store, Utensils } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function ApprovalsTabs() {
    const searchParams = useSearchParams();
    const defaultTab = searchParams.get("tab") || "restaurants";

    return (
        <div className="bg-white/40 backdrop-blur-xl rounded-[2.5rem] border border-white p-2 shadow-sm">
            <Tabs defaultValue={defaultTab} className="w-full">
                <TabsList className="grid w-full grid-cols-3 p-1.5 h-auto bg-gray-100/50 rounded-[2rem] border border-gray-100 mb-6">
                    <TabsTrigger
                        value="restaurants"
                        className="rounded-[1.5rem] py-3 data-[state=active]:bg-white data-[state=active]:text-[#1F2050] data-[state=active]:shadow-md transition-all font-bold text-gray-500"
                    >
                        <Utensils className="h-4 w-4 mr-2" />
                        Restaurants
                    </TabsTrigger>
                    <TabsTrigger
                        value="stores"
                        className="rounded-[1.5rem] py-3 data-[state=active]:bg-white data-[state=active]:text-[#1F2050] data-[state=active]:shadow-md transition-all font-bold text-gray-500"
                    >
                        <Store className="h-4 w-4 mr-2" />
                        Stores
                    </TabsTrigger>
                    <TabsTrigger
                        value="riders"
                        className="rounded-[1.5rem] py-3 data-[state=active]:bg-white data-[state=active]:text-[#1F2050] data-[state=active]:shadow-md transition-all font-bold text-gray-500"
                    >
                        <Bike className="h-4 w-4 mr-2" />
                        Riders
                    </TabsTrigger>
                </TabsList>

                <div className="px-4 pb-6">
                    <TabsContent value="restaurants" className="mt-0 animate-in fade-in slide-in-from-bottom-2 duration-500">
                        <ResturantList pendingOnly={true} />
                    </TabsContent>

                    <TabsContent value="stores" className="mt-0 animate-in fade-in slide-in-from-bottom-2 duration-500">
                        <StoreList pendingOnly={true} />
                    </TabsContent>

                    <TabsContent value="riders" className="mt-0 animate-in fade-in slide-in-from-bottom-2 duration-500">
                        <RiderList pendingOnly={true} />
                    </TabsContent>
                </div>
            </Tabs>
        </div>
    );
}

export default function ApprovalsPage() {
    return (
        <div className="w-full min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30 p-6">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header Section */}
                <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-[#1F2050] rounded-2xl shadow-lg shadow-[#1F2050]/10">
                            <ClipboardCheck className="h-6 w-6 text-white" />
                        </div>
                        <h1 className="text-3xl font-extrabold text-[#1F2050] tracking-tight">Pending Approvals</h1>
                    </div>
                    <p className="text-gray-500 max-w-2xl">
                        Review and manage all incoming applications for the Quible platform. Verify business documents and identity before granting access.
                    </p>
                </div>

                {/* Unified Approval Tabs */}
                <Suspense fallback={
                    <div className="bg-white/40 backdrop-blur-xl rounded-[2.5rem] border border-white p-8 shadow-sm flex items-center justify-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1F2050]"></div>
                    </div>
                }>
                    <ApprovalsTabs />
                </Suspense>
            </div>
        </div>
    );
}
