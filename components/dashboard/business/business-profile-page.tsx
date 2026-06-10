"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingAnimation } from "@/components/ui/loading-screen";
import { supabase } from "@/lib/supabase";
import {
    AlertTriangle,
    ArrowLeft,
    Bike,
    ExternalLink,
    FileText,
    MapPin,
    Phone,
    ReceiptText,
    Star,
    Store,
    TrendingUp,
    User,
    Wallet,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type BusinessType = "restaurant" | "store" | "rider";

type ProfileRow = {
    id: string;
    first_name: string | null;
    last_name: string | null;
    phone_number: string | null;
    profile_picture_url: string | null;
    role: string | null;
    state: string | null;
    town: string | null;
    address: string | null;
    created_at: string | null;
};

type BusinessRow = {
    id: string;
    owner_id?: string | null;
    user_id?: string | null;
    name?: string | null;
    status: string | null;
    created_at: string | null;
    address?: string | null;
    home_address?: string | null;
    phone_number?: string | null;
    contact_phone?: string | null;
    category?: string | null;
    cuisine_type?: string | null;
    short_description?: string | null;
    detailed_description?: string | null;
    business_registration_number?: string | null;
    business_license_url?: string | null;
    owner_identification_url?: string | null;
    logo_url?: string | null;
    restaurant_picture_url?: string | null;
    cover_photo_url?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    is_open?: boolean | null;
    vehicle_type?: string | null;
    vehicle_brand?: string | null;
    vehicle_plate?: string | null;
    license_number?: string | null;
    license_expiry?: string | null;
    rider_photo?: string | null;
    documents?: Record<string, unknown> | null;
    is_online?: boolean | null;
    average_rating?: number | string | null;
    total_jobs?: number | null;
    review_count?: number | null;
};

type OrderRow = {
    id: string;
    status: string | null;
    total_amount: number | string | null;
    delivery_fee: number | string | null;
    created_at: string | null;
    updated_at: string | null;
    user_id: string | null;
    rider_id: string | null;
};

type WalletRow = {
    id: string;
    user_id: string | null;
    restaurant_id: string | null;
    store_id: string | null;
    type: string | null;
    balance: number | string | null;
    created_at: string | null;
    updated_at: string | null;
};

type TransactionRow = {
    id: string;
    wallet_id: string;
    amount: number | string | null;
    type: string | null;
    description: string | null;
    reference: string | null;
    created_at: string | null;
};

type PromotionRow = {
    id: string;
    title: string | null;
    status: string | null;
    budget: number | string | null;
    views_count: number | string | null;
    clicks_count: number | string | null;
    reach_count: number | string | null;
    created_at: string | null;
};

type ReviewRow = {
    id: string;
    restaurant_rating: number | null;
    restaurant_comment: string | null;
    created_at: string | null;
};

type RiderRequestRow = {
    id: string;
    status: string | null;
    offered_price: number | string | null;
    bid_price: number | string | null;
    request_type: string | null;
    created_at: string | null;
};

type BidRow = {
    id: string;
    status: string | null;
    amount: number | string | null;
    created_at: string | null;
    order_id?: string | null;
    request_id?: string | null;
};

type BusinessProfileData = {
    business: BusinessRow;
    owner: ProfileRow | null;
    wallets: WalletRow[];
    transactions: TransactionRow[];
    orders: OrderRow[];
    promotions: PromotionRow[];
    reviews: ReviewRow[];
    riderRequests: RiderRequestRow[];
    riderOrderBids: BidRow[];
    deliveryBids: BidRow[];
};

const moneyFormatter = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
});
const numberFormatter = new Intl.NumberFormat("en-NG");
const activeOrderStatuses = new Set(["received", "preparing", "ready", "with_rider", "out_for_delivery"]);

const toNumber = (value: number | string | null | undefined) => {
    const parsed = Number(value ?? 0);
    return Number.isFinite(parsed) ? parsed : 0;
};

const formatMoney = (value: number) => moneyFormatter.format(value);
const formatNumber = (value: number) => numberFormatter.format(Math.round(value));
const formatDate = (value: string | null | undefined) => {
    if (!value) return "Not recorded";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Not recorded";
    return date.toLocaleDateString("en-NG", { month: "short", day: "numeric", year: "numeric" });
};
const formatStatus = (status: string | null | undefined) => (status || "unknown").replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase());

function statusClass(status: string | null | undefined) {
    switch (status) {
        case "active":
        case "delivered":
        case "accepted":
        case "completed":
            return "bg-emerald-100 text-emerald-700 border-emerald-200";
        case "pending":
        case "received":
        case "preparing":
        case "ready":
            return "bg-amber-100 text-amber-700 border-amber-200";
        case "cancelled":
        case "rejected":
        case "suspended":
            return "bg-red-100 text-red-700 border-red-200";
        default:
            return "bg-gray-100 text-gray-600 border-gray-200";
    }
}

function getBusinessConfig(type: BusinessType) {
    if (type === "restaurant") {
        return {
            table: "restaurants",
            ownerField: "owner_id",
            orderField: "restaurant_id",
            walletField: "restaurant_id",
            promoType: "restaurant",
            title: "Restaurant Profile",
            pluralPath: "/resturant",
            icon: Store,
        };
    }
    if (type === "store") {
        return {
            table: "stores",
            ownerField: "owner_id",
            orderField: "store_id",
            walletField: "store_id",
            promoType: "store",
            title: "Store Profile",
            pluralPath: "/stores",
            icon: Store,
        };
    }
    return {
        table: "riders",
        ownerField: "user_id",
        orderField: "rider_id",
        walletField: "user_id",
        promoType: null,
        title: "Rider Profile",
        pluralPath: "/logistics",
        icon: Bike,
    };
}

async function fetchBusinessProfile(type: BusinessType, id: string): Promise<BusinessProfileData> {
    const config = getBusinessConfig(type);
    const { data: business, error: businessError } = await supabase
        .from(config.table)
        .select("*")
        .eq("id", id)
        .single();

    if (businessError) throw new Error(businessError.message);
    const businessRow = business as BusinessRow;
    const ownerId = (businessRow[config.ownerField as keyof BusinessRow] as string | null | undefined) || null;

    const [
        ownerRes,
        walletRes,
        ordersRes,
        reviewsRes,
        promotionsRes,
        riderRequestsRes,
        riderOrderBidsRes,
        deliveryBidsRes,
    ] = await Promise.all([
        ownerId
            ? supabase.from("profiles").select("*").eq("id", ownerId).maybeSingle()
            : Promise.resolve({ data: null, error: null }),
        supabase.from("wallets").select("*").eq(config.walletField, type === "rider" ? ownerId : id),
        supabase.from("orders").select("id,status,total_amount,delivery_fee,created_at,updated_at,user_id,rider_id").eq(config.orderField, type === "rider" ? ownerId : id).order("created_at", { ascending: false }).limit(150),
        type === "rider"
            ? Promise.resolve({ data: [], error: null })
            : supabase.from("food_order_reviews").select("id,restaurant_rating,restaurant_comment,created_at").eq(config.orderField, id).order("created_at", { ascending: false }).limit(50),
        config.promoType
            ? supabase.from("promotions").select("id,title,status,budget,views_count,clicks_count,reach_count,created_at").eq("vendor_id", id).eq("vendor_type", config.promoType).order("created_at", { ascending: false }).limit(50)
            : Promise.resolve({ data: [], error: null }),
        type === "rider" && ownerId
            ? supabase.from("rider_requests").select("id,status,offered_price,bid_price,request_type,created_at").eq("rider_id", ownerId).order("created_at", { ascending: false }).limit(100)
            : Promise.resolve({ data: [], error: null }),
        type === "rider" && ownerId
            ? supabase.from("order_rider_bids").select("id,order_id,rider_id,status,amount,created_at").eq("rider_id", ownerId).order("created_at", { ascending: false }).limit(100)
            : Promise.resolve({ data: [], error: null }),
        type === "rider" && ownerId
            ? supabase.from("delivery_bids").select("id,request_id,rider_id,status,amount,created_at").eq("rider_id", ownerId).order("created_at", { ascending: false }).limit(100)
            : Promise.resolve({ data: [], error: null }),
    ]);

    if (ownerRes.error) throw new Error(ownerRes.error.message);
    if (walletRes.error) throw new Error(walletRes.error.message);
    if (ordersRes.error) throw new Error(ordersRes.error.message);
    if (reviewsRes.error) throw new Error(reviewsRes.error.message);
    if (promotionsRes.error) throw new Error(promotionsRes.error.message);
    if (riderRequestsRes.error) throw new Error(riderRequestsRes.error.message);
    if (riderOrderBidsRes.error) throw new Error(riderOrderBidsRes.error.message);
    if (deliveryBidsRes.error) throw new Error(deliveryBidsRes.error.message);

    const wallets = (walletRes.data || []) as WalletRow[];
    let ownerWallets: WalletRow[] = [];
    if (type !== "rider" && ownerId) {
        const { data: personalWallets, error } = await supabase
            .from("wallets")
            .select("*")
            .eq("user_id", ownerId);
        if (error) throw new Error(error.message);
        ownerWallets = (personalWallets || []) as WalletRow[];
    }

    const allWallets = [...wallets, ...ownerWallets].filter((wallet, index, arr) => (
        arr.findIndex((item) => item.id === wallet.id) === index
    ));

    let transactions: TransactionRow[] = [];
    const walletIds = allWallets.map((wallet) => wallet.id);
    if (walletIds.length > 0) {
        const { data: txRows, error } = await supabase
            .from("transactions")
            .select("id,wallet_id,amount,type,description,reference,created_at")
            .in("wallet_id", walletIds)
            .order("created_at", { ascending: false })
            .limit(100);
        if (error) throw new Error(error.message);
        transactions = (txRows || []) as TransactionRow[];
    }

    return {
        business: businessRow,
        owner: ownerRes.data as ProfileRow | null,
        wallets: allWallets,
        transactions,
        orders: (ordersRes.data || []) as OrderRow[],
        promotions: (promotionsRes.data || []) as PromotionRow[],
        reviews: (reviewsRes.data || []) as ReviewRow[],
        riderRequests: (riderRequestsRes.data || []) as RiderRequestRow[],
        riderOrderBids: (riderOrderBidsRes.data || []) as BidRow[],
        deliveryBids: (deliveryBidsRes.data || []) as BidRow[],
    };
}

function MetricCard({ label, value, detail, icon }: { label: string; value: string; detail: string; icon: React.ReactNode }) {
    return (
        <Card className="border-gray-200 bg-white shadow-sm">
            <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <p className="text-sm font-medium text-gray-500">{label}</p>
                        <p className="mt-2 text-2xl font-bold text-[#1F2050]">{value}</p>
                        <p className="mt-1 text-xs text-gray-500">{detail}</p>
                    </div>
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1F2050] text-white">
                        {icon}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

function MiniBar({ label, value, total, color = "bg-[#F4821F]" }: { label: string; value: number; total: number; color?: string }) {
    const percentage = total > 0 ? (value / total) * 100 : 0;
    return (
        <div className="space-y-2">
            <div className="flex justify-between gap-3 text-sm">
                <span className="font-medium text-gray-700">{label}</span>
                <span className="text-gray-500">{formatNumber(value)}</span>
            </div>
            <div className="h-2 rounded-full bg-gray-100">
                <div className={`h-2 rounded-full ${color}`} style={{ width: `${Math.max(2, percentage)}%` }} />
            </div>
        </div>
    );
}

export default function BusinessProfilePage({ type, id }: { type: BusinessType; id: string }) {
    const [data, setData] = useState<BusinessProfileData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const config = getBusinessConfig(type);
    const Icon = config.icon;

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            try {
                setLoading(true);
                setError(null);
                const profile = await fetchBusinessProfile(type, id);
                if (!cancelled) setData(profile);
            } catch (err) {
                if (!cancelled) setError(err instanceof Error ? err.message : "Could not load profile");
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        load();
        return () => {
            cancelled = true;
        };
    }, [type, id]);

    const analytics = useMemo(() => {
        if (!data) return null;
        const orders = data.orders;
        const delivered = orders.filter((order) => order.status === "delivered");
        const cancelledOrders = orders.filter((order) => order.status === "cancelled");
        const activeOrders = orders.filter((order) => activeOrderStatuses.has(order.status || ""));
        const gmv = orders.filter((order) => order.status !== "cancelled").reduce((sum, order) => sum + toNumber(order.total_amount), 0);
        const deliveryFees = orders.reduce((sum, order) => sum + toNumber(order.delivery_fee), 0);
        const walletBalance = data.wallets.reduce((sum, wallet) => sum + toNumber(wallet.balance), 0);
        const credits = data.transactions.filter((tx) => tx.type === "credit").reduce((sum, tx) => sum + toNumber(tx.amount), 0);
        const debits = data.transactions.filter((tx) => tx.type === "debit").reduce((sum, tx) => sum + toNumber(tx.amount), 0);
        const avgRating = data.reviews.length > 0
            ? data.reviews.reduce((sum, review) => sum + (review.restaurant_rating || 0), 0) / data.reviews.length
            : toNumber(data.business.average_rating);
        const promoViews = data.promotions.reduce((sum, promo) => sum + toNumber(promo.views_count), 0);
        const promoClicks = data.promotions.reduce((sum, promo) => sum + toNumber(promo.clicks_count), 0);
        const promoCtr = promoViews > 0 ? (promoClicks / promoViews) * 100 : 0;
        const riderBids = [...data.riderOrderBids, ...data.deliveryBids];
        const acceptedBids = riderBids.filter((bid) => bid.status === "accepted").length;
        const rejectedBids = riderBids.filter((bid) => bid.status === "rejected").length;
        const pendingBids = riderBids.filter((bid) => !bid.status || bid.status === "pending").length;
        const statusCounts = orders.reduce<Record<string, number>>((acc, order) => {
            const key = order.status || "unknown";
            acc[key] = (acc[key] || 0) + 1;
            return acc;
        }, {});
        const fulfillmentRate = orders.length > 0 ? (delivered.length / orders.length) * 100 : 0;
        const cancellationRate = orders.length > 0 ? (cancelledOrders.length / orders.length) * 100 : 0;
        const avgOrderValue = orders.length > 0 ? gmv / Math.max(orders.length - cancelledOrders.length, 1) : 0;
        const recentActivity = [
            ...orders.map((order) => ({
                id: `order-${order.id}`,
                title: `Order #${order.id.slice(0, 8).toUpperCase()}`,
                detail: `${formatStatus(order.status)} / ${formatMoney(toNumber(order.total_amount))}`,
                date: order.created_at,
                badge: order.status,
            })),
            ...data.transactions.map((transaction) => ({
                id: `transaction-${transaction.id}`,
                title: transaction.description || transaction.reference || "Wallet transaction",
                detail: `${transaction.type === "debit" ? "Debit" : "Credit"} / ${formatMoney(toNumber(transaction.amount))}`,
                date: transaction.created_at,
                badge: transaction.type,
            })),
            ...data.promotions.map((promotion) => ({
                id: `promotion-${promotion.id}`,
                title: promotion.title || "Promotion campaign",
                detail: `${formatStatus(promotion.status)} / ${formatNumber(toNumber(promotion.views_count))} views`,
                date: promotion.created_at,
                badge: promotion.status,
            })),
            ...data.riderRequests.map((request) => ({
                id: `request-${request.id}`,
                title: formatStatus(request.request_type || "Delivery request"),
                detail: `${formatStatus(request.status)} / ${formatMoney(toNumber(request.bid_price || request.offered_price))}`,
                date: request.created_at,
                badge: request.status,
            })),
            ...riderBids.map((bid) => ({
                id: `bid-${bid.id}`,
                title: bid.order_id ? `Food order bid #${bid.order_id.slice(0, 8).toUpperCase()}` : `Delivery bid #${(bid.request_id || bid.id).slice(0, 8).toUpperCase()}`,
                detail: `${formatStatus(bid.status)} / ${formatMoney(toNumber(bid.amount))}`,
                date: bid.created_at,
                badge: bid.status,
            })),
        ]
            .filter((item) => item.date)
            .sort((a, b) => new Date(b.date || "").getTime() - new Date(a.date || "").getTime())
            .slice(0, 12);

        return {
            orders,
            delivered,
            cancelledOrders,
            activeOrders,
            gmv,
            deliveryFees,
            walletBalance,
            credits,
            debits,
            avgRating,
            promoViews,
            promoClicks,
            promoCtr,
            riderBids,
            acceptedBids,
            rejectedBids,
            pendingBids,
            statusCounts,
            fulfillmentRate,
            cancellationRate,
            avgOrderValue,
            recentActivity,
        };
    }, [data]);

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 p-6">
                <div className="flex min-h-[520px] flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-white">
                    <LoadingAnimation className="mb-4 h-32 w-auto" />
                    <p className="text-sm font-bold uppercase tracking-[0.25em] text-[#F4821F]">Loading business profile</p>
                </div>
            </div>
        );
    }

    if (error || !data || !analytics) {
        return (
            <div className="min-h-screen bg-gray-50 p-6">
                <div className="mx-auto max-w-2xl rounded-2xl border border-red-100 bg-white p-10 text-center">
                    <AlertTriangle className="mx-auto mb-4 h-10 w-10 text-red-500" />
                    <h1 className="text-2xl font-bold text-[#1F2050]">Profile could not load</h1>
                    <p className="mt-2 text-sm text-gray-500">{error || "Unknown error"}</p>
                    <Link href={config.pluralPath}>
                        <Button className="mt-6 bg-[#1F2050] hover:bg-[#272861]">Back to list</Button>
                    </Link>
                </div>
            </div>
        );
    }

    const businessName = type === "rider"
        ? `${data.owner?.first_name || ""} ${data.owner?.last_name || ""}`.trim() || data.business.vehicle_plate || "Rider"
        : data.business.name || "Unnamed business";
    const imageUrl = data.business.logo_url || data.business.restaurant_picture_url || data.business.cover_photo_url || data.business.rider_photo || data.owner?.profile_picture_url;
    const ownerName = `${data.owner?.first_name || ""} ${data.owner?.last_name || ""}`.trim() || "Owner profile unavailable";
    const orderTotal = Math.max(analytics.orders.length, 1);
    const mapHref = data.business.latitude && data.business.longitude
        ? `https://www.google.com/maps/search/?api=1&query=${data.business.latitude},${data.business.longitude}`
        : null;

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="mx-auto max-w-7xl space-y-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <Link href={config.pluralPath} className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-[#1F2050]">
                            <ArrowLeft className="h-4 w-4" />
                            Back to {type === "rider" ? "logistics" : `${type}s`}
                        </Link>
                        <div className="flex items-center gap-4">
                            <div className="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-[#1F2050] text-white">
                                {imageUrl ? (
                                    <img src={imageUrl} alt={businessName} className="h-full w-full object-cover" />
                                ) : (
                                    <Icon className="h-9 w-9" />
                                )}
                            </div>
                            <div>
                                <div className="mb-2 flex flex-wrap items-center gap-2">
                                    <Badge className={`${statusClass(data.business.status)} border`}>
                                        {formatStatus(data.business.status)}
                                    </Badge>
                                    {type !== "rider" && (
                                        <Badge variant="outline" className="bg-white">
                                            {data.business.is_open ? "Open now" : "Closed"}
                                        </Badge>
                                    )}
                                    {type === "rider" && (
                                        <Badge variant="outline" className={data.business.is_online ? "bg-emerald-50 text-emerald-700" : "bg-white"}>
                                            {data.business.is_online ? "Online" : "Offline"}
                                        </Badge>
                                    )}
                                </div>
                                <h1 className="text-3xl font-extrabold tracking-tight text-[#1F2050]">{businessName}</h1>
                                <p className="mt-1 text-sm text-gray-500">{config.title} / Created {formatDate(data.business.created_at)}</p>
                            </div>
                        </div>
                    </div>
                    <div className="rounded-2xl border border-gray-200 bg-white p-4 text-sm text-gray-600 shadow-sm">
                        <p className="font-semibold text-[#1F2050]">Owner</p>
                        <p>{ownerName}</p>
                        <p className="mt-1">{data.owner?.phone_number || data.business.phone_number || data.business.contact_phone || "No phone recorded"}</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <MetricCard label="Wallet balance" value={formatMoney(analytics.walletBalance)} detail={`${data.wallets.length} linked wallet${data.wallets.length === 1 ? "" : "s"}`} icon={<Wallet className="h-5 w-5" />} />
                    <MetricCard label="Gross order value" value={formatMoney(analytics.gmv)} detail={`${formatMoney(analytics.avgOrderValue)} average order value`} icon={<TrendingUp className="h-5 w-5" />} />
                    <MetricCard label={type === "rider" ? "Assigned food orders" : "Orders"} value={formatNumber(analytics.orders.length)} detail={`${analytics.activeOrders.length} active, ${analytics.delivered.length} delivered`} icon={<ReceiptText className="h-5 w-5" />} />
                    <MetricCard label="Rating" value={analytics.avgRating ? analytics.avgRating.toFixed(2) : "N/A"} detail={`${type === "rider" ? data.business.review_count || 0 : data.reviews.length} review records`} icon={<Star className="h-5 w-5" />} />
                </div>

                <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                    <Card className="border-gray-200 bg-white shadow-sm xl:col-span-2">
                        <CardHeader>
                            <CardTitle className="text-[#1F2050]">Business details</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-4 md:grid-cols-2">
                            <div className="rounded-xl bg-gray-50 p-4">
                                <p className="text-xs font-bold uppercase tracking-wide text-gray-400">{type === "restaurant" ? "Cuisine" : type === "store" ? "Category" : "Vehicle"}</p>
                                <p className="mt-1 font-semibold text-[#1F2050]">{data.business.cuisine_type || data.business.category || `${data.business.vehicle_type || "Vehicle"} ${data.business.vehicle_brand || ""}`}</p>
                            </div>
                            <div className="rounded-xl bg-gray-50 p-4">
                                <p className="text-xs font-bold uppercase tracking-wide text-gray-400">Phone</p>
                                <p className="mt-1 font-semibold text-[#1F2050]">{data.business.phone_number || data.business.contact_phone || data.owner?.phone_number || "Not recorded"}</p>
                            </div>
                            <div className="rounded-xl bg-gray-50 p-4 md:col-span-2">
                                <p className="text-xs font-bold uppercase tracking-wide text-gray-400">Address</p>
                                <p className="mt-1 font-semibold text-[#1F2050]">{data.business.address || data.business.home_address || data.owner?.address || "Not recorded"}</p>
                                {mapHref && (
                                    <a href={mapHref} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-blue-600">
                                        Open map <ExternalLink className="h-3.5 w-3.5" />
                                    </a>
                                )}
                            </div>
                            {(data.business.business_registration_number || data.business.license_number || data.business.vehicle_plate) && (
                                <div className="rounded-xl bg-gray-50 p-4 md:col-span-2">
                                    <p className="text-xs font-bold uppercase tracking-wide text-gray-400">Registration / license</p>
                                    <p className="mt-1 font-semibold text-[#1F2050]">{data.business.business_registration_number || data.business.license_number || data.business.vehicle_plate}</p>
                                </div>
                            )}
                            {(data.business.short_description || data.business.detailed_description) && (
                                <div className="rounded-xl bg-gray-50 p-4 md:col-span-2">
                                    <p className="text-xs font-bold uppercase tracking-wide text-gray-400">Description</p>
                                    <p className="mt-1 text-sm leading-6 text-gray-700">{data.business.detailed_description || data.business.short_description}</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="border-gray-200 bg-white shadow-sm">
                        <CardHeader>
                            <CardTitle className="text-[#1F2050]">Performance mix</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <MiniBar label="Delivered" value={analytics.delivered.length} total={orderTotal} color="bg-emerald-500" />
                            <MiniBar label="Active" value={analytics.activeOrders.length} total={orderTotal} color="bg-[#F4821F]" />
                            <MiniBar label="Cancelled" value={analytics.cancelledOrders.length} total={orderTotal} color="bg-red-500" />
                            <div className="grid grid-cols-2 gap-3 pt-2">
                                <div className="rounded-xl bg-gray-50 p-3">
                                    <p className="text-xs text-gray-500">Fulfillment</p>
                                    <p className="font-bold text-[#1F2050]">{analytics.fulfillmentRate.toFixed(1)}%</p>
                                </div>
                                <div className="rounded-xl bg-gray-50 p-3">
                                    <p className="text-xs text-gray-500">Cancellation</p>
                                    <p className="font-bold text-[#1F2050]">{analytics.cancellationRate.toFixed(1)}%</p>
                                </div>
                            </div>
                            {type === "rider" && analytics.riderBids.length > 0 && (
                                <div className="space-y-4 border-t border-gray-100 pt-4">
                                    <MiniBar label="Accepted bids" value={analytics.acceptedBids} total={analytics.riderBids.length} color="bg-emerald-500" />
                                    <MiniBar label="Pending bids" value={analytics.pendingBids} total={analytics.riderBids.length} color="bg-amber-500" />
                                    <MiniBar label="Rejected bids" value={analytics.rejectedBids} total={analytics.riderBids.length} color="bg-red-500" />
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                    <Card className="border-gray-200 bg-white shadow-sm">
                        <CardHeader>
                            <CardTitle className="text-[#1F2050]">Wallets and transactions</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-3 md:grid-cols-3">
                                <div className="rounded-xl bg-[#1F2050] p-4 text-white">
                                    <p className="text-xs text-white/70">Balance</p>
                                    <p className="mt-1 font-bold">{formatMoney(analytics.walletBalance)}</p>
                                </div>
                                <div className="rounded-xl bg-emerald-50 p-4 text-emerald-700">
                                    <p className="text-xs">Credits</p>
                                    <p className="mt-1 font-bold">{formatMoney(analytics.credits)}</p>
                                </div>
                                <div className="rounded-xl bg-red-50 p-4 text-red-700">
                                    <p className="text-xs">Debits</p>
                                    <p className="mt-1 font-bold">{formatMoney(analytics.debits)}</p>
                                </div>
                            </div>
                            <div className="space-y-2">
                                {data.transactions.length === 0 ? (
                                    <p className="rounded-xl border border-dashed border-gray-200 p-6 text-center text-sm text-gray-500">No transactions recorded.</p>
                                ) : data.transactions.slice(0, 10).map((tx) => (
                                    <div key={tx.id} className="flex items-center justify-between gap-4 rounded-xl border border-gray-100 bg-gray-50 p-3">
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-[#1F2050]">{tx.description || tx.reference || "Transaction"}</p>
                                            <p className="text-xs text-gray-500">{formatDate(tx.created_at)}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className={`font-bold ${tx.type === "debit" ? "text-red-600" : "text-emerald-600"}`}>
                                                {tx.type === "debit" ? "-" : "+"}{formatMoney(toNumber(tx.amount))}
                                            </p>
                                            <p className="text-xs capitalize text-gray-500">{tx.type || "entry"}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-gray-200 bg-white shadow-sm">
                        <CardHeader>
                            <CardTitle className="text-[#1F2050]">Recent activity</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {analytics.recentActivity.map((item) => (
                                <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 p-3">
                                    <div>
                                        <p className="text-sm font-bold text-[#1F2050]">{item.title}</p>
                                        <p className="text-xs text-gray-500">{formatDate(item.date)}</p>
                                    </div>
                                    <div className="text-right">
                                        <Badge className={`${statusClass(item.badge)} border`}>{formatStatus(item.badge)}</Badge>
                                        <p className="mt-1 text-sm font-semibold text-gray-700">{item.detail}</p>
                                    </div>
                                </div>
                            ))}
                            {analytics.recentActivity.length === 0 && (
                                <p className="rounded-xl border border-dashed border-gray-200 p-6 text-center text-sm text-gray-500">No activity recorded yet.</p>
                            )}
                        </CardContent>
                    </Card>
                </div>

                <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                    <Card className="border-gray-200 bg-white shadow-sm">
                        <CardHeader>
                            <CardTitle className="text-[#1F2050]">Owner profile</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center gap-4 rounded-xl bg-gray-50 p-4">
                                <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-white">
                                    {data.owner?.profile_picture_url ? (
                                        <img src={data.owner.profile_picture_url} alt={ownerName} className="h-full w-full object-cover" />
                                    ) : (
                                        <User className="h-6 w-6 text-gray-400" />
                                    )}
                                </div>
                                <div>
                                    <p className="font-bold text-[#1F2050]">{ownerName}</p>
                                    <p className="text-sm text-gray-500">{data.owner?.role || "No role"} / Joined {formatDate(data.owner?.created_at)}</p>
                                </div>
                            </div>
                            <div className="grid gap-3 md:grid-cols-2">
                                <div className="rounded-xl bg-gray-50 p-4">
                                    <Phone className="mb-2 h-4 w-4 text-[#F4821F]" />
                                    <p className="text-sm font-semibold text-[#1F2050]">{data.owner?.phone_number || "No phone"}</p>
                                </div>
                                <div className="rounded-xl bg-gray-50 p-4">
                                    <MapPin className="mb-2 h-4 w-4 text-[#F4821F]" />
                                    <p className="text-sm font-semibold text-[#1F2050]">{[data.owner?.town, data.owner?.state].filter(Boolean).join(", ") || "No location"}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-gray-200 bg-white shadow-sm">
                        <CardHeader>
                            <CardTitle className="text-[#1F2050]">Documents and campaigns</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-3 md:grid-cols-2">
                                {[
                                    { label: "Business license", url: data.business.business_license_url },
                                    { label: "Owner identification", url: data.business.owner_identification_url },
                                ].map((doc) => (
                                    <div key={doc.label} className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                                        <FileText className="mb-2 h-4 w-4 text-[#F4821F]" />
                                        <p className="text-sm font-semibold text-[#1F2050]">{doc.label}</p>
                                        {doc.url ? (
                                            <a href={doc.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-blue-600">
                                                View document <ExternalLink className="h-3 w-3" />
                                            </a>
                                        ) : (
                                            <p className="mt-2 text-xs text-red-500">Not uploaded</p>
                                        )}
                                    </div>
                                ))}
                            </div>
                            {type !== "rider" && (
                                <div className="rounded-xl bg-gray-50 p-4">
                                    <p className="text-sm font-bold text-[#1F2050]">Promotion performance</p>
                                    <p className="mt-1 text-xs text-gray-500">
                                        {data.promotions.length} campaigns / {formatNumber(analytics.promoViews)} views / {analytics.promoCtr.toFixed(2)}% CTR
                                    </p>
                                    <div className="mt-3 space-y-2">
                                        {data.promotions.slice(0, 4).map((promo) => (
                                            <div key={promo.id} className="flex justify-between gap-3 text-sm">
                                                <span className="truncate text-gray-700">{promo.title || "Untitled campaign"}</span>
                                                <Badge className={`${statusClass(promo.status)} border`}>{formatStatus(promo.status)}</Badge>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {type === "rider" && data.business.documents && (
                                <div className="rounded-xl bg-gray-50 p-4">
                                    <p className="text-sm font-bold text-[#1F2050]">Rider uploaded documents</p>
                                    <div className="mt-3 flex flex-wrap gap-2">
                                        {Object.entries(data.business.documents).map(([key, value]) => (
                                            typeof value === "string" && value.startsWith("http") ? (
                                                <a key={key} href={value} target="_blank" rel="noreferrer" className="rounded-full border bg-white px-3 py-1 text-xs font-semibold text-blue-600">
                                                    {key.replaceAll("_", " ")}
                                                </a>
                                            ) : null
                                        ))}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
