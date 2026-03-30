"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { supabase } from "@/lib/supabase";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Bell, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { LoadingAnimation } from "@/components/ui/loading-screen";

const formSchema = z.object({
    title: z.string().min(2, "Title must be at least 2 characters"),
    message: z.string().min(5, "Message must be at least 5 characters"),
    recipientType: z.enum(["all_users", "all_riders", "specific_user"]),
    type: z.enum(["info", "warning", "promo", "system"]),
    specificUserId: z.string().optional(),
});

export function SendNotificationDialog({ onOpenChange }: { onOpenChange?: (open: boolean) => void }) {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [userSearch, setUserSearch] = useState("");
    const [users, setUsers] = useState<any[]>([]);
    const [searching, setSearching] = useState(false);

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            title: "",
            message: "",
            recipientType: "all_users",
            type: "info",
        },
    });

    const recipientType = form.watch("recipientType");

    const searchUsers = async (query: string) => {
        if (query.length < 2) return;
        setSearching(true);
        try {
            const { data, error } = await supabase
                .from("profiles")
                .select("id, first_name, last_name, role")
                .or(`first_name.ilike.%${query}%,last_name.ilike.%${query}%`)
                .limit(5);

            if (error) throw error;
            setUsers(data || []);
        } catch (error) {
            console.error("Error searching users:", error);
        } finally {
            setSearching(false);
        }
    };

    const onSubmit = async (values: z.infer<typeof formSchema>) => {
        setLoading(true);
        try {
            // Logic for sending notification
            // If broadcast (all_users/all_riders):
            // We might need to insert multiple records or have a broadcast table.
            // Based on schema, it seems we insert per user.

            let targetUserIds: string[] = [];

            if (values.recipientType === "specific_user") {
                if (!values.specificUserId) {
                    toast.error("Please select a user");
                    setLoading(false);
                    return;
                }
                targetUserIds = [values.specificUserId];
            } else {
                const roleTarget = values.recipientType === "all_users" ? "user" : "rider";
                const { data: profiles, error: profileError } = await supabase
                    .from("profiles")
                    .select("id")
                    .eq("role", roleTarget);

                if (profileError) throw profileError;
                targetUserIds = profiles.map(p => p.id);
            }

            if (targetUserIds.length === 0) {
                toast.error("No recipients found");
                return;
            }

            const notifications = targetUserIds.map(userId => ({
                user_id: userId,
                title: values.title,
                message: values.message,
                type: values.type,
                recipient_role: values.recipientType === "all_riders" ? "rider" : "user",
                is_read: false,
            }));

            // Supabase insert can handle arrays
            const { error } = await supabase.from("notifications").insert(notifications);

            if (error) throw error;

            toast.success(`Successfully sent ${notifications.length} notifications`);
            form.reset();
            setOpen(false);
            onOpenChange?.(false);
        } catch (error) {
            console.error("Error sending notification:", error);
            toast.error("Failed to send notification");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); onOpenChange?.(v); }}>
            <DialogTrigger asChild>
                <Button className="bg-[#1F2050] hover:bg-[#2d2e6a]">
                    <Bell className="mr-2 h-4 w-4" /> Send Notification
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Compose Notification</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                        <FormField
                            control={form.control}
                            name="title"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Title</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Notification heading..." {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="message"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Message Body</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder="Write your message here..."
                                            className="min-h-[100px]"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="type"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Type</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select type" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="info">Information</SelectItem>
                                                <SelectItem value="promo">Promotion</SelectItem>
                                                <SelectItem value="warning">Warning</SelectItem>
                                                <SelectItem value="system">System Alert</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="recipientType"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Recipient Group</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Target audience" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="all_users">All Users</SelectItem>
                                                <SelectItem value="all_riders">All Riders</SelectItem>
                                                <SelectItem value="specific_user">Specific Individual</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        {recipientType === "specific_user" && (
                            <FormField
                                control={form.control}
                                name="specificUserId"
                                render={({ field }) => (
                                    <FormItem className="flex flex-col">
                                        <FormLabel>Find User</FormLabel>
                                        <div className="relative mt-1">
                                            <Input
                                                placeholder="Search name..."
                                                onChange={(e) => {
                                                    setUserSearch(e.target.value);
                                                    searchUsers(e.target.value);
                                                }}
                                                value={userSearch}
                                                className="pr-8"
                                            />
                                            {searching && <LoadingAnimation className="absolute right-2 top-2 h-4 w-4" />}
                                        </div>
                                        {users.length > 0 && userSearch.length >= 2 && (
                                            <div className="mt-1 border rounded-md bg-white shadow-sm overflow-hidden z-50">
                                                {users.map((u) => (
                                                    <div
                                                        key={u.id}
                                                        className={cn(
                                                            "p-2 text-sm cursor-pointer hover:bg-gray-50 flex justify-between items-center",
                                                            field.value === u.id && "bg-blue-50"
                                                        )}
                                                        onClick={() => {
                                                            field.onChange(u.id);
                                                            setUserSearch(`${u.first_name} ${u.last_name}`);
                                                            setUsers([]);
                                                        }}
                                                    >
                                                        <span>{u.first_name} {u.last_name}</span>
                                                        <Badge variant="outline" className="text-[10px] capitalize">{u.role}</Badge>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        )}

                        <DialogFooter className="pt-4">
                            <Button
                                type="submit"
                                className="w-full bg-[#1F2050] hover:bg-[#2d2e6a]"
                                disabled={loading}
                            >
                                {loading && <LoadingAnimation className="mr-2 h-4 w-4" />}
                                {loading ? "Sending..." : "Send Notification Now"}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}

function Badge({ className, variant, ...props }: any) {
    return (
        <div
            className={cn(
                "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2",
                variant === "outline" ? "text-foreground" : "bg-primary text-primary-foreground hover:bg-primary/80",
                className
            )}
            {...props}
        />
    );
}
