"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/lib/supabase";
import {
    Activity,
    AlertTriangle,
    ArrowDownRight,
    ArrowUpRight,
    BarChart3,
    Bike,
    Clock,
    MessageCircle,
    RefreshCw,
    ShoppingBag,
    Star,
    Store,
    Target,
    TrendingUp,
    Users,
    Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type OrderRow = {
    id: string;
    user_id: string | null;
    restaurant_id: string | null;
    store_id: string | null;
    rider_id: string | null;
    status: string | null;
    total_amount: number | string | null;
    delivery_fee: number | string | null;
    pickup_latitude: number | null;
    dropoff_latitude: number | null;
    created_at: string | null;
    updated_at: string | null;
};

type ProfileRow = {
    id: string;
    role: string | null;
    state: string | null;
    town: string | null;
    created_at: string | null;
};

type VendorRow = {
    id: string;
    name: string | null;
    status: string | null;
    is_open: boolean | null;
    created_at: string | null;
};

type RiderRow = {
    id: string;
    user_id: string | null;
    status: string | null;
    is_online: boolean | null;
    total_jobs: number | null;
    average_rating: number | string | null;
    created_at: string | null;
};

type PromotionRow = {
    id: string;
    vendor_type: string | null;
    status: string | null;
    budget: number | string | null;
    views_count: number | string | null;
    clicks_count: number | string | null;
    reach_count: number | string | null;
    created_at: string | null;
};

type FeedbackRow = {
    id: string;
    type: string | null;
    status: string | null;
    created_at: string | null;
};

type ReviewRow = {
    id: string;
    restaurant_rating: number | null;
    restaurant_id: string | null;
    store_id: string | null;
    created_at: string | null;
};

type DailyPoint = {
    key: string;
    label: string;
    orders: number;
    gmv: number;
    users: number;
};

type TopVendor = {
    id: string;
    name: string;
    type: "Restaurant" | "Store";
    orders: number;
    gmv: number;
    delivered: number;
    status: string;
    isOpen: boolean | null;
};

type AnalyticsData = {
    orders: OrderRow[];
    profiles: ProfileRow[];
    restaurants: VendorRow[];
    stores: VendorRow[];
    riders: RiderRow[];
    promotions: PromotionRow[];
    feedback: FeedbackRow[];
    reviews: ReviewRow[];
};

const PAGE_SIZE = 1000;
const ACTIVE_ORDER_STATUSES = new Set(["received", "preparing", "ready", "with_rider", "out_for_delivery"]);
const MONEY_FORMATTER = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
});
const NUMBER_FORMATTER = new Intl.NumberFormat("en-NG");

const toNumber = (value: number | string | null | undefined) => {
    const parsed = Number(value ?? 0);
    return Number.isFinite(parsed) ? parsed : 0;
};

const formatMoney = (value: number) => MONEY_FORMATTER.format(value);
const formatNumber = (value: number) => NUMBER_FORMATTER.format(Math.round(value));
const formatPercent = (value: number) => `${value >= 0 ? "+" : ""}${value.toFixed(1)}%`;

const parseDate = (value: string | null | undefined) => {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
};

const dayKey = (date: Date) => {
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, "0");
    const day = `${date.getDate()}`.padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const dayLabel = (date: Date) => date.toLocaleDateString("en-NG", { month: "short", day: "numeric" });

const getPeriodStart = (daysAgo: number) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - daysAgo);
    return date;
};

const percentChange = (current: number, previous: number) => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
};

const rate = (part: number, total: number) => (total > 0 ? (part / total) * 100 : 0);

async function fetchAllRows<T>(table: string, columns: string): Promise<T[]> {
    const rows: T[] = [];
    let from = 0;

    while (true) {
        const { data, error } = await supabase
            .from(table)
            .select(columns)
            .range(from, from + PAGE_SIZE - 1);

        if (error) throw new Error(`${table}: ${error.message}`);

        const batch = (data || []) as T[];
        rows.push(...batch);

        if (batch.length < PAGE_SIZE) break;
        from += PAGE_SIZE;
    }

    return rows;
}

async function fetchAnalyticsData(): Promise<AnalyticsData> {
    const [
        orders,
        profiles,
        restaurants,
        stores,
        riders,
        promotions,
        feedback,
        reviews,
    ] = await Promise.all([
        fetchAllRows<OrderRow>("orders", "id,user_id,restaurant_id,store_id,rider_id,status,total_amount,delivery_fee,pickup_latitude,dropoff_latitude,created_at,updated_at"),
        fetchAllRows<ProfileRow>("profiles", "id,role,state,town,created_at"),
        fetchAllRows<VendorRow>("restaurants", "id,name,status,is_open,created_at"),
        fetchAllRows<VendorRow>("stores", "id,name,status,is_open,created_at"),
        fetchAllRows<RiderRow>("riders", "id,user_id,status,is_online,total_jobs,average_rating,created_at"),
        fetchAllRows<PromotionRow>("promotions", "id,vendor_type,status,budget,views_count,clicks_count,reach_count,created_at"),
        fetchAllRows<FeedbackRow>("feedback", "id,type,status,created_at"),
        fetchAllRows<ReviewRow>("food_order_reviews", "id,restaurant_rating,restaurant_id,store_id,created_at"),
    ]);

    return {
        orders,
        profiles,
        restaurants,
        stores,
        riders,
        promotions,
        feedback,
        reviews,
    };
}

function countBy<T>(rows: T[], getKey: (row: T) => string | null | undefined) {
    return rows.reduce<Record<string, number>>((acc, row) => {
        const key = getKey(row) || "unknown";
        acc[key] = (acc[key] || 0) + 1;
        return acc;
    }, {});
}

function sumBy<T>(rows: T[], getValue: (row: T) => number) {
    return rows.reduce((sum, row) => sum + getValue(row), 0);
}

function isInRange(value: string | null, start: Date, end?: Date) {
    const date = parseDate(value);
    if (!date) return false;
    if (date < start) return false;
    return end ? date < end : true;
}

function makeDailyPoints(orders: OrderRow[], profiles: ProfileRow[], days = 14): DailyPoint[] {
    const start = getPeriodStart(days - 1);
    const points = new Map<string, DailyPoint>();

    for (let index = 0; index < days; index += 1) {
        const date = new Date(start);
        date.setDate(start.getDate() + index);
        const key = dayKey(date);
        points.set(key, { key, label: dayLabel(date), orders: 0, gmv: 0, users: 0 });
    }

    orders.forEach((order) => {
        const date = parseDate(order.created_at);
        if (!date) return;
        const point = points.get(dayKey(date));
        if (!point) return;
        point.orders += 1;
        if (order.status !== "cancelled") point.gmv += toNumber(order.total_amount);
    });

    profiles.forEach((profile) => {
        const date = parseDate(profile.created_at);
        if (!date) return;
        const point = points.get(dayKey(date));
        if (!point) return;
        point.users += 1;
    });

    return Array.from(points.values());
}

function buildTopVendors(orders: OrderRow[], restaurants: VendorRow[], stores: VendorRow[]) {
    const vendors = new Map<string, TopVendor>();

    restaurants.forEach((vendor) => {
        vendors.set(`restaurant:${vendor.id}`, {
            id: vendor.id,
            name: vendor.name || "Unnamed restaurant",
            type: "Restaurant",
            orders: 0,
            gmv: 0,
            delivered: 0,
            status: vendor.status || "unknown",
            isOpen: vendor.is_open,
        });
    });

    stores.forEach((vendor) => {
        vendors.set(`store:${vendor.id}`, {
            id: vendor.id,
            name: vendor.name || "Unnamed store",
            type: "Store",
            orders: 0,
            gmv: 0,
            delivered: 0,
            status: vendor.status || "unknown",
            isOpen: vendor.is_open,
        });
    });

    orders.forEach((order) => {
        const key = order.restaurant_id
            ? `restaurant:${order.restaurant_id}`
            : order.store_id
                ? `store:${order.store_id}`
                : null;
        if (!key) return;

        const vendor = vendors.get(key);
        if (!vendor) return;

        vendor.orders += 1;
        if (order.status !== "cancelled") vendor.gmv += toNumber(order.total_amount);
        if (order.status === "delivered") vendor.delivered += 1;
    });

    return Array.from(vendors.values())
        .filter((vendor) => vendor.orders > 0)
        .sort((a, b) => b.gmv - a.gmv)
        .slice(0, 8);
}

function buildLocationLeaders(profiles: ProfileRow[]) {
    return Object.entries(countBy(profiles, (profile) => profile.state || profile.town || "Unspecified"))
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6);
}

function getStatusLabel(status: string) {
    return status.replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

function KpiCard({
    title,
    value,
    detail,
    icon,
    trend,
}: {
    title: string;
    value: string;
    detail: string;
    icon: React.ReactNode;
    trend?: number;
}) {
    const trendIsPositive = (trend || 0) >= 0;

    return (
        <Card className="border-gray-200 bg-white shadow-sm">
            <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-500">{title}</p>
                        <p className="mt-2 text-2xl font-bold tracking-tight text-[#1F2050]">{value}</p>
                        <p className="mt-1 text-xs text-gray-500">{detail}</p>
                    </div>
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1F2050] text-white">
                        {icon}
                    </div>
                </div>
                {typeof trend === "number" && (
                    <div className={`mt-4 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${trendIsPositive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                        {trendIsPositive ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                        {formatPercent(trend)} vs previous 30 days
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

function BarSet({
    title,
    subtitle,
    points,
    metric,
    colorClass,
    format,
}: {
    title: string;
    subtitle: string;
    points: DailyPoint[];
    metric: "orders" | "gmv" | "users";
    colorClass: string;
    format: (value: number) => string;
}) {
    const max = Math.max(...points.map((point) => point[metric]), 1);

    return (
        <Card className="border-gray-200 bg-white shadow-sm">
            <CardHeader>
                <CardTitle className="text-[#1F2050]">{title}</CardTitle>
                <p className="text-sm text-gray-500">{subtitle}</p>
            </CardHeader>
            <CardContent>
                <div className="flex h-52 items-end gap-2">
                    {points.map((point) => {
                        const value = point[metric];
                        const height = Math.max(6, (value / max) * 100);

                        return (
                            <div key={point.key} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                                <div className="flex h-40 w-full items-end rounded-lg bg-gray-50 px-1">
                                    <div
                                        className={`w-full rounded-md ${colorClass}`}
                                        style={{ height: `${height}%` }}
                                        title={`${point.label}: ${format(value)}`}
                                    />
                                </div>
                                <span className="w-full truncate text-center text-[11px] text-gray-500">{point.label}</span>
                            </div>
                        );
                    })}
                </div>
            </CardContent>
        </Card>
    );
}

function DistributionCard({
    title,
    subtitle,
    rows,
}: {
    title: string;
    subtitle: string;
    rows: Array<{ label: string; value: number; tone?: string }>;
}) {
    const total = sumBy(rows, (row) => row.value);

    return (
        <Card className="border-gray-200 bg-white shadow-sm">
            <CardHeader>
                <CardTitle className="text-[#1F2050]">{title}</CardTitle>
                <p className="text-sm text-gray-500">{subtitle}</p>
            </CardHeader>
            <CardContent className="space-y-4">
                {rows.length === 0 ? (
                    <p className="py-8 text-center text-sm text-gray-500">No data yet.</p>
                ) : rows.map((row) => {
                    const percentage = rate(row.value, total);

                    return (
                        <div key={row.label} className="space-y-2">
                            <div className="flex items-center justify-between gap-3 text-sm">
                                <span className="font-medium text-gray-700">{row.label}</span>
                                <span className="text-gray-500">{formatNumber(row.value)} ({percentage.toFixed(1)}%)</span>
                            </div>
                            <div className="h-2 rounded-full bg-gray-100">
                                <div
                                    className={`h-2 rounded-full ${row.tone || "bg-[#F4821F]"}`}
                                    style={{ width: `${Math.max(2, percentage)}%` }}
                                />
                            </div>
                        </div>
                    );
                })}
            </CardContent>
        </Card>
    );
}

export default function AnalyticsPage() {
    const [data, setData] = useState<AnalyticsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

    const loadAnalytics = async () => {
        setLoading(true);
        setError(null);
        try {
            const analytics = await fetchAnalyticsData();
            setData(analytics);
            setLastUpdated(new Date());
        } catch (err) {
            const message = err instanceof Error ? err.message : "Unable to load analytics.";
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAnalytics();
    }, []);

    const analytics = useMemo(() => {
        if (!data) return null;

        const now = new Date();
        const currentStart = getPeriodStart(30);
        const previousStart = getPeriodStart(60);
        const orders = data.orders;
        const activeOrders = orders.filter((order) => ACTIVE_ORDER_STATUSES.has(order.status || ""));
        const deliveredOrders = orders.filter((order) => order.status === "delivered");
        const cancelledOrders = orders.filter((order) => order.status === "cancelled");
        const nonCancelledOrders = orders.filter((order) => order.status !== "cancelled");
        const currentOrders = orders.filter((order) => isInRange(order.created_at, currentStart));
        const previousOrders = orders.filter((order) => isInRange(order.created_at, previousStart, currentStart));
        const currentProfiles = data.profiles.filter((profile) => isInRange(profile.created_at, currentStart));
        const previousProfiles = data.profiles.filter((profile) => isInRange(profile.created_at, previousStart, currentStart));
        const currentVendors = [
            ...data.restaurants.filter((vendor) => isInRange(vendor.created_at, currentStart)),
            ...data.stores.filter((vendor) => isInRange(vendor.created_at, currentStart)),
        ];
        const previousVendors = [
            ...data.restaurants.filter((vendor) => isInRange(vendor.created_at, previousStart, currentStart)),
            ...data.stores.filter((vendor) => isInRange(vendor.created_at, previousStart, currentStart)),
        ];
        const totalGmv = sumBy(nonCancelledOrders, (order) => toNumber(order.total_amount));
        const completedGmv = sumBy(deliveredOrders, (order) => toNumber(order.total_amount));
        const currentGmv = sumBy(currentOrders.filter((order) => order.status !== "cancelled"), (order) => toNumber(order.total_amount));
        const previousGmv = sumBy(previousOrders.filter((order) => order.status !== "cancelled"), (order) => toNumber(order.total_amount));
        const promotionViews = sumBy(data.promotions, (promotion) => toNumber(promotion.views_count));
        const promotionClicks = sumBy(data.promotions, (promotion) => toNumber(promotion.clicks_count));
        const averageRating = data.reviews.length > 0
            ? sumBy(data.reviews, (review) => review.restaurant_rating || 0) / data.reviews.length
            : 0;
        const statusCounts = countBy(orders, (order) => order.status || "unknown");
        const roleCounts = countBy(data.profiles, (profile) => profile.role || "user");
        const deliveryOrders = orders.filter((order) => order.dropoff_latitude !== null);
        const pickupOrders = orders.filter((order) => order.dropoff_latitude === null);
        const restaurantOrders = orders.filter((order) => Boolean(order.restaurant_id));
        const storeOrders = orders.filter((order) => Boolean(order.store_id));
        const openFeedback = data.feedback.filter((item) => (item.status || "open") === "open");
        const pendingApprovals = data.restaurants.filter((item) => item.status === "pending").length
            + data.stores.filter((item) => item.status === "pending").length
            + data.riders.filter((item) => item.status === "pending").length;
        const onlineRiders = data.riders.filter((rider) => rider.is_online).length;
        const activeRiders = data.riders.filter((rider) => rider.status === "active").length;
        const activeVendors = data.restaurants.filter((vendor) => vendor.status === "active").length
            + data.stores.filter((vendor) => vendor.status === "active").length;
        const openVendors = data.restaurants.filter((vendor) => vendor.is_open).length
            + data.stores.filter((vendor) => vendor.is_open).length;
        const dailyPoints = makeDailyPoints(orders, data.profiles);
        const topVendors = buildTopVendors(orders, data.restaurants, data.stores);
        const locationLeaders = buildLocationLeaders(data.profiles);

        const statusRows = Object.entries(statusCounts)
            .sort((a, b) => b[1] - a[1])
            .map(([label, value]) => ({
                label: getStatusLabel(label),
                value,
                tone: label === "delivered" ? "bg-emerald-500" : label === "cancelled" ? "bg-red-500" : "bg-[#F4821F]",
            }));

        const roleRows = Object.entries(roleCounts)
            .sort((a, b) => b[1] - a[1])
            .map(([label, value]) => ({ label: getStatusLabel(label), value, tone: "bg-[#1F2050]" }));

        const vendorMixRows = [
            { label: "Restaurant orders", value: restaurantOrders.length, tone: "bg-[#F4821F]" },
            { label: "Store orders", value: storeOrders.length, tone: "bg-[#1F2050]" },
        ].filter((row) => row.value > 0);

        const fulfillmentRate = rate(deliveredOrders.length, orders.length);
        const cancellationRate = rate(cancelledOrders.length, orders.length);
        const promoCtr = rate(promotionClicks, promotionViews);
        const avgOrderValue = nonCancelledOrders.length > 0 ? totalGmv / nonCancelledOrders.length : 0;
        const orderGrowth = percentChange(currentOrders.length, previousOrders.length);
        const gmvGrowth = percentChange(currentGmv, previousGmv);
        const userGrowth = percentChange(currentProfiles.length, previousProfiles.length);
        const vendorGrowth = percentChange(currentVendors.length, previousVendors.length);

        const insights = [
            currentOrders.length > previousOrders.length
                ? `Order demand is up ${formatPercent(orderGrowth)} over the previous 30 days.`
                : `Order demand is ${formatPercent(orderGrowth)} versus the previous 30 days.`,
            cancellationRate > 10
                ? `Cancellation rate is elevated at ${cancellationRate.toFixed(1)}%; review merchant readiness and delivery availability.`
                : `Cancellation rate is controlled at ${cancellationRate.toFixed(1)}%.`,
            activeOrders.length > 0
                ? `${activeOrders.length} orders are currently moving through the live fulfillment pipeline.`
                : "There are no active orders in the fulfillment pipeline right now.",
            openFeedback.length > 0
                ? `${openFeedback.length} support item${openFeedback.length === 1 ? "" : "s"} remain open and may need admin follow-up.`
                : "Support inbox is clear based on open feedback records.",
        ];

        return {
            now,
            totalGmv,
            completedGmv,
            activeOrders,
            deliveredOrders,
            cancelledOrders,
            nonCancelledOrders,
            currentOrders,
            currentProfiles,
            currentVendors,
            data,
            promotionViews,
            promotionClicks,
            averageRating,
            deliveryOrders,
            pickupOrders,
            pendingApprovals,
            onlineRiders,
            activeRiders,
            activeVendors,
            openVendors,
            dailyPoints,
            topVendors,
            locationLeaders,
            statusRows,
            roleRows,
            vendorMixRows,
            fulfillmentRate,
            cancellationRate,
            promoCtr,
            avgOrderValue,
            orderGrowth,
            gmvGrowth,
            userGrowth,
            vendorGrowth,
            insights,
        };
    }, [data]);

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 p-6">
                <div className="flex min-h-[520px] flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-white">
                    <Clock className="mb-4 h-10 w-10 animate-spin text-[#F4821F]" />
                    <p className="text-sm font-bold uppercase tracking-[0.25em] text-[#1F2050]">Building platform analytics</p>
                    <p className="mt-2 text-sm text-gray-500">Reading orders, users, vendors, riders, promotions, and support activity.</p>
                </div>
            </div>
        );
    }

    if (error || !analytics) {
        return (
            <div className="min-h-screen bg-gray-50 p-6">
                <div className="mx-auto flex max-w-2xl flex-col items-center justify-center rounded-2xl border border-red-100 bg-white p-10 text-center shadow-sm">
                    <AlertTriangle className="mb-4 h-10 w-10 text-red-500" />
                    <h1 className="text-2xl font-bold text-[#1F2050]">Analytics could not load</h1>
                    <p className="mt-2 text-sm text-gray-500">{error || "Unknown error"}</p>
                    <Button onClick={loadAnalytics} className="mt-6 bg-[#1F2050] hover:bg-[#272861]">
                        <RefreshCw className="mr-2 h-4 w-4" />
                        Retry
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="mx-auto max-w-7xl space-y-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <div className="flex items-center gap-3">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1F2050] text-white shadow-sm">
                                <BarChart3 className="h-6 w-6" />
                            </div>
                            <div>
                                <h1 className="text-3xl font-bold tracking-tight text-[#1F2050]">Platform Analytics</h1>
                                <p className="text-sm text-gray-500">Live operating view of orders, users, vendors, riders, ads, and support.</p>
                            </div>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <Badge variant="outline" className="rounded-full border-gray-200 bg-white px-3 py-1 text-gray-600">
                            Updated {lastUpdated ? lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "now"}
                        </Badge>
                        <Button onClick={loadAnalytics} variant="outline" className="rounded-xl bg-white">
                            <RefreshCw className="mr-2 h-4 w-4" />
                            Refresh
                        </Button>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <KpiCard
                        title="Gross marketplace value"
                        value={formatMoney(analytics.totalGmv)}
                        detail={`${formatMoney(analytics.completedGmv)} delivered GMV`}
                        icon={<Wallet className="h-5 w-5" />}
                        trend={analytics.gmvGrowth}
                    />
                    <KpiCard
                        title="Total orders"
                        value={formatNumber(analytics.data.orders.length)}
                        detail={`${analytics.activeOrders.length} active, ${analytics.deliveredOrders.length} delivered`}
                        icon={<ShoppingBag className="h-5 w-5" />}
                        trend={analytics.orderGrowth}
                    />
                    <KpiCard
                        title="Platform users"
                        value={formatNumber(analytics.data.profiles.length)}
                        detail={`${analytics.currentProfiles.length} joined in the last 30 days`}
                        icon={<Users className="h-5 w-5" />}
                        trend={analytics.userGrowth}
                    />
                    <KpiCard
                        title="Active vendors"
                        value={formatNumber(analytics.activeVendors)}
                        detail={`${analytics.openVendors} currently open, ${analytics.pendingApprovals} pending approval`}
                        icon={<Store className="h-5 w-5" />}
                        trend={analytics.vendorGrowth}
                    />
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <KpiCard
                        title="Fulfillment rate"
                        value={`${analytics.fulfillmentRate.toFixed(1)}%`}
                        detail={`${analytics.deliveredOrders.length} delivered of ${analytics.data.orders.length} total orders`}
                        icon={<Activity className="h-5 w-5" />}
                    />
                    <KpiCard
                        title="Cancellation rate"
                        value={`${analytics.cancellationRate.toFixed(1)}%`}
                        detail={`${analytics.cancelledOrders.length} cancelled orders`}
                        icon={<AlertTriangle className="h-5 w-5" />}
                    />
                    <KpiCard
                        title="Rider capacity"
                        value={formatNumber(analytics.onlineRiders)}
                        detail={`${analytics.activeRiders} active riders on the platform`}
                        icon={<Bike className="h-5 w-5" />}
                    />
                    <KpiCard
                        title="Ad engagement"
                        value={`${analytics.promoCtr.toFixed(2)}% CTR`}
                        detail={`${formatNumber(analytics.promotionViews)} views, ${formatNumber(analytics.promotionClicks)} clicks`}
                        icon={<Target className="h-5 w-5" />}
                    />
                </div>

                <Card className="border-gray-200 bg-[#1F2050] text-white shadow-sm">
                    <CardContent className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-4">
                        {analytics.insights.map((insight) => (
                            <div key={insight} className="rounded-xl bg-white/10 p-4">
                                <TrendingUp className="mb-3 h-5 w-5 text-[#F4821F]" />
                                <p className="text-sm leading-6 text-white/90">{insight}</p>
                            </div>
                        ))}
                    </CardContent>
                </Card>

                <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                    <BarSet
                        title="Order GMV trend"
                        subtitle="Non-cancelled order value over the last 14 days."
                        points={analytics.dailyPoints}
                        metric="gmv"
                        colorClass="bg-[#F4821F]"
                        format={formatMoney}
                    />
                    <BarSet
                        title="Order volume trend"
                        subtitle="Orders placed each day over the last 14 days."
                        points={analytics.dailyPoints}
                        metric="orders"
                        colorClass="bg-[#1F2050]"
                        format={formatNumber}
                    />
                </div>

                <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                    <DistributionCard
                        title="Order status"
                        subtitle="Where orders currently sit in the lifecycle."
                        rows={analytics.statusRows}
                    />
                    <DistributionCard
                        title="User roles"
                        subtitle="Role mix across registered profiles."
                        rows={analytics.roleRows}
                    />
                    <DistributionCard
                        title="Vendor channel mix"
                        subtitle="Restaurant versus store demand."
                        rows={analytics.vendorMixRows}
                    />
                </div>

                <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                    <Card className="border-gray-200 bg-white shadow-sm xl:col-span-2">
                        <CardHeader>
                            <CardTitle className="text-[#1F2050]">Top vendors by GMV</CardTitle>
                            <p className="text-sm text-gray-500">Highest-value restaurants and stores based on non-cancelled orders.</p>
                        </CardHeader>
                        <CardContent>
                            {analytics.topVendors.length === 0 ? (
                                <p className="py-8 text-center text-sm text-gray-500">No vendor order data yet.</p>
                            ) : (
                                <div className="overflow-hidden rounded-xl border border-gray-100">
                                    <div className="grid grid-cols-[1.5fr_0.8fr_0.8fr_0.8fr] gap-3 bg-gray-50 px-4 py-3 text-xs font-bold uppercase tracking-wide text-gray-500">
                                        <span>Vendor</span>
                                        <span>Orders</span>
                                        <span>GMV</span>
                                        <span>Status</span>
                                    </div>
                                    {analytics.topVendors.map((vendor) => (
                                        <div key={`${vendor.type}:${vendor.id}`} className="grid grid-cols-[1.5fr_0.8fr_0.8fr_0.8fr] gap-3 border-t border-gray-100 px-4 py-3 text-sm">
                                            <div className="min-w-0">
                                                <p className="truncate font-semibold text-[#1F2050]">{vendor.name}</p>
                                                <p className="text-xs text-gray-500">{vendor.type} / {vendor.delivered} delivered</p>
                                            </div>
                                            <span className="font-medium text-gray-700">{formatNumber(vendor.orders)}</span>
                                            <span className="font-medium text-gray-700">{formatMoney(vendor.gmv)}</span>
                                            <span>
                                                <Badge className={vendor.status === "active" ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100" : "bg-amber-100 text-amber-700 hover:bg-amber-100"}>
                                                    {vendor.isOpen ? "Open" : getStatusLabel(vendor.status)}
                                                </Badge>
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="border-gray-200 bg-white shadow-sm">
                        <CardHeader>
                            <CardTitle className="text-[#1F2050]">Operations pulse</CardTitle>
                            <p className="text-sm text-gray-500">Fast read on things admins may need to watch.</p>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-4">
                                <div>
                                    <p className="text-sm font-semibold text-[#1F2050]">Average order value</p>
                                    <p className="text-xs text-gray-500">Non-cancelled orders</p>
                                </div>
                                <p className="font-bold text-[#1F2050]">{formatMoney(analytics.avgOrderValue)}</p>
                            </div>
                            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-4">
                                <div>
                                    <p className="text-sm font-semibold text-[#1F2050]">Delivery / pickup</p>
                                    <p className="text-xs text-gray-500">Order mode split</p>
                                </div>
                                <p className="font-bold text-[#1F2050]">{formatNumber(analytics.deliveryOrders.length)} / {formatNumber(analytics.pickupOrders.length)}</p>
                            </div>
                            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-4">
                                <div>
                                    <p className="text-sm font-semibold text-[#1F2050]">Average rating</p>
                                    <p className="text-xs text-gray-500">{analytics.data.reviews.length} review records</p>
                                </div>
                                <p className="inline-flex items-center gap-1 font-bold text-[#1F2050]">
                                    <Star className="h-4 w-4 fill-[#F4821F] text-[#F4821F]" />
                                    {analytics.averageRating.toFixed(2)}
                                </p>
                            </div>
                            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-4">
                                <div>
                                    <p className="text-sm font-semibold text-[#1F2050]">Open support</p>
                                    <p className="text-xs text-gray-500">Feedback marked open</p>
                                </div>
                                <p className="inline-flex items-center gap-1 font-bold text-[#1F2050]">
                                    <MessageCircle className="h-4 w-4 text-[#F4821F]" />
                                    {formatNumber(analytics.data.feedback.filter((item) => (item.status || "open") === "open").length)}
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                    <DistributionCard
                        title="Top user locations"
                        subtitle="State or town values from user profiles."
                        rows={analytics.locationLeaders.map((item) => ({ label: item.name, value: item.count, tone: "bg-[#F4821F]" }))}
                    />
                    <BarSet
                        title="User acquisition trend"
                        subtitle="New profiles created over the last 14 days."
                        points={analytics.dailyPoints}
                        metric="users"
                        colorClass="bg-emerald-500"
                        format={formatNumber}
                    />
                </div>
            </div>
        </div>
    );
}
