"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LoadingAnimation } from "@/components/ui/loading-screen";
import {
    Check, Eye, Search, MoreHorizontal, Shield, Ban, ShieldAlert,
} from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";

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
}

const UserList = () => {
    const router = useRouter();
    const [users, setUsers] = useState<Profile[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [currentPage, setCurrentPage] = useState(1);

    const fetchUsers = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setUsers(data || []);
        } catch (error) {
            console.error("Error fetching users:", error);
            toast.error("Failed to fetch users");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const updateUserStatus = async (userId: string, newStatus: string) => {
        try {
            const { error } = await supabase
                .from('profiles')
                .update({ status: newStatus })
                .eq('id', userId);

            if (error) throw error;

            toast.success(`User status updated to ${newStatus}`);

            // Update local stats only to avoid full refetch flicker
            setUsers(users.map(u => u.id === userId ? { ...u, status: newStatus } : u));
        } catch (error) {
            console.error("Error updating status:", error);
            toast.error("Failed to update status");
        }
    };

    const updateUserRole = async (userId: string, newRole: string) => {
        try {
            const { error } = await supabase
                .from('profiles')
                .update({ role: newRole })
                .eq('id', userId);

            if (error) throw error;

            toast.success(`User role updated to ${newRole}`);
            // Update local state
            setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u));
        } catch (error) {
            console.error("Error updating role:", error);
            toast.error("Failed to update role");
        }
    };


    // Filter users
    const filteredUsers = useMemo(() => {
        if (!searchQuery) return users;
        const lowerQuery = searchQuery.toLowerCase();
        return users.filter(user =>
            user.first_name?.toLowerCase().includes(lowerQuery) ||
            user.last_name?.toLowerCase().includes(lowerQuery) ||
            user.phone_number?.includes(lowerQuery) ||
            user.role?.toLowerCase().includes(lowerQuery)
        );
    }, [users, searchQuery]);

    // Pagination
    const totalPages = Math.ceil(filteredUsers.length / rowsPerPage);
    const paginatedUsers = filteredUsers.slice(
        (currentPage - 1) * rowsPerPage,
        currentPage * rowsPerPage
    );


    // Render Helpers
    const renderStatusBadge = (status?: string) => {
        const s = status?.toLowerCase() || 'active'; // Default to active if missing for now
        switch (s) {
            case 'active': return <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-200 border-0">Active</Badge>;
            case 'suspended': return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-200 border-0">Suspended</Badge>;
            case 'blocked': return <Badge className="bg-red-100 text-red-700 hover:bg-red-200 border-0">Blocked</Badge>;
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

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold tracking-tight">User Management</h2>
            </div>

            <div className="flex items-center py-4 gap-2">
                <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <input
                        type="text"
                        placeholder="Search users..."
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 pl-9 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            </div>

            <div className="rounded-md border bg-white">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-[80px]">Image</TableHead>
                            <TableHead>Name</TableHead>
                            <TableHead>Phone</TableHead>
                            <TableHead>Role</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={6} className="h-64">
                                    <div className="flex flex-col items-center justify-center">
                                        <LoadingAnimation className="h-32 w-auto mb-4" />
                                        <p className="text-sm font-medium text-[#F4821F] animate-pulse uppercase tracking-widest">
                                            Indexing User Records...
                                        </p>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : paginatedUsers.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} className="h-24 text-center">
                                    No users found.
                                </TableCell>
                            </TableRow>
                        ) : (
                            paginatedUsers.map((user) => (
                                <TableRow key={user.id} className="cursor-pointer hover:bg-gray-50" onClick={() => router.push(`/users/${user.id}`)}>
                                    <TableCell>
                                        <Avatar>
                                            <AvatarImage src={user.profile_picture_url} />
                                            <AvatarFallback>{user.first_name?.[0]}{user.last_name?.[0]}</AvatarFallback>
                                        </Avatar>
                                    </TableCell>
                                    <TableCell className="font-medium">
                                        {user.first_name} {user.last_name}
                                    </TableCell>
                                    <TableCell>{user.phone_number}</TableCell>
                                    <TableCell>{renderRoleBadge(user.role)}</TableCell>
                                    <TableCell>{renderStatusBadge(user.status)}</TableCell>
                                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" className="h-8 w-8 p-0">
                                                    <span className="sr-only">Open menu</span>
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                <DropdownMenuItem onClick={() => router.push(`/users/${user.id}`)}>
                                                    <Eye className="mr-2 h-4 w-4" /> View Details
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem onClick={() => updateUserStatus(user.id, 'suspended')} className="text-amber-600">
                                                    <Ban className="mr-2 h-4 w-4" /> Suspend
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => updateUserStatus(user.id, 'blocked')} className="text-red-600">
                                                    <ShieldAlert className="mr-2 h-4 w-4" /> Block
                                                </DropdownMenuItem>
                                                {user.status !== 'active' && (
                                                    <DropdownMenuItem onClick={() => updateUserStatus(user.id, 'active')} className="text-emerald-600">
                                                        <Check className="mr-2 h-4 w-4" /> Re-activate
                                                    </DropdownMenuItem>
                                                )}
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem onClick={() => updateUserRole(user.id, 'admin')}>
                                                    <Shield className="mr-2 h-4 w-4" /> Make Admin
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <Pagination className="justify-end">
                    <PaginationContent>
                        <PaginationItem>
                            <PaginationPrevious
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                            />
                        </PaginationItem>
                        <PaginationItem>
                            <PaginationLink>{currentPage}</PaginationLink>
                        </PaginationItem>
                        <PaginationItem>
                            <PaginationNext
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                className={currentPage === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                            />
                        </PaginationItem>
                    </PaginationContent>
                </Pagination>
            )}
        </div>
    );
};

export default UserList;
