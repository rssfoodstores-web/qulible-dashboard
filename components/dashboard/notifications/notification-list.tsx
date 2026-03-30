"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Bell, User, Search } from "lucide-react";
import { LoadingAnimation } from "@/components/ui/loading-screen";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface NotificationRecord {
    id: string;
    title: string;
    message: string;
    type: string;
    created_at: string;
    recipient_role: string;
    profiles: {
        first_name: string;
        last_name: string;
    };
}

export function NotificationList() {
    const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");

    useEffect(() => {
        fetchNotifications();
    }, []);

    const fetchNotifications = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from("notifications")
                .select(`
          *,
          profiles:user_id(first_name, last_name)
        `)
                .order("created_at", { ascending: false })
                .limit(50);

            if (error) throw error;
            setNotifications(data as any || []);
        } catch (error) {
            console.error("Error fetching notifications:", error);
        } finally {
            setLoading(false);
        }
    };

    const filtered = notifications.filter(n =>
        n.title.toLowerCase().includes(search.toLowerCase()) ||
        n.message.toLowerCase().includes(search.toLowerCase()) ||
        `${n.profiles?.first_name} ${n.profiles?.last_name}`.toLowerCase().includes(search.toLowerCase())
    );

    const getTypeColor = (type: string) => {
        switch (type) {
            case 'warning': return 'bg-red-50 text-red-700 border-red-200';
            case 'promo': return 'bg-purple-50 text-purple-700 border-purple-200';
            case 'system': return 'bg-orange-50 text-orange-700 border-orange-200';
            default: return 'bg-blue-50 text-blue-700 border-blue-200';
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center p-12 bg-white/50 rounded-2xl border border-dashed border-gray-200">
                <LoadingAnimation className="h-32 w-auto mb-4" />
                <p className="text-sm font-medium text-[#F4821F] animate-pulse uppercase tracking-widest">
                    Consulting Dispatch Logs...
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-4 bg-white p-4 rounded-xl border">
                <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                        placeholder="Filter notifications..."
                        className="pl-9"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <div className="text-sm text-gray-500">
                    Showing last 50 notifications
                </div>
            </div>

            <div className="bg-white rounded-xl border overflow-hidden shadow-sm">
                <Table>
                    <TableHeader className="bg-gray-50">
                        <TableRow>
                            <TableHead className="font-bold">Recipient</TableHead>
                            <TableHead className="font-bold">Title</TableHead>
                            <TableHead className="font-bold">Type</TableHead>
                            <TableHead className="font-bold">Date</TableHead>
                            <TableHead className="font-bold">Status</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filtered.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-12 text-gray-500 italic">
                                    No notifications found
                                </TableCell>
                            </TableRow>
                        ) : (
                            filtered.map((notification) => (
                                <TableRow key={notification.id} className="cursor-pointer hover:bg-gray-50">
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <div className="h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center">
                                                <User className="h-4 w-4 text-gray-500" />
                                            </div>
                                            <div>
                                                <p className="font-medium text-sm">
                                                    {notification.profiles
                                                        ? `${notification.profiles.first_name} ${notification.profiles.last_name}`
                                                        : 'Unknown User'}
                                                </p>
                                                <p className="text-[10px] text-gray-400 capitalize">{notification.recipient_role || 'user'}</p>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div>
                                            <p className="font-medium text-sm text-[#1F2050]">{notification.title}</p>
                                            <p className="text-xs text-gray-500 truncate max-w-[300px]">{notification.message}</p>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className={cn("capitalize text-[10px]", getTypeColor(notification.type))}>
                                            {notification.type}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-sm text-gray-600">
                                        {format(new Date(notification.created_at), "MMM d, HH:mm")}
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className="text-[10px] bg-green-50 text-green-700 border-green-200">
                                            Sent
                                        </Badge>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
