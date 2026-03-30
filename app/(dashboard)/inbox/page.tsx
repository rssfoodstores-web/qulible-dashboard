"use client";

import ChatInbox from "@/components/dashboard/chat/chat-inbox";

export default function InboxPage() {
    return (
        <div className="p-6 h-[calc(100vh-80px)] overflow-hidden">
            <ChatInbox />
        </div>
    );
}
