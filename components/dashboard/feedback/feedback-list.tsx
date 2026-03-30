"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { supabase } from "@/lib/supabase";
import { format } from "date-fns";
import { AlertCircle, Lightbulb, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { LoadingAnimation } from "@/components/ui/loading-screen";

interface Feedback {
    id: string;
    type: 'bug' | 'improvement' | 'other';
    message: string;
    status: 'open' | 'in_progress' | 'closed';
    created_at: string;
    user_id: string;
    profiles?: {
        first_name: string;
        last_name: string;
        email: string; // Assuming email is in profiles or we need to join auth.users which is harder from client. 
        // Per schema provided earlier, profiles has first_name, last_name. 
        // Auth.users has email, but join is tricky. 
        // Let's stick to what's in profiles for now, or just show name.
    };
}

export default function FeedbackInbox() {
    const [feedback, setFeedback] = useState<Feedback[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<'all' | 'open' | 'closed'>('all');

    const fetchFeedback = async () => {
        try {
            setLoading(true);
            let query = supabase
                .from('feedback')
                .select('*')
                .order('created_at', { ascending: false });

            if (filter !== 'all') {
                if (filter === 'open') query = query.eq('status', 'open');
                if (filter === 'closed') query = query.eq('status', 'closed');
            }

            const { data: feedbackData, error: feedbackError } = await query;
            if (feedbackError) throw feedbackError;

            if (feedbackData && feedbackData.length > 0) {
                // Manually fetch profiles for the unique user_ids
                const userIds = [...new Set(feedbackData.map(f => f.user_id))].filter(Boolean);

                if (userIds.length > 0) {
                    const { data: profilesData, error: profilesError } = await supabase
                        .from('profiles')
                        .select('id, first_name, last_name')
                        .in('id', userIds);

                    if (profilesError) {
                        console.warn("Could not fetch profiles for feedback:", profilesError);
                    } else {
                        // Map profiles to feedback items
                        const profileMap = new Map(profilesData?.map(p => [p.id, p]));
                        const enrichedFeedback = feedbackData.map(item => ({
                            ...item,
                            profiles: profileMap.get(item.user_id)
                        }));
                        setFeedback(enrichedFeedback);
                        return;
                    }
                }
            }

            setFeedback(feedbackData || []);
        } catch (error: any) {
            console.error("Error fetching feedback:", {
                message: error.message,
                details: error.details,
                hint: error.hint,
                code: error.code,
                full: error
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchFeedback();
    }, [filter]);

    const updateStatus = async (id: string, newStatus: string) => {
        try {
            const { error } = await supabase
                .from('feedback')
                .update({ status: newStatus })
                .eq('id', id);

            if (error) throw error;

            // Update local state to reflect change immediately
            setFeedback(prev => prev.map(item =>
                item.id === id ? { ...item, status: newStatus as any } : item
            ));
        } catch (error) {
            console.error("Error updating status:", error);
            alert("Failed to update status");
        }
    };

    const getIcon = (type: string) => {
        switch (type) {
            case 'bug': return <AlertCircle className="h-4 w-4 text-red-500" />;
            case 'improvement': return <Lightbulb className="h-4 w-4 text-yellow-500" />;
            default: return <MessageSquare className="h-4 w-4 text-blue-500" />;
        }
    };

    return (
        <Card className="w-full">
            <CardHeader>
                <div className="flex justify-between items-center">
                    <div>
                        <CardTitle className="text-2xl font-bold text-[#1F2050]">User Feedback</CardTitle>
                        <CardDescription>Manage reports, bugs, and suggestions from users.</CardDescription>
                    </div>
                    <Select value={filter} onValueChange={(val: any) => setFilter(val)}>
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Filter by status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Feedback</SelectItem>
                            <SelectItem value="open">Open</SelectItem>
                            <SelectItem value="closed">Closed</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div className="flex flex-col items-center justify-center p-12 bg-gray-50/50 rounded-2xl border border-dashed border-gray-200">
                        <LoadingAnimation className="h-24 w-auto mb-4" />
                        <p className="text-sm font-medium text-[#F4821F] animate-pulse uppercase tracking-widest">
                            Syncing Feedback...
                        </p>
                    </div>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Type</TableHead>
                                <TableHead>Message</TableHead>
                                <TableHead>User</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead>Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {feedback.map((item) => (
                                <TableRow key={item.id}>
                                    <TableCell>
                                        <div className="flex items-center gap-2 capitalize">
                                            {getIcon(item.type)}
                                            {item.type}
                                        </div>
                                    </TableCell>
                                    <TableCell className="max-w-md truncate" title={item.message}>
                                        {item.message}
                                    </TableCell>
                                    <TableCell>
                                        {item.profiles ? `${item.profiles.first_name || ''} ${item.profiles.last_name || ''}` : 'Unknown User'}
                                    </TableCell>
                                    <TableCell className="text-xs text-gray-500">
                                        {item.created_at ? format(new Date(item.created_at), 'MMM d, yyyy') : 'N/A'}
                                    </TableCell>
                                    <TableCell>
                                        <Select
                                            defaultValue={item.status}
                                            onValueChange={(val) => updateStatus(item.id, val)}
                                        >
                                            <SelectTrigger className={`w-[130px] h-8 ${item.status === 'open' ? 'text-green-600 border-green-200 bg-green-50' :
                                                item.status === 'in_progress' ? 'text-blue-600 border-blue-200 bg-blue-50' :
                                                    'text-gray-600 border-gray-200 bg-gray-50'
                                                }`}>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="open">Open</SelectItem>
                                                <SelectItem value="in_progress">In Progress</SelectItem>
                                                <SelectItem value="closed">Closed</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {feedback.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                                        No feedback found.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    );
}
