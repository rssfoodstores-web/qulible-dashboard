"use client";

import { useEffect, useState, use } from "react";
import { supabase } from "@/lib/supabase";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
    ChevronLeft, Megaphone, Calendar, MapPin,
    TrendingUp, MousePointer2, Users, PieChart,
    CheckCircle2, XCircle, Clock, ExternalLink, Eye
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { LoadingAnimation } from "@/components/ui/loading-screen";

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
    created_at: string | null;
    vendor: Vendor | null;
};

export default function PromotionDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const [loading, setLoading] = useState(true);
    const [promotion, setPromotion] = useState<Promotion | null>(null);

    const fetchPromotionDetails = async () => {
        setLoading(true);
        try {
            const { data: promo, error } = await supabase
                .from('promotions')
                .select('*')
                .eq('id', id)
                .single();

            if (error) throw error;
            if (!promo) {
                toast.error("Promotion not found");
                return;
            }

            // Fetch vendor info
            let vendorData = null;
            if (promo.vendor_id && promo.vendor_type) {
                const table = promo.vendor_type === 'restaurant' ? 'restaurants' : 'stores';
                const { data: vendor } = await supabase
                    .from(table)
                    .select('id, name, logo_url')
                    .eq('id', promo.vendor_id)
                    .single();
                vendorData = vendor;
            }

            setPromotion({
                ...promo,
                vendor: vendorData
            });
        } catch (error: any) {
            toast.error("Failed to load promotion: " + error.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPromotionDetails();
    }, [id]);

    const handleAction = async (status: 'active' | 'rejected' | 'cancelled') => {
        try {
            if (status === 'cancelled') {
                const { data, error } = await supabase.rpc('cancel_promotion', {
                    p_promotion_id: id,
                    p_reason: 'Cancelled by admin',
                });
                if (error) throw error;
                if (data && !data.success) throw new Error(data.message || 'Failed to cancel');
                toast.success("Promotion cancelled");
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
            fetchPromotionDetails();
        } catch (error: any) {
            toast.error("Action failed: " + error.message);
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen">
                <LoadingAnimation className="h-48 w-auto mb-6" />
                <p className="text-lg font-semibold text-[#1F2050] animate-pulse uppercase tracking-widest">
                    Loading Campaign Profile...
                </p>
            </div>
        );
    }

    if (!promotion) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen p-6">
                <h1 className="text-2xl font-bold text-gray-800 mb-4">Promotion not found</h1>
                <Link href="/promotions">
                    <Button variant="outline">Back to Promotions</Button>
                </Link>
            </div>
        );
    }

    const views = Number(promotion.views_count || 0);
    const clicks = Number(promotion.clicks_count || 0);
    const ctr = views > 0 ? ((clicks / views) * 100).toFixed(2) : '0.00';

    const getStatusBadge = (status: PromotionStatus) => {
        switch (status) {
            case 'active': return <Badge className="bg-emerald-500 hover:bg-emerald-600 px-3 py-1 rounded-full text-xs">Active</Badge>;
            case 'pending': return <Badge className="bg-amber-500 hover:bg-amber-600 px-3 py-1 rounded-full text-xs">Pending Review</Badge>;
            case 'rejected': return <Badge className="bg-red-500 hover:bg-red-600 px-3 py-1 rounded-full text-xs">Rejected</Badge>;
            case 'expired': return <Badge variant="secondary" className="px-3 py-1 rounded-full text-xs">Expired</Badge>;
            case 'cancelled': return <Badge className="bg-slate-500 hover:bg-slate-600 px-3 py-1 rounded-full text-xs">Cancelled</Badge>;
            default: return <Badge variant="outline" className="px-3 py-1 rounded-full text-xs uppercase">{status}</Badge>;
        }
    };

    return (
        <div className="w-full min-h-screen bg-[#F8FAFC] p-4 lg:p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                {/* Header Navigation */}
                <div className="flex items-center justify-between">
                    <Link href="/promotions" className="flex items-center gap-2 group text-sm text-gray-500 hover:text-[#1F2050] transition-colors">
                        <div className="p-2 bg-white rounded-xl shadow-sm border border-gray-100 group-hover:bg-gray-50 transition-all">
                            <ChevronLeft className="h-4 w-4" />
                        </div>
                        <span className="font-medium">Back to Campaigns</span>
                    </Link>
                    <div className="flex items-center gap-3">
                        {getStatusBadge(promotion.status)}
                    </div>
                </div>

                {/* Main Content Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* Left Column - Campaign Profile */}
                    <div className="lg:col-span-8 space-y-6">
                        <Card className="overflow-hidden border-none shadow-xl shadow-blue-900/5 bg-white rounded-3xl">
                            <div className="relative aspect-video w-full bg-slate-900 overflow-hidden">
                                {promotion.media_type === 'video' ? (
                                    <video src={promotion.media_url || undefined} controls className="w-full h-full" />
                                ) : (
                                    <img src={promotion.media_url || "/placeholder-vendor.png"} alt="Campaign" className="w-full h-full object-contain" />
                                )}
                                <div className="absolute top-4 left-4 flex items-center gap-3 p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20">
                                    <div className="h-10 w-10 rounded-full bg-white overflow-hidden border-2 border-white shadow-lg">
                                        <img src={promotion.vendor?.logo_url || "/placeholder-vendor.png"} alt="Vendor" className="w-full h-full object-cover" />
                                    </div>
                                    <div className="text-white">
                                        <p className="text-xs font-bold uppercase tracking-wider opacity-80">Campaign Provider</p>
                                        <p className="font-bold">{promotion.vendor?.name}</p>
                                    </div>
                                </div>
                            </div>
                            <CardContent className="p-8">
                                <div className="space-y-4">
                                    <h1 className="text-3xl font-black text-[#1F2050] tracking-tight">{promotion.title}</h1>
                                    <p className="text-gray-600 leading-relaxed text-lg">{promotion.description}</p>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-10">
                                    <div className="flex items-start gap-4 p-4 rounded-2xl bg-blue-50/50 border border-blue-100">
                                        <div className="p-2.5 bg-blue-500 rounded-xl shadow-lg shadow-blue-500/20 text-white">
                                            <Calendar className="h-5 w-5" />
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-1">Campaign Timeline</p>
                                            <p className="text-[#1F2050] font-semibold">
                                                {new Date(promotion.start_date!).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} -
                                                {new Date(promotion.end_date!).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-4 p-4 rounded-2xl bg-orange-50/50 border border-orange-100">
                                        <div className="p-2.5 bg-[#F4821F] rounded-xl shadow-lg shadow-[#F4821F]/20 text-white">
                                            <MapPin className="h-5 w-5" />
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold text-[#F4821F] uppercase tracking-widest mb-1">Target Location</p>
                                            <p className="text-[#1F2050] font-semibold">{promotion.city || "Broad (Global Reach)"}</p>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Analytics Cards */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {[
                                { label: "Total Views", value: views.toLocaleString(), icon: Eye, color: "text-blue-500", bg: "bg-blue-50" },
                                { label: "Total Clicks", value: clicks.toLocaleString(), icon: MousePointer2, color: "text-emerald-500", bg: "bg-emerald-50" },
                                { label: "Total Reach", value: Number(promotion.reach_count || 0).toLocaleString(), icon: Users, color: "text-purple-500", bg: "bg-purple-50" },
                                { label: "Average CTR", value: `${ctr}%`, icon: TrendingUp, color: "text-amber-500", bg: "bg-amber-50" },
                            ].map((stat, i) => (
                                <Card key={i} className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
                                    <CardContent className="p-5">
                                        <div className={`${stat.bg} ${stat.color} w-10 h-10 rounded-2xl flex items-center justify-center mb-3`}>
                                            <stat.icon className="h-5 w-5" />
                                        </div>
                                        <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">{stat.label}</p>
                                        <p className="text-xl font-black text-[#1F2050]">{stat.value}</p>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </div>

                    {/* Right Column - Stats & Actions */}
                    <div className="lg:col-span-4 space-y-6">
                        <Card className="border-none shadow-xl shadow-blue-900/5 bg-white rounded-3xl overflow-hidden">
                            <CardHeader className="bg-slate-50 pb-6 border-b border-gray-100">
                                <CardTitle className="text-lg font-bold text-[#1F2050] flex items-center gap-2">
                                    <PieChart className="h-5 w-5 text-gray-400" />
                                    Campaign Economics
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-6 space-y-6">
                                <div className="p-6 rounded-2xl bg-[#1F2050] text-white">
                                    <p className="text-xs font-medium text-blue-200 uppercase tracking-widest mb-1">Total Ad Budget</p>
                                    <div className="flex items-baseline gap-1">
                                        <span className="text-sm font-bold opacity-60">NGN</span>
                                        <span className="text-3xl font-black">{Number(promotion.budget || 0).toLocaleString()}</span>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div className="flex justify-between items-center py-2 border-b border-gray-50">
                                        <span className="text-sm text-gray-500">Destination</span>
                                        <span className="text-sm font-bold text-[#1F2050] uppercase tracking-wide">{promotion.destination_type}</span>
                                    </div>
                                    <div className="flex justify-between items-center py-2 border-b border-gray-50">
                                        <span className="text-sm text-gray-500">Value</span>
                                        <span className="text-sm font-bold text-[#1F2050]">{promotion.destination_value || "Vendor Home"}</span>
                                    </div>
                                    <div className="flex justify-between items-center py-2 border-b border-gray-50">
                                        <span className="text-sm text-gray-500">Created</span>
                                        <span className="text-sm font-bold text-[#1F2050]">{new Date(promotion.created_at!).toLocaleDateString()}</span>
                                    </div>
                                </div>

                                {promotion.status === 'pending' ? (
                                    <div className="space-y-3 pt-4">
                                        <Button
                                            className="w-full bg-[#1F2050] hover:bg-[#2a2c6d] h-12 rounded-2xl font-bold shadow-lg shadow-blue-900/10 text-white"
                                            onClick={() => handleAction('active')}
                                        >
                                            <CheckCircle2 className="h-5 w-5 mr-2 text-emerald-400" />
                                            Approve Campaign
                                        </Button>
                                        <Button
                                            variant="outline"
                                            className="w-full border-red-100 text-red-600 hover:bg-red-50 hover:border-red-200 h-12 rounded-2xl font-bold transition-all"
                                            onClick={() => handleAction('rejected')}
                                        >
                                            <XCircle className="h-4 w-4 mr-2" />
                                            Reject Ad Creative
                                        </Button>
                                    </div>
                                ) : promotion.status === 'active' ? (
                                    <Button
                                        variant="outline"
                                        className="w-full border-gray-200 text-gray-500 hover:bg-red-50 hover:text-red-600 hover:border-red-200 h-12 rounded-2xl font-bold transition-all mt-4"
                                        onClick={() => handleAction('cancelled')}
                                    >
                                        <Clock className="h-4 w-4 mr-2" />
                                        Suspend Campaign
                                    </Button>
                                ) : null}
                            </CardContent>
                        </Card>

                        {/* Quick Instructions */}
                        <div className="p-6 rounded-3xl bg-blue-600/5 border border-blue-600/10">
                            <h4 className="text-sm font-bold text-blue-900 mb-2">Admin Note</h4>
                            <p className="text-xs text-blue-700/70 leading-relaxed">
                                Approving this campaign will immediately publish the ad creative to the Quible mobile app for users in {promotion.city || "all regions"}.
                                Ensure the media content complies with platform guidelines.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
