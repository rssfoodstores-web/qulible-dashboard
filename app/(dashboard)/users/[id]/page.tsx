"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Check, ArrowLeft, MapPin, FileText, ExternalLink,
    Store, Phone, Calendar, Shield, Ban, ShieldAlert,
    Loader2, Bike, CreditCard, DollarSign
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

// ... Interfaces ...
interface Profile {
    id: string;
    first_name: string;
    last_name: string;
    phone_number: string;
    role: string;
    profile_picture_url?: string;
    created_at?: string;
    status?: string; // active, suspended, blocked
    email?: string;
}

interface RestaurantInfo {
    id: string;
    name: string;
    status: string;
    restaurant_picture_url?: string;
}

interface RiderInfo {
    id: string;
    status: string;
    vehicle_type: string;
    vehicle_plate: string;
    rider_photo?: string;
}

interface WalletData {
    totalEarnings: number;
    currentBalance: number;
    pendingPayouts: number;
    totalWithdrawn: number;
    transactions: any[];
    loading: boolean;
}

export default function UserDetailsPage({ params }: { params: Promise<{ id: string }> }) {
    const resolvedParams = use(params);
    const router = useRouter();
    const userId = resolvedParams.id;

    const [user, setUser] = useState<Profile | null>(null);
    const [loading, setLoading] = useState(true);

    // Related Data State
    const [userRestaurant, setUserRestaurant] = useState<RestaurantInfo | null>(null);
    const [userRider, setUserRider] = useState<RiderInfo | null>(null);
    const [fetchingRelated, setFetchingRelated] = useState(false);

    // Wallet States
    const [restaurantWallet, setRestaurantWallet] = useState<WalletData | null>(null);
    const [riderWallet, setRiderWallet] = useState<WalletData | null>(null);
    const [generalWallet, setGeneralWallet] = useState<WalletData | null>(null);
    useEffect(() => {
        let isMounted = true;

        const fetchUserProfile = async () => {
            try {
                setLoading(true);
                const { data, error } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', userId)
                    .single();

                if (error) throw error;
                if (isMounted) setUser(data);

                // If user found, fetch related info independently
                if (data) {
                    fetchRestaurantData(data.id);
                    fetchRiderData(data.id);
                    fetchGeneralWallet(data.id);
                }
            } catch (error) {
                console.error("Error fetching user:", error);
                toast.error("Failed to fetch user details");
                // router.push('/users'); // Keep on page for debugging
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        fetchUserProfile();

        return () => { isMounted = false; };
    }, [userId, router]);

    const fetchRestaurantData = async (id: string) => {
        setFetchingRelated(true);
        // Note: We'll need better loading state management if we want to show separate spinners, 
        // but for now let's just ensure they don't block each other.

        try {
            // Fetch Restaurant
            const { data, error } = await supabase
                .from('restaurants')
                .select('id, name, status, restaurant_picture_url')
                .eq('owner_id', id)
                .maybeSingle();

            if (!error && data) {
                setUserRestaurant(data);
                fetchWalletData(id, 'restaurant', data.id);
            }
        } catch (err) {
            console.error("Error fetching restaurant info:", err);
        } finally {
            // We might want to handle global loading state smarter, but for now this is okay 
            // as long as we don't rely on 'fetchingRelated' to hide the entire section prematurely.
            setFetchingRelated(false);
        }
    };

    const fetchRiderData = async (id: string) => {
        setFetchingRelated(true);
        try {
            // Fetch Rider
            const { data, error } = await supabase
                .from('riders')
                .select('id, status, vehicle_type, vehicle_plate, rider_photo')
                .eq('user_id', id)
                .maybeSingle();

            if (!error && data) {
                setUserRider(data);
                fetchWalletData(id, 'rider', data.id);
            }
        } catch (err) {
            console.error("Error fetching rider info:", err);
        } finally {
            setFetchingRelated(false);
        }
    };

    const fetchGeneralWallet = async (userId: string) => {
        setGeneralWallet({
            totalEarnings: 0,
            currentBalance: 0,
            pendingPayouts: 0,
            totalWithdrawn: 0,
            transactions: [],
            loading: true
        });

        try {
            const { data: withdrawalData } = await supabase
                .from('withdrawals')
                .select('*')
                .eq('user_id', userId)
                .order('created_at', { ascending: false });

            const withdrawals = withdrawalData || [];

            const pendingPayouts = withdrawals
                .filter(w => w.status === 'pending')
                .reduce((sum, w) => sum + (Number(w.amount) || 0), 0);

            const totalWithdrawn = withdrawals
                .filter(w => w.status === 'approved')
                .reduce((sum, w) => sum + (Number(w.amount) || 0), 0);

            setGeneralWallet({
                totalEarnings: 0, // Cannot calculate without profile roles
                currentBalance: 0, // Cannot calculate
                pendingPayouts,
                totalWithdrawn,
                transactions: withdrawals,
                loading: false
            });

        } catch (error) {
            console.error("Error fetching general wallet:", error);
            setGeneralWallet({
                totalEarnings: 0,
                currentBalance: 0,
                pendingPayouts: 0,
                totalWithdrawn: 0,
                transactions: [],
                loading: false
            });
        }
    };


    const fetchWalletData = async (userId: string, type: 'restaurant' | 'rider', entityId: string) => {
        const initialWalletState = {
            totalEarnings: 0,
            currentBalance: 0,
            pendingPayouts: 0,
            totalWithdrawn: 0,
            transactions: [],
            loading: true
        };

        if (type === 'restaurant') setRestaurantWallet(initialWalletState);
        if (type === 'rider') setRiderWallet(initialWalletState);

        try {
            let totalEarnings = 0;
            let withdrawals: any[] = [];

            // 1. Calculate Earnings
            if (type === 'restaurant') {
                const { data: orders } = await supabase
                    .from('orders')
                    .select('total_amount')
                    .eq('restaurant_id', entityId)
                    .eq('status', 'delivered');

                totalEarnings = orders?.reduce((sum, order) => sum + (Number(order.total_amount) || 0), 0) || 0;
            } else if (type === 'rider') {
                // Try to fetch delivery_fee first
                const { data: orders } = await supabase
                    .from('orders')
                    .select('delivery_fee, total_amount')
                    .eq('rider_id', entityId)
                    .eq('status', 'delivered');

                if (orders) {
                    totalEarnings = orders.reduce((sum, order) => {
                        if (order.delivery_fee !== undefined && order.delivery_fee !== null) {
                            return sum + (Number(order.delivery_fee) || 0);
                        }
                        return sum + 0;
                    }, 0);
                }
            }

            // 2. Fetch Transactions (Withdrawals)
            const { data: withdrawalData } = await supabase
                .from('withdrawals')
                .select('*')
                .eq('user_id', userId)
                .order('created_at', { ascending: false });

            withdrawals = withdrawalData || [];
            const pendingPayouts = withdrawals
                .filter(w => w.status === 'pending')
                .reduce((sum, w) => sum + (Number(w.amount) || 0), 0);

            const totalWithdrawn = withdrawals
                .filter(w => w.status === 'approved')
                .reduce((sum, w) => sum + (Number(w.amount) || 0), 0);

            // 3. Current Balance
            const currentBalance = totalEarnings - totalWithdrawn;

            const walletResult = {
                totalEarnings,
                currentBalance,
                pendingPayouts,
                transactions: withdrawals,
                totalWithdrawn,
                loading: false
            };

            if (type === 'restaurant') setRestaurantWallet(walletResult);
            if (type === 'rider') setRiderWallet(walletResult);

        } catch (error) {
            console.error(`Error fetching ${type} wallet:`, error);
            const errorState = {
                totalEarnings: 0,
                currentBalance: 0,
                pendingPayouts: 0,
                totalWithdrawn: 0,
                transactions: [],
                loading: false
            };
            if (type === 'restaurant') setRestaurantWallet(errorState);
            if (type === 'rider') setRiderWallet(errorState);
        }
    };

    const updateUserStatus = async (newStatus: string) => {
        if (!user) return;
        try {
            const { error } = await supabase
                .from('profiles')
                .update({ status: newStatus })
                .eq('id', user.id);

            if (error) throw error;

            toast.success(`User status updated to ${newStatus}`);
            setUser({ ...user, status: newStatus });
        } catch (error) {
            console.error("Error updating status:", error);
            toast.error("Failed to update status");
        }
    };

    const updateUserRole = async (newRole: string) => {
        if (!user) return;
        try {
            const { error } = await supabase
                .from('profiles')
                .update({ role: newRole })
                .eq('id', user.id);

            if (error) throw error;

            toast.success(`User role updated to ${newRole}`);
            setUser({ ...user, role: newRole });
        } catch (error) {
            console.error("Error updating role:", error);
            toast.error("Failed to update role");
        }
    };

    // Render Helpers
    const renderStatusBadge = (status?: string) => {
        const s = status?.toLowerCase() || 'active';
        switch (s) {
            case 'active': return <Badge className="bg-emerald-100 text-emerald-700 border-0">Active</Badge>;
            case 'suspended': return <Badge className="bg-amber-100 text-amber-700 border-0">Suspended</Badge>;
            case 'blocked': return <Badge className="bg-red-100 text-red-700 border-0">Blocked</Badge>;
            default: return <Badge variant="outline" className="text-gray-500 capitalize">{s}</Badge>;
        }
    };

    const renderRoleBadge = (role: string) => {
        switch (role) {
            case 'admin': return <Badge className="bg-purple-100 text-purple-700 border-purple-200">Admin</Badge>;
            case 'restaurant': return <Badge className="bg-blue-100 text-blue-700 border-blue-200">Restaurant</Badge>;
            case 'rider': return <Badge className="bg-orange-100 text-orange-700 border-orange-200">Rider</Badge>;
            default: return <Badge variant="secondary" className="text-gray-500">User</Badge>;
        }
    };

    const renderWalletSection = (data: WalletData | null, title: string) => (
        <div className="mt-4">
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
                <h5 className="text-xs font-semibold uppercase text-gray-500 mb-3 flex items-center gap-1">
                    <CreditCard className="h-3 w-3" /> {title}
                </h5>
                {data?.loading ? (
                    <Loader2 className="h-4 w-4 animate-spin text-gray-400 mx-auto" />
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-white p-3 rounded border border-gray-100 shadow-sm">
                            <p className="text-xs text-gray-400 uppercase">Total Earnings</p>
                            <p className="text-lg font-bold text-emerald-600">₦{data?.totalEarnings.toLocaleString() ?? '0'}</p>
                        </div>
                        <div className="bg-white p-3 rounded border border-gray-100 shadow-sm">
                            <p className="text-xs text-gray-400 uppercase">Current Balance</p>
                            <p className="text-lg font-bold text-gray-900">₦{data?.currentBalance.toLocaleString() ?? '0'}</p>
                        </div>
                        <div className="bg-white p-3 rounded border border-gray-100 shadow-sm">
                            <p className="text-xs text-gray-400 uppercase">Pending Payout</p>
                            <p className="text-lg font-bold text-amber-600">₦{data?.pendingPayouts.toLocaleString() ?? '0'}</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!user) return null;

    return (
        <div className="space-y-6 max-w-5xl mx-auto py-6 px-4 md:px-6">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => router.back()}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <h1 className="text-2xl font-bold tracking-tight">User Details</h1>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Main Profile Card */}
                <Card className="md:col-span-1 h-fit">
                    <CardHeader className="text-center">
                        <div className="mx-auto mb-4">
                            <Avatar className="h-32 w-32 border-4 border-gray-50 shadow-md">
                                <AvatarImage src={user.profile_picture_url} />
                                <AvatarFallback className="text-4xl bg-slate-100">{user.first_name?.[0]}{user.last_name?.[0]}</AvatarFallback>
                            </Avatar>
                        </div>
                        <CardTitle>{user.first_name} {user.last_name}</CardTitle>
                        <CardDescription>{user.email}</CardDescription>
                        <div className="flex justify-center gap-2 mt-2">
                            {renderRoleBadge(user.role)}
                            {renderStatusBadge(user.status)}
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                                <Phone className="h-4 w-4" /> {user.phone_number}
                            </div>
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                                <Calendar className="h-4 w-4" /> Joined {new Date(user.created_at || '').toLocaleDateString()}
                            </div>
                        </div>
                        <div className="pt-4 border-t space-y-2">
                            <p className="text-xs font-semibold text-gray-500 uppercase">Actions</p>
                            <Button variant="outline" className="w-full justify-start text-amber-600 border-amber-200 hover:bg-amber-50" onClick={() => updateUserStatus('suspended')}>
                                <Ban className="mr-2 h-4 w-4" /> Suspend User
                            </Button>
                            <Button variant="outline" className="w-full justify-start text-red-600 border-red-200 hover:bg-red-50" onClick={() => updateUserStatus('blocked')}>
                                <ShieldAlert className="mr-2 h-4 w-4" /> Block User
                            </Button>
                            {user.status !== 'active' && (
                                <Button variant="outline" className="w-full justify-start text-emerald-600 border-emerald-200 hover:bg-emerald-50" onClick={() => updateUserStatus('active')}>
                                    <Check className="mr-2 h-4 w-4" /> Activate User
                                </Button>
                            )}
                            <Button variant="outline" className="w-full justify-start text-purple-600 border-purple-200 hover:bg-purple-50" onClick={() => updateUserRole('admin')}>
                                <Shield className="mr-2 h-4 w-4" /> Make Admin
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {/* Details Tabs */}
                <div className="md:col-span-2">
                    <Tabs defaultValue="registrations" className="w-full">
                        <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="registrations">Registrations & Wallet</TabsTrigger>
                            <TabsTrigger value="activity">Activity Log</TabsTrigger>
                        </TabsList>

                        <TabsContent value="registrations" className="space-y-6 mt-6">

                            {/* General Wallet Overview - Always Visible */}
                            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
                                <div className="bg-gray-50/50 border-b border-gray-100 px-6 py-4">
                                    <div className="flex items-center gap-2">
                                        <CreditCard className="h-5 w-5 text-gray-700" />
                                        <h3 className="text-lg font-semibold text-gray-900">Financial Overview</h3>
                                    </div>
                                </div>
                                <div className="p-6">
                                    {generalWallet?.loading ? (
                                        <div className="flex justify-center py-4">
                                            <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                                        </div>
                                    ) : (
                                        <div className="space-y-6">
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div className="bg-amber-50 p-4 rounded-lg border border-amber-100">
                                                    <p className="text-xs text-amber-600 font-medium uppercase mb-1">Pending Payouts</p>
                                                    <p className="text-2xl font-bold text-amber-700">₦{generalWallet?.pendingPayouts.toLocaleString() ?? '0'}</p>
                                                    <p className="text-xs text-amber-600/80 mt-1">Waiting for approval</p>
                                                </div>
                                                <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
                                                    <p className="text-xs text-gray-500 font-medium uppercase mb-1">Total Withdrawn</p>
                                                    <p className="text-2xl font-bold text-gray-700">₦{generalWallet?.totalWithdrawn.toLocaleString() ?? '0'}</p>
                                                    <p className="text-xs text-gray-400 mt-1">Lifetime approved withdrawals</p>
                                                </div>
                                            </div>

                                            <div>
                                                <h4 className="text-sm font-semibold text-gray-900 mb-3">Recent Transactions</h4>
                                                {generalWallet?.transactions && generalWallet.transactions.length > 0 ? (
                                                    <div className="border rounded-lg overflow-hidden">
                                                        <table className="w-full text-sm text-left">
                                                            <thead className="bg-gray-50 text-gray-500 border-b">
                                                                <tr>
                                                                    <th className="px-4 py-2 font-medium">Date</th>
                                                                    <th className="px-4 py-2 font-medium">Amount</th>
                                                                    <th className="px-4 py-2 font-medium">Status</th>
                                                                    <th className="px-4 py-2 font-medium">Method</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody className="divide-y">
                                                                {generalWallet.transactions.slice(0, 5).map((tx: any) => (
                                                                    <tr key={tx.id} className="hover:bg-gray-50">
                                                                        <td className="px-4 py-2 text-gray-600">{new Date(tx.created_at).toLocaleDateString()}</td>
                                                                        <td className="px-4 py-2 font-medium">₦{Number(tx.amount).toLocaleString()}</td>
                                                                        <td className="px-4 py-2">
                                                                            <Badge variant="outline" className={
                                                                                tx.status === 'approved' ? 'text-emerald-600 bg-emerald-50 border-emerald-100' :
                                                                                    tx.status === 'pending' ? 'text-amber-600 bg-amber-50 border-amber-100' :
                                                                                        'text-red-600 bg-red-50 border-red-100'
                                                                            }>
                                                                                {tx.status}
                                                                            </Badge>
                                                                        </td>
                                                                        <td className="px-4 py-2 text-gray-500 capitalize">{tx.method || 'Bank Transfer'}</td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                ) : (
                                                    <p className="text-sm text-gray-500 italic">No transactions found.</p>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {fetchingRelated && (
                                <div className="flex flex-col items-center justify-center py-8">
                                    <Loader2 className="h-6 w-6 animate-spin text-gray-400 mb-2" />
                                    <p className="text-xs text-gray-500">Checking for other profiles...</p>
                                </div>
                            )}

                            {/* Restaurant Card */}
                            {!fetchingRelated && userRestaurant && (
                                <Card>
                                    <CardHeader className="bg-blue-50/50 border-b border-blue-100 pb-4">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <Store className="h-5 w-5 text-blue-600" />
                                                <CardTitle className="text-lg text-blue-900">Restaurant Owner</CardTitle>
                                            </div>
                                            {renderStatusBadge(userRestaurant.status)}
                                        </div>
                                    </CardHeader>
                                    <CardContent className="pt-6">
                                        <div className="flex gap-4 items-start">
                                            {userRestaurant.restaurant_picture_url ? (
                                                <img src={userRestaurant.restaurant_picture_url} className="h-20 w-20 object-cover rounded-lg border" alt="Restaurant" />
                                            ) : (
                                                <div className="h-20 w-20 bg-gray-100 rounded-lg flex items-center justify-center">
                                                    <Store className="h-8 w-8 text-gray-300" />
                                                </div>
                                            )}
                                            <div>
                                                <h3 className="font-bold text-xl text-gray-900">{userRestaurant.name}</h3>
                                                <p className="text-sm text-gray-500">ID: {userRestaurant.id}</p>
                                                {/* Only show earnings here as it is specific to restaurant */}
                                                <div className="mt-2 text-sm text-gray-600">
                                                    Total Revenue: <span className="font-medium text-emerald-600">₦{restaurantWallet?.totalEarnings.toLocaleString() || '0'}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            )}

                            {/* Rider Card */}
                            {!fetchingRelated && userRider && (
                                <Card>
                                    <CardHeader className="bg-orange-50/50 border-b border-orange-100 pb-4">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <Bike className="h-5 w-5 text-orange-600" />
                                                <CardTitle className="text-lg text-orange-900">Rider Profile</CardTitle>
                                            </div>
                                            {renderStatusBadge(userRider.status)}
                                        </div>
                                    </CardHeader>
                                    <CardContent className="pt-6">
                                        <div className="flex gap-4 items-start">
                                            {userRider.rider_photo ? (
                                                <img src={userRider.rider_photo} className="h-20 w-20 object-cover rounded-lg border" alt="Rider" />
                                            ) : (
                                                <div className="h-20 w-20 bg-gray-100 rounded-lg flex items-center justify-center">
                                                    <Bike className="h-8 w-8 text-gray-300" />
                                                </div>
                                            )}
                                            <div>
                                                <h3 className="font-bold text-xl text-gray-900 capitalize">{userRider.vehicle_type} Rider</h3>
                                                <p className="text-sm text-gray-500 font-mono bg-gray-100 px-2 py-1 rounded inline-block mt-2">
                                                    {userRider.vehicle_plate}
                                                </p>
                                                {/* Only show earnings here as it is specific to rider */}
                                                <div className="mt-2 text-sm text-gray-600">
                                                    Total Earnings: <span className="font-medium text-emerald-600">₦{riderWallet?.totalEarnings.toLocaleString() || '0'}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            )}
                        </TabsContent>

                        <TabsContent value="activity">
                            <div className="py-12 text-center border rounded-lg bg-gray-50 border-dashed">
                                <p className="text-gray-500">Activity log coming soon...</p>
                            </div>
                        </TabsContent>
                    </Tabs>
                </div>
            </div>
        </div>
    );
}
