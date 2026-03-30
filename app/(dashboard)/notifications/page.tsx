"use client";

import { NotificationList } from "@/components/dashboard/notifications/notification-list";
import { SendNotificationDialog } from "@/components/dashboard/notifications/send-notification-dialog";
import { Bell } from "lucide-react";

export default function NotificationsPage() {
    return (
        <div className="p-6 space-y-6 bg-gray-50 min-h-screen">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-[#1F2050] flex items-center gap-2">
                        <Bell className="h-6 w-6" /> Notification Management
                    </h1>
                    <p className="text-gray-500 text-sm mt-1">
                        Send broadcast or targeted alerts to users and riders.
                    </p>
                </div>
                <SendNotificationDialog />
            </div>

            <NotificationList />
        </div>
    );
}