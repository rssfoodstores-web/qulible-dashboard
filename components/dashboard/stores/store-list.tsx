"use client";

import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Check, X, Eye, MapPin, FileText, ExternalLink,
    Search, Store, Phone, Calendar,
    AlertCircle,
    Tag, TrendingUp
} from "lucide-react";
import { approvalService } from "@/lib/approvals";
import { LoadingAnimation } from "@/components/ui/loading-screen";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";

interface Store {
    id: string;
    name: string;
    phone_number: string;
    category: string;
    status: string;
    created_at: string;
    address: string;
    latitude?: number;
    longitude?: number;
    business_license_url?: string;
    owner_identification_url?: string;
    logo_url?: string;
    cover_photo_url?: string;
    short_description?: string;
    owner_id: string;
    is_open?: boolean;
    current_rating?: number | string | null;
    review_count?: number | null;
}

interface StoreListProps {
    pendingOnly?: boolean;
    onUpdate?: () => void;
}

const statusConfig: Record<string, { label: string; className: string; dotColor: string }> = {
    active: {
        label: "Active",
        className: "bg-emerald-50 text-emerald-700 border-emerald-200",
        dotColor: "bg-emerald-500",
    },
    pending: {
        label: "Pending",
        className: "bg-amber-50 text-amber-700 border-amber-200",
        dotColor: "bg-amber-500",
    },
    rejected: {
        label: "Rejected",
        className: "bg-red-50 text-red-700 border-red-200",
        dotColor: "bg-red-500",
    },
    suspended: {
        label: "Suspended",
        className: "bg-gray-50 text-gray-600 border-gray-200",
        dotColor: "bg-gray-400",
    },
};

const StoreList = ({ pendingOnly = false, onUpdate }: StoreListProps) => {
    const [stores, setStores] = useState<Store[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [processingId, setProcessingId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const itemsPerPage = 9;

    const fetchStores = async (silent = false) => {
        try {
            if (!silent) setLoading(true);
            let query = supabase
                .from("stores")
                .select("id,owner_id,name,phone_number,category,status,created_at,address,latitude,longitude,business_license_url,owner_identification_url,logo_url,cover_photo_url,short_description,is_open,current_rating,review_count")
                .order("created_at", { ascending: false });

            if (pendingOnly) {
                query = query.eq("status", "pending");
            }

            const { data, error } = await query;
            if (error) throw error;
            setStores(data || []);
        } catch (error) {
            console.error("Error fetching stores:", error);
        } finally {
            if (!silent) setLoading(false);
        }
    };

    useEffect(() => {
        fetchStores();
    }, [pendingOnly]);

    const filteredStores = useMemo(() => {
        if (!searchQuery.trim()) return stores;
        const q = searchQuery.toLowerCase();
        return stores.filter(
            (s) =>
                s.name?.toLowerCase().includes(q) ||
                s.category?.toLowerCase().includes(q) ||
                s.address?.toLowerCase().includes(q)
        );
    }, [stores, searchQuery]);

    const paginatedStores = filteredStores.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery]);

    const handleApprove = async (id: string, ownerId: string) => {
        try {
            setProcessingId(id);
            await approvalService.approveStore(id, ownerId);
            await fetchStores(true); // Silent refresh to keep Sheet open if it's not pendingOnly
            if (onUpdate) onUpdate();
        } catch (error) {
            alert("Error approving store");
            console.error(error);
        } finally {
            setProcessingId(null);
        }
    };

    const handleReject = async (id: string) => {
        if (!confirm("Are you sure you want to reject this store application?")) return;
        try {
            setProcessingId(id);
            await approvalService.rejectStore(id);
            await fetchStores();
            if (onUpdate) onUpdate();
        } catch (error) {
            alert("Error rejecting store");
            console.error(error);
        } finally {
            setProcessingId(null);
        }
    };

    const getGoogleMapsLink = (lat?: number, lng?: number) => {
        if (!lat || !lng) return "#";
        return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    };

    const getInitials = (name: string) => {
        return name
            .split(" ")
            .map((w) => w[0])
            .join("")
            .toUpperCase()
            .slice(0, 2);
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center py-20 bg-white/50 rounded-2xl border border-dashed border-gray-200 w-full col-span-full">
                <LoadingAnimation className="h-32 w-auto mb-4" />
                <p className="text-sm font-medium text-[#F4821F] animate-pulse uppercase tracking-widest">
                    Syncing Store Directory...
                </p>
            </div>
        );
    }

    return (
        <div className="w-full space-y-5">
            <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                    type="text"
                    placeholder="Search by name, category, or address..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1F2050]/20 focus:border-[#1F2050]/30 transition-all shadow-sm"
                />
            </div>

            {paginatedStores.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {paginatedStores.map((store) => {
                        const status = statusConfig[store.status] || statusConfig.pending;
                        return (
                            <div
                                key={store.id}
                                className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md hover:border-gray-200 transition-all duration-300 overflow-hidden"
                            >
                                <div className="relative h-28 bg-gradient-to-br from-[#1F2050] to-indigo-700 overflow-hidden">
                                    {store.cover_photo_url ? (
                                        <img
                                            src={store.cover_photo_url}
                                            alt={store.name}
                                            className="w-full h-full object-cover opacity-80 group-hover:opacity-90 transition-all duration-500"
                                        />
                                    ) : (
                                        <div className="absolute inset-0 flex items-center justify-center">
                                            <div className="w-16 h-16 bg-white/10 backdrop-blur-sm rounded-2xl flex items-center justify-center border border-white/20">
                                                <span className="text-2xl font-bold text-white/90">{getInitials(store.name)}</span>
                                            </div>
                                        </div>
                                    )}
                                    <div className="absolute top-3 right-3">
                                        <Badge className={`${status.className} border shadow-sm backdrop-blur-sm text-xs font-semibold`}>
                                            <span className={`w-1.5 h-1.5 rounded-full ${status.dotColor} mr-1.5 inline-block`} />
                                            {status.label}
                                        </Badge>
                                    </div>
                                </div>

                                <div className="p-4">
                                    <h3 className="font-bold text-[#1F2050] text-base truncate mb-1">{store.name}</h3>

                                    <div className="space-y-1.5 mb-4">
                                        {store.category && (
                                            <p className="flex items-center gap-1.5 text-xs text-gray-500">
                                                <Tag className="h-3 w-3 flex-shrink-0" />
                                                <span className="truncate">{store.category}</span>
                                            </p>
                                        )}
                                        {store.address && (
                                            <p className="flex items-center gap-1.5 text-xs text-gray-500">
                                                <MapPin className="h-3 w-3 flex-shrink-0" />
                                                <span className="truncate">{store.address}</span>
                                            </p>
                                        )}
                                        <p className="flex items-center gap-1.5 text-xs text-gray-400">
                                            <Calendar className="h-3 w-3 flex-shrink-0" />
                                            {new Date(store.created_at).toLocaleDateString()}
                                        </p>
                                    </div>

                                    <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                                        {store.phone_number && (
                                            <span className="flex items-center gap-1 text-xs text-gray-400">
                                                <Phone className="h-3 w-3" />
                                                {store.phone_number}
                                            </span>
                                        )}
                                        <div className="ml-auto flex items-center gap-2">
                                            <Button asChild variant="outline" size="sm" className="text-xs font-semibold rounded-lg">
                                                <Link href={`/stores/${store.id}`}>
                                                    <TrendingUp className="h-3.5 w-3.5 mr-1.5" />
                                                    Profile
                                                </Link>
                                            </Button>
                                        <Sheet>
                                            <SheetTrigger asChild>
                                                <Button
                                                    size="sm"
                                                    className={`text-xs font-semibold rounded-lg ${store.status === "pending" ? "bg-amber-500 hover:bg-amber-600" : "bg-[#1F2050]"} text-white`}
                                                >
                                                    <Eye className="h-3.5 w-3.5 mr-1.5" />
                                                    {store.status === "pending" ? "Review" : "Details"}
                                                </Button>
                                            </SheetTrigger>

                                            <SheetContent className="overflow-y-auto w-full sm:max-w-lg">
                                                <SheetHeader className="pb-4">
                                                    <SheetTitle className="text-2xl font-extrabold text-[#1F2050]">{store.name}</SheetTitle>
                                                    <SheetDescription>
                                                        Application submitted {new Date(store.created_at).toLocaleDateString()}
                                                    </SheetDescription>
                                                </SheetHeader>

                                                <div className="space-y-6 mt-4">
                                                    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                                                        <span className="text-sm font-medium text-gray-600">Status:</span>
                                                        <Badge className={`${status.className} border font-semibold`}>
                                                            <span className={`w-1.5 h-1.5 rounded-full ${status.dotColor} mr-1.5 inline-block`} />
                                                            {status.label}
                                                        </Badge>
                                                    </div>

                                                    {store.logo_url && (
                                                        <div className="space-y-2">
                                                            <h3 className="text-sm font-semibold text-[#1F2050] flex items-center gap-2">
                                                                <Store className="h-4 w-4" /> Store Logo
                                                            </h3>
                                                            <div className="relative rounded-xl overflow-hidden border bg-gray-100 h-32 w-32 mx-auto">
                                                                <img src={store.logo_url} alt="Logo" className="w-full h-full object-contain" />
                                                            </div>
                                                        </div>
                                                    )}

                                                    <div className="grid grid-cols-2 gap-3">
                                                        <div className="p-3 bg-gray-50 rounded-xl">
                                                            <p className="text-xs text-gray-500 mb-1">Category</p>
                                                            <p className="text-sm font-semibold text-[#1F2050]">{store.category || "—"}</p>
                                                        </div>
                                                        <div className="p-3 bg-gray-50 rounded-xl">
                                                            <p className="text-xs text-gray-500 mb-1">Phone</p>
                                                            <p className="text-sm font-semibold text-[#1F2050]">{store.phone_number || "—"}</p>
                                                        </div>
                                                    </div>

                                                    <div className="space-y-2">
                                                        <h3 className="text-sm font-semibold text-[#1F2050] flex items-center gap-2">
                                                            <MapPin className="h-4 w-4" /> Location
                                                        </h3>
                                                        <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                                                            <p className="text-sm font-medium text-gray-800 mb-1">{store.address}</p>
                                                            {store.latitude && store.longitude && (
                                                                <a
                                                                    href={getGoogleMapsLink(store.latitude, store.longitude)}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600"
                                                                >
                                                                    Open in Google Maps <ExternalLink className="h-3 w-3" />
                                                                </a>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div className="space-y-4">
                                                        <h3 className="text-sm font-semibold text-[#1F2050] flex items-center gap-2">
                                                            <FileText className="h-4 w-4" /> Verification Documents
                                                        </h3>

                                                        <div className="space-y-3">
                                                            <div>
                                                                <p className="text-xs font-medium text-gray-500 mb-2">Business License</p>
                                                                {store.business_license_url ? (
                                                                    <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                                                                        <img src={store.business_license_url} alt="License" className="w-full h-48 object-contain bg-white" />
                                                                        <a href={store.business_license_url} target="_blank" rel="noopener noreferrer" className="absolute bottom-2 right-2 bg-white/90 p-1.5 rounded-lg shadow-sm">
                                                                            <ExternalLink className="h-4 w-4" />
                                                                        </a>
                                                                    </div>
                                                                ) : (
                                                                    <div className="p-3 bg-red-50 text-red-600 text-sm rounded-xl flex items-center gap-2">
                                                                        <AlertCircle className="h-4 w-4" /> No license uploaded
                                                                    </div>
                                                                )}
                                                            </div>

                                                            <div>
                                                                <p className="text-xs font-medium text-gray-500 mb-2">Owner Identification</p>
                                                                {store.owner_identification_url ? (
                                                                    <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                                                                        <img src={store.owner_identification_url} alt="ID" className="w-full h-48 object-contain bg-white" />
                                                                        <a href={store.owner_identification_url} target="_blank" rel="noopener noreferrer" className="absolute bottom-2 right-2 bg-white/90 p-1.5 rounded-lg shadow-sm">
                                                                            <ExternalLink className="h-4 w-4" />
                                                                        </a>
                                                                    </div>
                                                                ) : (
                                                                    <div className="p-3 bg-red-50 text-red-600 text-sm rounded-xl flex items-center gap-2">
                                                                        <AlertCircle className="h-4 w-4" /> No identification uploaded
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {store.status === "pending" && (
                                                        <div className="flex flex-col gap-3 pt-4 border-t">
                                                            <Button
                                                                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl"
                                                                onClick={() => handleApprove(store.id, store.owner_id)}
                                                                disabled={!!processingId}
                                                            >
                                                                {processingId === store.id ? <LoadingAnimation className="h-4 w-4" /> : <Check className="mr-2 h-4 w-4" />}
                                                                Approve Store
                                                            </Button>
                                                            <Button
                                                                variant="outline"
                                                                className="w-full border-red-200 text-red-600 hover:bg-red-50 font-semibold rounded-xl"
                                                                onClick={() => handleReject(store.id)}
                                                                disabled={!!processingId}
                                                            >
                                                                {processingId === store.id ? <LoadingAnimation className="h-4 w-4" /> : <X className="mr-2 h-4 w-4" />}
                                                                Reject Store
                                                            </Button>
                                                        </div>
                                                    )}
                                                </div>
                                            </SheetContent>
                                        </Sheet>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100">
                    <Store className="h-12 w-12 text-gray-200 mb-4" />
                    <h3 className="text-lg font-bold text-[#1F2050]">No stores found</h3>
                    <p className="text-sm text-gray-400">All applications have been reviewed.</p>
                </div>
            )}
        </div>
    );
};

export default StoreList;
