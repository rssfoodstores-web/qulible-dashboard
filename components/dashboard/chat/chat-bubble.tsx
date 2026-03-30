"use client";

import { cn } from "@/lib/utils";
import { format } from "date-fns";

interface ChatBubbleProps {
    content: string;
    timestamp: string;
    isSender: boolean;
    senderName?: string;
}

export function ChatBubble({ content, timestamp, isSender, senderName }: ChatBubbleProps) {
    return (
        <div className={cn("flex flex-col mb-4", isSender ? "items-end" : "items-start")}>
            {senderName && !isSender && (
                <span className="text-xs text-gray-500 mb-1 ml-1">{senderName}</span>
            )}
            <div
                className={cn(
                    "max-w-[80%] px-4 py-2 rounded-2xl text-sm shadow-sm",
                    isSender
                        ? "bg-[#1F2050] text-white rounded-tr-none"
                        : "bg-white text-gray-800 border border-gray-100 rounded-tl-none"
                )}
            >
                <p className="whitespace-pre-wrap break-words">{content}</p>
                <div
                    className={cn(
                        "text-[10px] mt-1 opacity-70",
                        isSender ? "text-right" : "text-left"
                    )}
                >
                    {format(new Date(timestamp), "HH:mm")}
                </div>
            </div>
        </div>
    );
}
