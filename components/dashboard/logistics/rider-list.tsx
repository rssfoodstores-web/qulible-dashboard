"use client";

import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Check, X, User, MapPin, Search, CreditCard, ExternalLink, Calendar, Phone, Shield, TrendingUp } from "lucide-react";
import { approvalService } from "@/lib/approvals";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
    SheetFooter,
} from "@/components/ui/sheet";
import Image from "next/image";

interface Rider {
    id: string;
    user_id: string;
    status: string;
    vehicle_type: string;
    vehicle_plate: string;
    license_number: string;
    home_address?: string;
    rider_photo?: string;
    documents?: Record<string, unknown>; // JSONB
    created_at: string;
    is_online?: boolean;
    average_rating?: number | string | null;
    total_jobs?: number | null;
    review_count?: number | null;
    profiles?: {
        first_name: string;
        last_name: string;
        phone_number: string;
        profile_picture_url?: string;
    };
}

interface RiderListProps {
    pendingOnly?: boolean;
    onUpdate?: () => void;
}

const formatSupabaseError = (error: unknown) => {
    if (error instanceof Error) {
        return {
            name: error.name,
            message: error.message || "Unknown error",
            stack: error.stack,
        };
    }

    if (!error || typeof error !== "object") {
        return { message: String(error ?? "Unknown error") };
    }

    const err = error as Record<string, unknown>;
    return {
        code: typeof err.code === "string" ? err.code : undefined,
        message: typeof err.message === "string" ? err.message : "Unknown error",
        details: typeof err.details === "string" ? err.details : undefined,
        hint: typeof err.hint === "string" ? err.hint : undefined,
        raw: JSON.stringify(error),
    };
};

const riderListColumns = "id,user_id,status,vehicle_type,vehicle_plate,license_number,home_address,rider_photo,documents,created_at,is_online,average_rating,total_jobs,review_count";
const fallbackRiderListColumns = "id,user_id,status,vehicle_type,vehicle_plate,license_number,home_address,rider_photo,documents,created_at";

const RiderList = ({ pendingOnly = false, onUpdate }: RiderListProps) => {
    const [riders, setRiders] = useState<Rider[]>([]);
    const [filteredRiders, setFilteredRiders] = useState<Rider[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [searchTerm, setSearchTerm] = useState("");
    const [processingId, setProcessingId] = useState<string | null>(null);
    const itemsPerPage = 9;

    const [fetchError, setFetchError] = useState<string | null>(null);

    const fetchRiders = useCallback(async (silent = false) => {
        try {
            if (!silent) setLoading(true);
            setFetchError(null);

            let query = supabase
                .from('riders')
                .select(riderListColumns)
                .order('created_at', { ascending: false });

            if (pendingOnly) {
                query = query.eq('status', 'pending');
            }

            const riderResult = await query;
            let riderRows: Partial<Rider>[] | null = riderResult.data;
            let riderError = riderResult.error;

            if (riderError) {
                console.warn("Full rider lookup failed; retrying with core columns.", formatSupabaseError(riderError));

                let fallbackQuery = supabase
                    .from('riders')
                    .select(fallbackRiderListColumns)
                    .order('created_at', { ascending: false });

                if (pendingOnly) {
                    fallbackQuery = fallbackQuery.eq('status', 'pending');
                }

                const fallbackResult = await fallbackQuery;
                riderRows = fallbackResult.data;
                riderError = fallbackResult.error;
            }

            if (riderError) throw riderError;

            const baseRiders = (riderRows || []) as Rider[];
            let ridersWithProfiles = baseRiders;

            const userIds = Array.from(new Set(baseRiders.map((rider) => rider.user_id).filter(Boolean)));

            if (userIds.length > 0) {
                const { data: profileRows, error: profileError } = await supabase
                    .from('profiles')
                    .select('id, first_name, last_name, phone_number, profile_picture_url')
                    .in('id', userIds);

                if (profileError) {
                    // Keep riders visible even when profiles table is restricted or relation metadata is missing.
                    console.warn("Rider profiles lookup failed:", formatSupabaseError(profileError));
                } else if (profileRows) {
                    const profileMap = new Map(
                        profileRows.map((profile) => [
                            profile.id,
                            {
                                first_name: profile.first_name,
                                last_name: profile.last_name,
                                phone_number: profile.phone_number,
                                profile_picture_url: profile.profile_picture_url,
                            },
                        ])
                    );

                    ridersWithProfiles = baseRiders.map((rider) => ({
                        ...rider,
                        profiles: profileMap.get(rider.user_id),
                    }));
                }
            }

            setRiders(ridersWithProfiles);
            setFilteredRiders(ridersWithProfiles);
        } catch (error: unknown) {
            const normalizedError = formatSupabaseError(error);
            const errorName = typeof error === "object" && error && "name" in error
                ? String((error as { name?: unknown }).name)
                : "";
            if (errorName === 'AbortError' || normalizedError.message?.includes('aborted')) return;
            console.warn("Error fetching riders:", normalizedError);
            setFetchError(normalizedError.message || "Could not load riders.");
            setRiders([]);
            setFilteredRiders([]);
        } finally {
            if (!silent) setLoading(false);
        }
    }, [pendingOnly]);

    useEffect(() => {
        fetchRiders();
    }, [fetchRiders]);

    useEffect(() => {
        const lowerSearch = searchTerm.toLowerCase();
        const filtered = riders.filter(rider =>
            rider.profiles?.first_name?.toLowerCase().includes(lowerSearch) ||
            rider.profiles?.last_name?.toLowerCase().includes(lowerSearch) ||
            rider.vehicle_plate?.toLowerCase().includes(lowerSearch) ||
            rider.vehicle_type?.toLowerCase().includes(lowerSearch)
        );
        setFilteredRiders(filtered);
        setCurrentPage(1); // Reset to first page on search
    }, [searchTerm, riders]);

    const handleApprove = async (id: string, userId?: string) => {
        try {
            setProcessingId(id);
            await approvalService.approveRider(id, userId);
            await fetchRiders(true);
            if (onUpdate) onUpdate();
            alert("Rider approved successfully.");
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : "Error approving rider";
            alert(message);
            console.error("Approve rider error:", error);
        } finally {
            setProcessingId(null);
        }
    };

    const handleReject = async (id: string) => {
        if (!confirm("Are you sure you want to reject this rider?")) return;
        try {
            setProcessingId(id);
            await approvalService.rejectRider(id);
            await fetchRiders();
            if (onUpdate) onUpdate();
            alert("Rider rejected successfully.");
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : "Error rejecting rider";
            alert(message);
            console.error("Reject rider error:", error);
        } finally {
            setProcessingId(null);
        }
    };

    const totalPages = Math.ceil(filteredRiders.length / itemsPerPage);
    const paginatedRiders = filteredRiders.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
    };

    if (loading) return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="h-64 rounded-xl bg-gray-100 animate-pulse"></div>
            ))}
        </div>
    );

    return (
        <div className="w-full space-y-6">
            {/* Search Bar */}
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <Input
                    placeholder="Search riders by name, plate number, or vehicle type..."
                    className="pl-10 h-12 text-base border-gray-200 focus:border-blue-500 rounded-xl bg-white shadow-sm"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            {fetchError && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
                    Rider data could not load: {fetchError}
                </div>
            )}

            {/* Grid View */}
            {filteredRiders.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {paginatedRiders.map((rider) => {
                        const riderName = `${rider.profiles?.first_name ?? ''} ${rider.profiles?.last_name ?? ''}`.trim()
                            || rider.vehicle_plate
                            || "Unnamed Rider";
                        return (
                        <div key={rider.id} className="group flex flex-col bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden">
                            {/* Card Header with Photo */}
                            <div className="relative h-32 bg-blue-50/50 flex items-center justify-center p-4">
                                <div className="absolute top-3 right-3 z-10">
                                    <Badge className={
                                        rider.status === 'active' ? 'bg-green-500 text-white hover:bg-green-600' :
                                            rider.status === 'pending' ? 'bg-amber-500 text-white hover:bg-amber-600' :
                                                'bg-red-500 text-white hover:bg-red-600'
                                    }>
                                        {rider.status}
                                    </Badge>
                                </div>
                                <div className="relative h-20 w-20 rounded-full border-4 border-white shadow-sm overflow-hidden bg-white">
                                    {rider.profiles?.profile_picture_url || rider.rider_photo ? (
                                        <Image
                                            src={rider.profiles?.profile_picture_url || rider.rider_photo || ''}
                                            alt="Rider"
                                            fill
                                            className="object-cover"
                                        />
                                    ) : (
                                        <div className="h-full w-full flex items-center justify-center bg-gray-100">
                                            <User className="h-8 w-8 text-gray-400" />
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Card Body */}
                            <div className="p-5 flex flex-col flex-1 gap-4">
                                <div className="text-center">
                                    <h3 className="text-lg font-bold text-[#1F2050] group-hover:text-blue-600 transition-colors">
                                        {riderName}
                                    </h3>
                                    <p className="text-sm text-gray-500 flex items-center justify-center gap-1 mt-1">
                                        <Phone className="h-3 w-3" /> {rider.profiles?.phone_number || 'No phone'}
                                    </p>
                                </div>

                                <div className="grid grid-cols-2 gap-2 text-sm bg-gray-50 p-3 rounded-xl border border-gray-100">
                                    <div className="flex flex-col">
                                        <span className="text-xs text-gray-400 uppercase font-semibold">Vehicle</span>
                                        <span className="font-medium capitalize text-gray-700">{rider.vehicle_type}</span>
                                    </div>
                                    <div className="flex flex-col text-right">
                                        <span className="text-xs text-gray-400 uppercase font-semibold">Plate #</span>
                                        <span className="font-medium font-mono text-gray-700">{rider.vehicle_plate}</span>
                                    </div>
                                </div>

                                <div className="mt-auto pt-2">
                                    <Button asChild variant="outline" className="mb-2 w-full rounded-xl h-10 font-semibold">
                                        <Link href={`/logistics/${rider.id}`}>
                                            <TrendingUp className="mr-2 h-4 w-4" />
                                            Advanced Profile
                                        </Link>
                                    </Button>
                                    <Sheet>
                                        <SheetTrigger asChild>
                                            <Button className="w-full bg-[#1F2050] text-white hover:bg-[#2a2b6b] rounded-xl h-10 shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98]">
                                                {rider.status === 'pending' ? 'Review Application' : 'View Profile'}
                                                <ExternalLink className="ml-2 h-4 w-4" />
                                            </Button>
                                        </SheetTrigger>
                                        <SheetContent className="overflow-y-auto w-full sm:w-[540px]">
                                            <SheetHeader className="mb-6">
                                                <SheetTitle className="text-2xl font-bold text-[#1F2050]">Rider Profile</SheetTitle>
                                                <SheetDescription>
                                                    Registration details and documents for verification.
                                                </SheetDescription>
                                            </SheetHeader>

                                            <div className="space-y-6">
                                                {/* Personal Details */}
                                                <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl border border-gray-100">
                                                    <div className="h-16 w-16 rounded-full bg-white border flex items-center justify-center overflow-hidden relative shadow-sm shrink-0">
                                                        {rider.rider_photo ? (
                                                            <Image src={rider.rider_photo} alt="Rider" fill className="object-cover" />
                                                        ) : (
                                                            <User className="h-8 w-8 text-gray-400" />
                                                        )}
                                                    </div>
                                                    <div className="space-y-1">
                                                        <h4 className="font-bold text-lg text-[#1F2050]">{riderName}</h4>
                                                        <p className="text-sm text-gray-600 flex items-center gap-1">
                                                            <MapPin className="h-3 w-3" /> {rider.home_address || "No address provided"}
                                                        </p>
                                                        <p className="text-sm text-gray-600 flex items-center gap-1">
                                                            <Calendar className="h-3 w-3" /> Joined {new Date(rider.created_at).toLocaleDateString()}
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* Vehicle Details */}
                                                <div className="space-y-3">
                                                    <h3 className="font-semibold text-[#1F2050] flex items-center gap-2">
                                                        <CreditCard className="h-4 w-4 text-blue-500" /> Vehicle Information
                                                    </h3>
                                                    <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-xl border border-gray-100 text-sm">
                                                        <div>
                                                            <p className="text-xs text-gray-500 mb-1">Vehicle Type</p>
                                                            <p className="font-semibold capitalize text-gray-900">{rider.vehicle_type}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-xs text-gray-500 mb-1">Plate Number</p>
                                                            <p className="font-semibold font-mono text-gray-900 bg-white px-2 py-1 rounded border inline-block">{rider.vehicle_plate}</p>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Documents Section */}
                                                <div className="space-y-4">
                                                    <h3 className="font-semibold text-[#1F2050] flex items-center gap-2">
                                                        <Shield className="h-4 w-4 text-blue-500" /> License & Documents
                                                    </h3>

                                                    <div className="space-y-1 p-4 bg-blue-50/50 border border-blue-100 rounded-xl">
                                                        <p className="text-xs text-blue-600 uppercase tracking-wide font-bold">Driving License Number</p>
                                                        <p className="font-mono text-xl font-bold text-blue-900 tracking-wider">{rider.license_number}</p>
                                                    </div>

                                                    {rider.documents ? (
                                                        <div className="grid grid-cols-1 gap-4 mt-4">
                                                            {Object.entries(rider.documents).map(([key, value]) => {
                                                                if (typeof value === 'string' && value.startsWith('http')) {
                                                                    return (
                                                                        <div key={key} className="space-y-2">
                                                                            <p className="text-sm font-medium capitalize text-gray-700">{key.replace(/_/g, ' ')}</p>
                                                                            <div className="relative h-48 w-full rounded-xl overflow-hidden border border-gray-200 bg-gray-50 group/img">
                                                                                <Image
                                                                                    src={value}
                                                                                    alt={key}
                                                                                    fill
                                                                                    className="object-contain group-hover/img:scale-105 transition-transform duration-500"
                                                                                />
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                }
                                                                return null;
                                                            })}
                                                        </div>
                                                    ) : (
                                                        <div className="p-4 bg-gray-50 text-gray-500 text-sm rounded-xl border border-dashed border-gray-200 text-center">
                                                            No other documents available
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            {rider.status === 'pending' && (
                                                <SheetFooter className="mt-8 gap-3 sm:flex-col sm:space-x-0">
                                                    <Button
                                                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white h-12 text-base shadow-lg shadow-emerald-200"
                                                        onClick={() => handleApprove(rider.id, rider.user_id)}
                                                        disabled={!!processingId}
                                                    >
                                                        {processingId === rider.id ? <div className="animate-spin mr-2 h-4 w-4 border-2 border-white rounded-full border-t-transparent" /> : <Check className="mr-2 h-5 w-5" />}
                                                        Approve Application
                                                    </Button>
                                                    <Button
                                                        variant="destructive"
                                                        className="w-full h-12 text-base"
                                                        onClick={() => handleReject(rider.id)}
                                                        disabled={!!processingId}
                                                    >
                                                        <X className="mr-2 h-5 w-5" /> Reject Application
                                                    </Button>
                                                </SheetFooter>
                                            )}
                                        </SheetContent>
                                    </Sheet>
                                </div>
                            </div>
                        </div>
                        );
                    })}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-20 bg-gray-50 rounded-3xl border border-dashed border-gray-200">
                    <div className="h-16 w-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                        <User className="h-8 w-8 text-gray-400" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900">No riders found</h3>
                    <p className="text-gray-500 mt-1 max-w-sm text-center">
                        {searchTerm ? "Try adjusting your search terms." : "There are no riders registered yet."}
                    </p>
                    {searchTerm && (
                        <Button variant="link" onClick={() => setSearchTerm("")} className="mt-2 text-blue-600">
                            Clear search
                        </Button>
                    )}
                </div>
            )}

            {totalPages > 1 && (
                <div className="mt-8 flex justify-center">
                    <Pagination>
                        <PaginationContent className="bg-white p-2 rounded-xl border shadow-sm">
                            <PaginationItem>
                                <PaginationPrevious
                                    href="#"
                                    onClick={(e) => { e.preventDefault(); if (currentPage > 1) handlePageChange(currentPage - 1); }}
                                    className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                                />
                            </PaginationItem>
                            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                                <PaginationItem key={page}>
                                    <PaginationLink
                                        href="#"
                                        isActive={currentPage === page}
                                        onClick={(e) => { e.preventDefault(); handlePageChange(page); }}
                                    >
                                        {page}
                                    </PaginationLink>
                                </PaginationItem>
                            ))}
                            <PaginationItem>
                                <PaginationNext
                                    href="#"
                                    onClick={(e) => { e.preventDefault(); if (currentPage < totalPages) handlePageChange(currentPage + 1); }}
                                    className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                                />
                            </PaginationItem>
                        </PaginationContent>
                    </Pagination>
                </div>
            )}
        </div>
    );
}

export default RiderList;
