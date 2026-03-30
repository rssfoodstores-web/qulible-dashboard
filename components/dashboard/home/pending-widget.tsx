"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Store, Motorbike, ArrowRight } from "lucide-react";
import Link from "next/link";

export default function PendingApprovalsWidget() {
    const [counts, setCounts] = useState({ restaurants: 0, riders: 0, stores: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchPendingCounts() {
            try {
                const [resRest, resRider, resStore] = await Promise.all([
                    supabase.from("restaurants").select("*", { count: "exact", head: true }).eq("status", "pending"),
                    supabase.from("riders").select("*", { count: "exact", head: true }).eq("status", "pending"),
                    supabase.from("stores").select("*", { count: "exact", head: true }).eq("status", "pending")
                ]);

                setCounts({
                    restaurants: resRest.count || 0,
                    riders: resRider.count || 0,
                    stores: resStore.count || 0
                });
            } catch (error) {
                console.error("Error fetching pending counts:", error);
            } finally {
                setLoading(false);
            }
        }

        fetchPendingCounts();
    }, []);

    if (loading) return null;
    if (counts.restaurants === 0 && counts.riders === 0 && counts.stores === 0) return null;

    return (
        <Card className="mx-6 mb-6 border-yellow-200 bg-yellow-50/30">
            <CardHeader className="pb-2">
                <CardTitle className="text-lg font-bold text-yellow-800 flex items-center gap-2">
                    <Badge variant="outline" className="bg-yellow-100 border-yellow-300 text-yellow-800">Action Required</Badge>
                    Pending Approvals
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {counts.restaurants > 0 && (
                        <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-yellow-100 shadow-sm">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-yellow-100 rounded-full">
                                    <Store className="h-5 w-5 text-yellow-700" />
                                </div>
                                <div>
                                    <p className="font-bold text-[#1F2050] text-lg">{counts.restaurants}</p>
                                    <p className="text-sm text-gray-500">Restaurants</p>
                                </div>
                            </div>
                            <Button asChild variant="ghost" size="sm" className="text-yellow-700 hover:bg-yellow-50">
                                <Link href="/approvals?tab=restaurants">
                                    <ArrowRight className="h-4 w-4" />
                                </Link>
                            </Button>
                        </div>
                    )}

                    {counts.stores > 0 && (
                        <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-yellow-100 shadow-sm">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-yellow-100 rounded-full">
                                    <Store className="h-5 w-5 text-yellow-700" />
                                </div>
                                <div>
                                    <p className="font-bold text-[#1F2050] text-lg">{counts.stores}</p>
                                    <p className="text-sm text-gray-500">Stores</p>
                                </div>
                            </div>
                            <Button asChild variant="ghost" size="sm" className="text-yellow-700 hover:bg-yellow-50">
                                <Link href="/approvals?tab=stores">
                                    <ArrowRight className="h-4 w-4" />
                                </Link>
                            </Button>
                        </div>
                    )}

                    {counts.riders > 0 && (
                        <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-yellow-100 shadow-sm">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-yellow-100 rounded-full">
                                    <Motorbike className="h-5 w-5 text-yellow-700" />
                                </div>
                                <div>
                                    <p className="font-bold text-[#1F2050] text-lg">{counts.riders}</p>
                                    <p className="text-sm text-gray-500">Riders</p>
                                </div>
                            </div>
                            <Button asChild variant="ghost" size="sm" className="text-yellow-700 hover:bg-yellow-50">
                                <Link href="/approvals?tab=riders">
                                    <ArrowRight className="h-4 w-4" />
                                </Link>
                            </Button>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
