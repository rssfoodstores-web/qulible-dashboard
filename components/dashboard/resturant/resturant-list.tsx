"use client";

import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Check, X, Eye, MapPin, FileText, ExternalLink,
  Search, Store, Phone, Calendar, ChefHat,
  ChevronLeft, ChevronRight, AlertCircle,
  DollarSign, CreditCard, ArrowUpRight, TrendingUp
} from "lucide-react";
import { approvalService } from "@/lib/approvals";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { LoadingAnimation } from "@/components/ui/loading-screen";

interface Restaurant {
  id: string;
  owner_id?: string;
  name: string;
  phone_number: string;
  cuisine_type: string;
  status: string;
  created_at: string;
  address: string;
  latitude?: number;
  longitude?: number;
  business_license_url?: string;
  owner_identification_url?: string;
  restaurant_picture_url?: string;
  logo_url?: string;
  short_description?: string;
  business_registration_number?: string;
  is_open?: boolean;
}

interface TransactionRow {
  id: string;
  wallet_id: string;
  amount: number | string | null;
  type: string | null;
  description: string | null;
  reference: string | null;
  created_at: string | null;
}

interface WalletData {
  totalEarnings: number;
  currentBalance: number;
  pendingPayouts: number;
  transactions: TransactionRow[];
  loading: boolean;
}

interface ResturantListProps {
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
  inactive: {
    label: "Inactive",
    className: "bg-gray-100 text-gray-500 border-gray-200",
    dotColor: "bg-gray-500",
  },
};

const ResturantList = ({ pendingOnly = false, onUpdate }: ResturantListProps) => {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const itemsPerPage = 9;

  const [walletData, setWalletData] = useState<Record<string, WalletData>>({});

  const fetchWalletData = async (restaurantId: string) => {
    if (walletData[restaurantId]) return; // Already fetched

    setWalletData(prev => ({
      ...prev,
      [restaurantId]: { ...prev[restaurantId], loading: true }
    }));

    try {
      const [{ data: wallets, error: walletsError }, { data: orders, error: ordersError }] = await Promise.all([
        supabase
          .from("wallets")
          .select("id,balance,type")
          .eq("restaurant_id", restaurantId),
        supabase
          .from("orders")
          .select("total_amount,status")
          .eq("restaurant_id", restaurantId)
          .eq("status", "delivered"),
      ]);

      if (walletsError) throw walletsError;
      if (ordersError) throw ordersError;

      const totalEarnings = orders?.reduce((sum, order) => sum + (Number(order.total_amount) || 0), 0) || 0;
      const linkedWallets = wallets || [];
      const walletIds = linkedWallets.map((wallet) => wallet.id);
      const currentBalance = linkedWallets.reduce((sum, wallet) => sum + (Number(wallet.balance) || 0), 0);

      let transactions: TransactionRow[] = [];
      if (walletIds.length > 0) {
        const { data: transactionRows, error: transactionError } = await supabase
          .from("transactions")
          .select("id,wallet_id,amount,type,description,reference,created_at")
          .in("wallet_id", walletIds)
          .order("created_at", { ascending: false })
          .limit(25);

        if (transactionError) throw transactionError;
        transactions = transactionRows || [];
      }

      const pendingPayouts = transactions
        .filter((transaction) => transaction.type === "debit" && /pending/i.test(transaction.description || ""))
        .reduce((sum, transaction) => sum + (Number(transaction.amount) || 0), 0);

      setWalletData(prev => ({
        ...prev,
        [restaurantId]: {
          totalEarnings,
          currentBalance,
          pendingPayouts,
          transactions,
          loading: false
        }
      }));

    } catch (error) {
      console.error("Error fetching wallet data:", error);
      setWalletData(prev => ({
        ...prev,
        [restaurantId]: {
          totalEarnings: 0,
          currentBalance: 0,
          pendingPayouts: 0,
          transactions: [],
          loading: false
        } // Set to safe default on error
      }));
    }
  };

  const fetchRestaurants = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      let query = supabase
        .from("restaurants")
        .select("id,owner_id,name,phone_number,cuisine_type,status,created_at,address,latitude,longitude,business_license_url,owner_identification_url,restaurant_picture_url,logo_url,short_description,business_registration_number,is_open")
        .order("created_at", { ascending: false });

      if (pendingOnly) {
        query = query.eq("status", "pending");
      }

      const { data, error } = await query;
      if (error) throw error;
      setRestaurants(data || []);
    } catch (error) {
      console.error("Error fetching restaurants:", error);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchRestaurants();
  }, [pendingOnly]);

  const filteredRestaurants = useMemo(() => {
    if (!searchQuery.trim()) return restaurants;
    const q = searchQuery.toLowerCase();
    return restaurants.filter(
      (r) =>
        r.name?.toLowerCase().includes(q) ||
        r.cuisine_type?.toLowerCase().includes(q) ||
        r.address?.toLowerCase().includes(q)
    );
  }, [restaurants, searchQuery]);

  const totalPages = Math.ceil(filteredRestaurants.length / itemsPerPage);
  const paginatedRestaurants = filteredRestaurants.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  const handleApprove = async (id: string, ownerId?: string) => {
    try {
      setProcessingId(id);
      await approvalService.approveRestaurant(id, ownerId);
      await fetchRestaurants(true);
      if (onUpdate) onUpdate();
    } catch (error) {
      alert("Error approving restaurant");
      console.error(error);
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (id: string) => {
    if (!confirm("Are you sure you want to reject this restaurant application?")) return;
    try {
      setProcessingId(id);
      await approvalService.rejectRestaurant(id);
      await fetchRestaurants();
      if (onUpdate) onUpdate();
    } catch (error) {
      alert("Error rejecting restaurant");
      console.error(error);
    } finally {
      setProcessingId(null);
    }
  };

  const handleSuspend = async (id: string) => {
    try {
      setProcessingId(id);
      await approvalService.suspendRestaurant(id);
      await fetchRestaurants();
      if (onUpdate) onUpdate();
    } catch (error) {
      alert("Error suspending restaurant");
      console.error(error);
    } finally {
      setProcessingId(null);
    }
  };

  const handleDeactivate = async (id: string) => {
    try {
      setProcessingId(id);
      await approvalService.deactivateRestaurant(id);
      await fetchRestaurants();
      if (onUpdate) onUpdate();
    } catch (error) {
      alert("Error deactivating restaurant");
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

  // Loading state
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white/50 rounded-2xl border border-dashed border-gray-200">
        <LoadingAnimation className="h-32 w-auto mb-4" />
        <p className="text-sm font-medium text-[#F4821F] animate-pulse uppercase tracking-widest">
          Fetching Restaurants...
        </p>
      </div>
    );
  }

  return (
    <div className="w-full space-y-5">
      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search by name, cuisine, or address..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1F2050]/20 focus:border-[#1F2050]/30 transition-all shadow-sm"
        />
        {searchQuery && (
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-gray-400">
            {filteredRestaurants.length} results
          </span>
        )}
      </div>

      {/* Restaurant Cards Grid */}
      {paginatedRestaurants.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {paginatedRestaurants.map((res) => {
            const status = statusConfig[res.status] || statusConfig.pending;
            return (
              <div
                key={res.id}
                className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md hover:border-gray-200 transition-all duration-300 overflow-hidden"
              >
                {/* Card Header - Restaurant Photo or Gradient */}
                <div className="relative h-28 bg-gradient-to-br from-[#1F2050] to-indigo-700 overflow-hidden">
                  {res.restaurant_picture_url ? (
                    <img
                      src={res.restaurant_picture_url}
                      alt={res.name}
                      className="w-full h-full object-cover opacity-80 group-hover:opacity-90 group-hover:scale-105 transition-all duration-500"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-16 h-16 bg-white/10 backdrop-blur-sm rounded-2xl flex items-center justify-center border border-white/20">
                        <span className="text-2xl font-bold text-white/90">{getInitials(res.name)}</span>
                      </div>
                    </div>
                  )}
                  {/* Status Badge Overlay */}
                  <div className="absolute top-3 right-3">
                    <Badge className={`${status.className} border shadow-sm backdrop-blur-sm text-xs font-semibold`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${status.dotColor} mr-1.5 inline-block`} />
                      {status.label}
                    </Badge>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-4">
                  <h3 className="font-bold text-[#1F2050] text-base truncate mb-1">{res.name}</h3>

                  <div className="space-y-1.5 mb-4">
                    {res.cuisine_type && (
                      <p className="flex items-center gap-1.5 text-xs text-gray-500">
                        <ChefHat className="h-3 w-3 flex-shrink-0" />
                        <span className="truncate">{res.cuisine_type}</span>
                      </p>
                    )}
                    {res.address && (
                      <p className="flex items-center gap-1.5 text-xs text-gray-500">
                        <MapPin className="h-3 w-3 flex-shrink-0" />
                        <span className="truncate">{res.address}</span>
                      </p>
                    )}
                    <p className="flex items-center gap-1.5 text-xs text-gray-400">
                      <Calendar className="h-3 w-3 flex-shrink-0" />
                      {new Date(res.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </p>
                  </div>

                  {/* Action Row */}
                  <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                    {res.phone_number && (
                      <span className="flex items-center gap-1 text-xs text-gray-400">
                        <Phone className="h-3 w-3" />
                        {res.phone_number}
                      </span>
                    )}
                    <div className="ml-auto flex items-center gap-2">
                      <Button asChild variant="outline" size="sm" className="text-xs font-semibold rounded-lg">
                        <Link href={`/resturant/${res.id}`}>
                          <TrendingUp className="h-3.5 w-3.5 mr-1.5" />
                          Profile
                        </Link>
                      </Button>
                    <Sheet>
                      <SheetTrigger asChild>
                        <Button
                          size="sm"
                          className={`text-xs font-semibold rounded-lg transition-all duration-200 ${res.status === "pending"
                            ? "bg-amber-500 hover:bg-amber-600 text-white"
                            : "bg-[#1F2050] hover:bg-[#2a2b6b] text-white"
                            }`}
                        >
                          <Eye className="h-3.5 w-3.5 mr-1.5" />
                          {res.status === "pending" ? "Review" : "Details"}
                        </Button>
                      </SheetTrigger>

                      <SheetContent className="overflow-y-auto w-full sm:max-w-lg">
                        <SheetHeader className="pb-4">
                          <SheetTitle className="text-2xl font-extrabold text-[#1F2050]">{res.name}</SheetTitle>
                          <SheetDescription className="text-sm">
                            Application submitted {new Date(res.created_at).toLocaleDateString("en-US", {
                              weekday: "long",
                              month: "long",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </SheetDescription>
                        </SheetHeader>

                        <Tabs defaultValue="details" className="w-full mt-2" onValueChange={(val) => val === 'wallet' && fetchWalletData(res.id)}>
                          <TabsList className="grid w-full grid-cols-2 mb-4">
                            <TabsTrigger value="details">Details</TabsTrigger>
                            <TabsTrigger value="wallet">Wallet & Finance</TabsTrigger>
                          </TabsList>

                          <TabsContent value="details" className="space-y-6">
                            {/* Action Section for Active Restaurants */}
                            {res.status !== "pending" && (
                              <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-4">
                                <h3 className="text-sm font-bold text-[#1F2050] mb-2">Action</h3>
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-2">
                                    <Switch
                                      id={`suspend-${res.id}`}
                                      checked={res.status === "suspended"}
                                      onCheckedChange={async (checked) => {
                                        if (checked) {
                                          if (confirm(`Are you sure you want to suspend ${res.name}?`)) {
                                            await handleSuspend(res.id);
                                          }
                                        } else {
                                          // Logic to unsuspend (approve again)
                                          if (confirm(`Are you sure you want to activate ${res.name}?`)) {
                                            await handleApprove(res.id);
                                          }
                                        }
                                      }}
                                      disabled={!!processingId}
                                    />
                                    <Label htmlFor={`suspend-${res.id}`} className="text-sm font-medium text-gray-700">Suspend</Label>
                                  </div>

                                  <div className="flex items-center space-x-2">
                                    <Switch
                                      id={`deactivate-${res.id}`}
                                      checked={res.status === "inactive"}
                                      onCheckedChange={async (checked) => {
                                        if (checked) {
                                          if (confirm(`Are you sure you want to deactivate ${res.name}?`)) {
                                            await handleDeactivate(res.id);
                                          }
                                        } else {
                                          // Logic to activate
                                          if (confirm(`Are you sure you want to activate ${res.name}?`)) {
                                            await handleApprove(res.id);
                                          }
                                        }
                                      }}
                                      disabled={!!processingId}
                                    />
                                    <Label htmlFor={`deactivate-${res.id}`} className="text-sm font-medium text-gray-700">Deactivate</Label>
                                  </div>
                                </div>
                              </div>
                            )}

                            <div className="mt-4 space-y-6">
                              {/* Status */}
                              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                                <span className="text-sm font-medium text-gray-600">Status:</span>
                                <Badge className={`${status.className} border font-semibold`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${status.dotColor} mr-1.5 inline-block`} />
                                  {status.label}
                                </Badge>
                              </div>

                              {/* Restaurant Image */}
                              {res.restaurant_picture_url && (
                                <div className="space-y-2">
                                  <h3 className="text-sm font-semibold text-[#1F2050] flex items-center gap-2">
                                    <Store className="h-4 w-4" /> Restaurant Photo
                                  </h3>
                                  <div className="relative rounded-xl overflow-hidden border bg-gray-100 aspect-video">
                                    <img
                                      src={res.restaurant_picture_url}
                                      alt={res.name}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                </div>
                              )}

                              {/* Details Grid */}
                              <div className="grid grid-cols-2 gap-3">
                                <div className="p-3 bg-gray-50 rounded-xl">
                                  <p className="text-xs text-gray-500 mb-1">Cuisine</p>
                                  <p className="text-sm font-semibold text-[#1F2050]">{res.cuisine_type || "—"}</p>
                                </div>
                                <div className="p-3 bg-gray-50 rounded-xl">
                                  <p className="text-xs text-gray-500 mb-1">Phone</p>
                                  <p className="text-sm font-semibold text-[#1F2050]">{res.phone_number || "—"}</p>
                                </div>
                                {res.business_registration_number && (
                                  <div className="p-3 bg-gray-50 rounded-xl col-span-2">
                                    <p className="text-xs text-gray-500 mb-1">Business Registration</p>
                                    <p className="text-sm font-semibold text-[#1F2050]">{res.business_registration_number}</p>
                                  </div>
                                )}
                              </div>

                              {/* Location Section */}
                              <div className="space-y-2">
                                <h3 className="text-sm font-semibold text-[#1F2050] flex items-center gap-2">
                                  <MapPin className="h-4 w-4" /> Location
                                </h3>
                                <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                                  <p className="text-sm font-medium text-gray-800 mb-1">{res.address || "No address provided"}</p>
                                  {(res.latitude && res.longitude) && (
                                    <>
                                      <p className="text-xs text-gray-400 mb-3">
                                        {res.latitude?.toFixed(6)}, {res.longitude?.toFixed(6)}
                                      </p>
                                      <a
                                        href={getGoogleMapsLink(res.latitude, res.longitude)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors"
                                      >
                                        Open in Google Maps <ExternalLink className="h-3 w-3" />
                                      </a>
                                    </>
                                  )}
                                </div>
                              </div>

                              {/* Documents Section */}
                              <div className="space-y-4">
                                <h3 className="text-sm font-semibold text-[#1F2050] flex items-center gap-2">
                                  <FileText className="h-4 w-4" /> Verification Documents
                                </h3>

                                <div className="space-y-3">
                                  <div>
                                    <p className="text-xs font-medium text-gray-500 mb-2">Business License</p>
                                    {res.business_license_url ? (
                                      <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                                        <img
                                          src={res.business_license_url}
                                          alt="Business License"
                                          className="w-full h-48 object-contain bg-white"
                                        />
                                        <a
                                          href={res.business_license_url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="absolute bottom-2 right-2 flex items-center gap-1 text-xs bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-lg shadow-sm font-medium text-gray-700 hover:bg-white transition-colors"
                                        >
                                          <ExternalLink className="h-3 w-3" /> View Full
                                        </a>
                                      </div>
                                    ) : (
                                      <div className="flex items-center gap-2 p-3 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100">
                                        <AlertCircle className="h-4 w-4 flex-shrink-0" />
                                        No business license uploaded
                                      </div>
                                    )}
                                  </div>

                                  <div>
                                    <p className="text-xs font-medium text-gray-500 mb-2">Owner Identification</p>
                                    {res.owner_identification_url ? (
                                      <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                                        <img
                                          src={res.owner_identification_url}
                                          alt="Owner ID"
                                          className="w-full h-48 object-contain bg-white"
                                        />
                                        <a
                                          href={res.owner_identification_url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="absolute bottom-2 right-2 flex items-center gap-1 text-xs bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-lg shadow-sm font-medium text-gray-700 hover:bg-white transition-colors"
                                        >
                                          <ExternalLink className="h-3 w-3" /> View Full
                                        </a>
                                      </div>
                                    ) : (
                                      <div className="flex items-center gap-2 p-3 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100">
                                        <AlertCircle className="h-4 w-4 flex-shrink-0" />
                                        No identification uploaded
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Approve / Reject Footer */}
                            {res.status === "pending" && (
                              <div className="flex flex-col gap-3 pt-4 border-t mt-4">
                                <Button
                                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl py-3 transition-all duration-200"
                                  onClick={() => handleApprove(res.id, res.owner_id)}
                                  disabled={!!processingId}
                                >
                                  {processingId === res.id ? (
                                    <LoadingAnimation className="h-4 w-4" />
                                  ) : (
                                    <Check className="mr-2 h-4 w-4" />
                                  )}
                                  Approve Application
                                </Button>
                                <Button
                                  variant="outline"
                                  className="w-full border-red-200 text-red-600 hover:bg-red-50 font-semibold rounded-xl py-3 transition-all duration-200"
                                  onClick={() => handleReject(res.id)}
                                  disabled={!!processingId}
                                >
                                  {processingId === res.id ? (
                                    <LoadingAnimation className="h-4 w-4" />
                                  ) : (
                                    <X className="mr-2 h-4 w-4" />
                                  )}
                                  Reject Application
                                </Button>
                              </div>
                            )}
                          </TabsContent>

                          <TabsContent value="wallet" className="space-y-4">
                            {walletData[res.id]?.loading ? (
                              <div className="flex flex-col items-center justify-center p-12 bg-gray-50/50 rounded-2xl border border-dashed border-gray-200">
                                <LoadingAnimation className="h-20 w-auto mb-2" />
                                <p className="text-xs font-semibold text-[#F4821F] animate-pulse">
                                  Syncing Ledger...
                                </p>
                              </div>
                            ) : (
                              <>
                                <div className="p-5 rounded-2xl bg-gradient-to-br from-[#1F2050] to-[#2d2e6a] text-white shadow-lg">
                                  <p className="text-sm opacity-80 mb-1 flex items-center gap-2">
                                    <CreditCard className="h-4 w-4" /> Current Balance
                                  </p>
                                  <h3 className="text-3xl font-bold tracking-tight">
                                    ₦{walletData[res.id]?.currentBalance?.toLocaleString() ?? '0'}
                                  </h3>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                  <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                                    <p className="text-xs text-emerald-600 flex items-center gap-1.5 mb-1 font-semibold">
                                      <ArrowUpRight className="h-3.5 w-3.5" /> Total Income
                                    </p>
                                    <p className="font-bold text-[#1F2050] text-lg">
                                      ₦{walletData[res.id]?.totalEarnings?.toLocaleString() ?? '0'}
                                    </p>
                                  </div>
                                  <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100">
                                    <p className="text-xs text-amber-600 flex items-center gap-1.5 mb-1 font-semibold">
                                      <DollarSign className="h-3.5 w-3.5" /> Pending Payout
                                    </p>
                                    <p className="font-bold text-[#1F2050] text-lg">
                                      ₦{walletData[res.id]?.pendingPayouts?.toLocaleString() ?? '0'}
                                    </p>
                                  </div>
                                </div>

                                <div>
                                  <h4 className="text-sm font-bold text-[#1F2050] mb-3 flex items-center gap-2">
                                    <FileText className="h-4 w-4 text-gray-400" /> Recent Transactions
                                  </h4>
                                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                                    {(walletData[res.id]?.transactions?.length ?? 0) > 0 ? (
                                      walletData[res.id]?.transactions.slice(0, 5).map((tx) => (
                                        <div key={tx.id} className="flex justify-between items-center p-3 text-sm bg-gray-50 border border-gray-100 rounded-xl">
                                          <div>
                                            <p className="font-semibold text-gray-700">{tx.description || tx.reference || "Wallet transaction"}</p>
                                            <p className="text-xs text-gray-400">{tx.created_at ? new Date(tx.created_at).toLocaleDateString() : "No date"}</p>
                                          </div>
                                          <div className="text-right">
                                            <p className={`font-bold ${tx.type === "debit" ? "text-red-500" : "text-emerald-600"}`}>
                                              {tx.type === "debit" ? "-" : "+"}₦{Number(tx.amount || 0).toLocaleString()}
                                            </p>
                                            <Badge variant="outline" className={`text-[10px] h-5 ${tx.type === "debit" ? "bg-red-50 text-red-700 border-red-200" : "bg-green-50 text-green-700 border-green-200"}`}>
                                              {tx.type || "entry"}
                                            </Badge>
                                          </div>
                                        </div>
                                      ))
                                    ) : (
                                      <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                                        <p className="text-xs text-gray-400">No transactions found</p>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </>
                            )}
                          </TabsContent>
                        </Tabs>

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
        /* Empty State */
        <div className="flex flex-col items-center justify-center py-20 px-6 bg-white rounded-2xl border border-gray-100">
          <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
            <Store className="h-8 w-8 text-gray-300" />
          </div>
          <h3 className="text-lg font-bold text-[#1F2050] mb-1">
            {pendingOnly ? "No pending applications" : "No restaurants found"}
          </h3>
          <p className="text-sm text-gray-400 text-center max-w-xs">
            {pendingOnly
              ? "All restaurant applications have been reviewed. Check back later for new submissions."
              : searchQuery
                ? `No restaurants match "${searchQuery}". Try a different search term.`
                : "No restaurants have been registered on the platform yet."}
          </p>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-gray-400">
            Showing {(currentPage - 1) * itemsPerPage + 1}–
            {Math.min(currentPage * itemsPerPage, filteredRestaurants.length)} of{" "}
            {filteredRestaurants.length}
          </p>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              className="h-8 w-8 p-0 rounded-lg"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => p - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <Button
                key={page}
                variant={currentPage === page ? "default" : "outline"}
                size="sm"
                className={`h-8 w-8 p-0 rounded-lg text-xs font-medium ${currentPage === page ? "bg-[#1F2050] text-white" : ""
                  }`}
                onClick={() => setCurrentPage(page)}
              >
                {page}
              </Button>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="h-8 w-8 p-0 rounded-lg"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResturantList;
