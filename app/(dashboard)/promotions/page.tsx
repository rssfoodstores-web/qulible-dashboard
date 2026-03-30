"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from "@/components/ui/dialog";
import { supabase } from "@/lib/supabase";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    Calendar,
    CheckCircle2,
    Clock,
    Eye,
    MapPin,
    Megaphone,
    XCircle
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

type PromotionStatus = "pending" | "active" | "rejected" | "expired" | "cancelled" | string;
type VendorType = "restaurant" | "store";

type Vendor = {
    id: string;
    name: string;
    logo_url: string | null;
};

type Promotion = {
    id: string;
    vendor_id: string | null;
    vendor_type: VendorType | null;
    status: PromotionStatus;
    media_type: string | null;
    media_url: string | null;
    title: string | null;
    description: string | null;
    start_date: string | null;
    end_date: string | null;
    city: string | null;
    budget: number | null;
    destination_type: "profile" | "items" | "item" | "custom_url" | null;
    destination_value: string | null;
    views_count: number | null;
    clicks_count: number | null;
    reach_count: number | null;
    cancelled_at: string | null;
    cancel_reason: string | null;
    created_at: string | null;
    vendor: Vendor | null;
};

export default function PromotionsPage() {
    const [loading, setLoading] = useState(true);
    const [promotions, setPromotions] = useState<Promotion[]>([]);

    useEffect(() => {
        fetchPromotions();
    }, []);

    const fetchPromotions = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('promotions')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            if (!data || data.length === 0) {
                setPromotions([]);
                return;
            }

            // Resolve vendor info manually since vendor_id is polymorphic
            const restaurantIds = [...new Set(
                data
                    .filter((promo) => promo.vendor_type === 'restaurant' && promo.vendor_id)
                    .map((promo) => promo.vendor_id)
            )];
            const storeIds = [...new Set(
                data
                    .filter((promo) => promo.vendor_type === 'store' && promo.vendor_id)
                    .map((promo) => promo.vendor_id)
            )];

            const [restaurantsRes, storesRes] = await Promise.all([
                restaurantIds.length > 0
                    ? supabase.from('restaurants').select('id, name, logo_url').in('id', restaurantIds)
                    : Promise.resolve({ data: [], error: null }),
                storeIds.length > 0
                    ? supabase.from('stores').select('id, name, logo_url').in('id', storeIds)
                    : Promise.resolve({ data: [], error: null }),
            ]);
            if (restaurantsRes.error) throw restaurantsRes.error;
            if (storesRes.error) throw storesRes.error;

            const restaurants = restaurantsRes.data || [];
            const stores = storesRes.data || [];
            const vendorMap: Record<string, { name: string; logo_url: string | null }> = {};
            restaurants.forEach((r) => { vendorMap[r.id] = { name: r.name, logo_url: r.logo_url }; });
            stores.forEach((s) => { vendorMap[s.id] = { name: s.name, logo_url: s.logo_url }; });

            const enriched = data.map((p) => ({
                ...p,
                vendor: vendorMap[p.vendor_id] || null,
            }));

            setPromotions(enriched as Promotion[]);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : "Unknown error";
            toast.error("Failed to fetch promotions: " + message);
        } finally {
            setLoading(false);
        }
    };

    const handleAction = async (id: string, status: 'active' | 'rejected' | 'cancelled') => {
        try {
            if (status === 'cancelled') {
                const { data, error } = await supabase.rpc('cancel_promotion', {
                    p_promotion_id: id,
                    p_reason: 'Cancelled by admin',
                });
                if (error) throw error;
                if (data && !data.success) throw new Error(data.message || 'Failed to cancel promotion');
                toast.success("Promotion cancelled. Fees remain non-refundable.");
            } else {
                const { error } = await supabase
                    .from('promotions')
                    .update({
                        status,
                        updated_at: new Date().toISOString()
                    })
                    .eq('id', id);

                if (error) throw error;
                toast.success(`Promotion ${status === 'active' ? 'approved' : 'rejected'}`);
            }
            fetchPromotions();
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : "Unknown error";
            toast.error("Action failed: " + message);
        }
    };

    const getStatusBadge = (status: PromotionStatus) => {
        switch (status) {
            case 'active': return <Badge className="bg-green-500 hover:bg-green-600">Active</Badge>;
            case 'pending': return <Badge className="bg-amber-500 hover:bg-amber-600">Pending</Badge>;
            case 'rejected': return <Badge className="bg-red-500 hover:bg-red-600">Rejected</Badge>;
            case 'expired': return <Badge variant="secondary">Expired</Badge>;
            case 'cancelled': return <Badge className="bg-slate-500 hover:bg-slate-600">Cancelled</Badge>;
            default: return <Badge variant="outline">{status}</Badge>;
        }
    };

    const getDestinationLabel = (promo: Promotion) => {
        const destinationType = promo.destination_type || 'profile';
        if (destinationType === 'item') return 'Specific item';
        if (destinationType === 'items') return 'Products listing';
        if (destinationType === 'custom_url') return promo.destination_value || 'Custom URL';
        return 'Profile page';
    };

    const getCtr = (promo: Promotion) => {
        const views = Number(promo.views_count || 0);
        const clicks = Number(promo.clicks_count || 0);
        if (views <= 0) return '0.00';
        return ((clicks / views) * 100).toFixed(2);
    };

    const PromoList = ({ status }: { status: PromotionStatus }) => {
        const filtered = promotions.filter(p => p.status === status);

        if (filtered.length === 0) {
            return (
                <div className="flex flex-col items-center justify-center py-20 text-gray-500">
                    <Megaphone className="h-12 w-12 mb-4 opacity-20" />
                    <p>No {status} promotions found.</p>
                </div>
            );
        }

        return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filtered.map((promo) => {
                    const vendor = promo.vendor;
                    return (
                        <Card key={promo.id} className="overflow-hidden border-white/40 bg-white/60 backdrop-blur-sm shadow-sm hover:shadow-md transition-all">
                            <div className="relative aspect-video w-full overflow-hidden bg-gray-100">
                                {promo.media_type === 'video' ? (
                                    <div className="w-full h-full flex items-center justify-center bg-slate-900">
                                        <Eye className="h-10 w-10 text-white/50" />
                                        <p className="absolute bottom-2 right-2 text-white text-xs bg-black/50 px-2 py-1 rounded">VIDEO</p>
                                    </div>
                                ) : (
                                    <img
                                        src={promo.media_url || "/placeholder-vendor.png"}
                                        alt={promo.title || "Promotion media"}
                                        className="w-full h-full object-cover"
                                    />
                                )}
                                <div className="absolute top-3 right-3">
                                    {getStatusBadge(promo.status)}
                                </div>
                            </div>
                            <CardHeader className="p-4">
                                <div className="flex items-center gap-2 mb-2">
                                    <img
                                        src={vendor?.logo_url || "/placeholder-vendor.png"}
                                        className="h-6 w-6 rounded-full bg-gray-200"
                                        alt="Vendor"
                                    />
                                    <span className="text-sm font-semibold text-[#1F2050] line-clamp-1">
                                        {vendor?.name || "Unknown Vendor"}
                                    </span>
                                </div>
                                <CardTitle className="text-lg font-bold text-[#1F2050] line-clamp-1">{promo.title}</CardTitle>
                                <CardDescription className="line-clamp-2 text-sm">{promo.description}</CardDescription>
                            </CardHeader>
                            <CardContent className="px-4 pb-4 space-y-2">
                                <div className="flex items-center gap-2 text-xs text-gray-500">
                                    <Calendar className="h-3.5 w-3.5" />
                                    <span>
                                        {promo.start_date ? new Date(promo.start_date).toLocaleDateString() : "No start date"} - {promo.end_date ? new Date(promo.end_date).toLocaleDateString() : "No end date"}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2 text-xs text-gray-500">
                                    <MapPin className="h-3.5 w-3.5" />
                                    <span>{promo.city || "All Regions"}</span>
                                </div>
                                <div className="text-xs text-gray-500">
                                    <span className="font-medium">Destination:</span> {getDestinationLabel(promo)}
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-xs text-gray-500">
                                    <div>Views: {Number(promo.views_count || 0).toLocaleString()}</div>
                                    <div>Clicks: {Number(promo.clicks_count || 0).toLocaleString()}</div>
                                    <div>Reach: {Number(promo.reach_count || 0).toLocaleString()}</div>
                                    <div>CTR: {getCtr(promo)}%</div>
                                </div>
                            </CardContent>
                            <CardFooter className="p-4 border-t border-gray-100 bg-gray-50/50 flex justify-between items-center">
                                <div className="font-bold text-[#1F2050]">NGN {Number(promo.budget || 0).toLocaleString()}</div>
                                <Link href={`/promotions/${promo.id}`}>
                                    <Button variant="outline" size="sm" className="bg-white hover:bg-gray-50 text-[#1F2050] border-gray-200 rounded-xl px-4 font-bold shadow-sm transition-all group-hover:border-[#1F2050]/30">
                                        View Profile
                                    </Button>
                                </Link>
                            </CardFooter>
                        </Card>
                    );
                })}
            </div>
        );
    };

    return (
        <div className="w-full min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30 p-6">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header Section */}
                <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-[#1F2050] rounded-2xl shadow-lg shadow-[#1F2050]/10">
                            <Megaphone className="h-6 w-6 text-white" />
                        </div>
                        <h1 className="text-3xl font-extrabold text-[#1F2050] tracking-tight">Promotions & Advertising</h1>
                    </div>
                    <p className="text-gray-500 max-w-2xl">
                        Review and manage advertising campaigns from restaurants and stores. Approved ads will be featured on the Quible mobile app homepage.
                    </p>
                </div>

                {loading ? (
                    <div className="flex flex-col items-center justify-center py-20">
                        <Clock className="h-10 w-10 text-[#1F2050] animate-spin mb-4" />
                        <p className="text-[#1F2050] font-medium">Checking campaigns...</p>
                    </div>
                ) : (
                    <Tabs defaultValue="pending" className="w-full">
                        <TabsList className="bg-white/40 backdrop-blur-xl rounded-[1.5rem] border border-white p-1.5 h-auto mb-6">
                            <TabsTrigger value="pending" className="rounded-[1rem] py-2.5 px-6 data-[state=active]:bg-[#1F2050] data-[state=active]:text-white">
                                Pending
                            </TabsTrigger>
                            <TabsTrigger value="active" className="rounded-[1rem] py-2.5 px-6 data-[state=active]:bg-[#1F2050] data-[state=active]:text-white">
                                Active
                            </TabsTrigger>
                            <TabsTrigger value="rejected" className="rounded-[1rem] py-2.5 px-6 data-[state=active]:bg-[#1F2050] data-[state=active]:text-white">
                                Rejected
                            </TabsTrigger>
                            <TabsTrigger value="expired" className="rounded-[1rem] py-2.5 px-6 data-[state=active]:bg-[#1F2050] data-[state=active]:text-white">
                                Expired
                            </TabsTrigger>
                            <TabsTrigger value="cancelled" className="rounded-[1rem] py-2.5 px-6 data-[state=active]:bg-[#1F2050] data-[state=active]:text-white">
                                Cancelled
                            </TabsTrigger>
                        </TabsList>

                        <TabsContent value="pending" className="animate-in fade-in slide-in-from-bottom-2 duration-500">
                            <PromoList status="pending" />
                        </TabsContent>
                        <TabsContent value="active" className="animate-in fade-in slide-in-from-bottom-2 duration-500">
                            <PromoList status="active" />
                        </TabsContent>
                        <TabsContent value="rejected" className="animate-in fade-in slide-in-from-bottom-2 duration-500">
                            <PromoList status="rejected" />
                        </TabsContent>
                        <TabsContent value="expired" className="animate-in fade-in slide-in-from-bottom-2 duration-500">
                            <PromoList status="expired" />
                        </TabsContent>
                        <TabsContent value="cancelled" className="animate-in fade-in slide-in-from-bottom-2 duration-500">
                            <PromoList status="cancelled" />
                        </TabsContent>
                    </Tabs>
                )}
            </div>
        </div>
    );
}
