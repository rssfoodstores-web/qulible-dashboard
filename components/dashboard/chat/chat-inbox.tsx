"use client";

import { useEffect, useState, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ChatBubble } from "./chat-bubble";
import { Send, Search, MessageSquare, Package, User } from "lucide-react";
import { format } from "date-fns";
import { LoadingAnimation } from "@/components/ui/loading-screen";

interface ChatSession {
    id: string;
    user_id: string;
    rider_id?: string;
    request_id?: string;
    last_message?: string;
    last_message_at: string;
    created_at: string;
    type: 'order' | 'support';
    profiles?: {
        first_name: string;
        last_name: string;
    };
}

interface Message {
    id: string;
    chat_id: string;
    sender_id: string;
    content: string;
    created_at: string;
}

export default function ChatInbox() {
    const [sessions, setSessions] = useState<ChatSession[]>([]);
    const [activeSession, setActiveSession] = useState<ChatSession | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [reply, setReply] = useState("");
    const [sending, setSending] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);
    const [adminId, setAdminId] = useState<string | null>(null);

    useEffect(() => {
        fetchSessions();
        getAdminId();

        // Subscribe to new messages globally for session updates
        const channel = supabase
            .channel('public:messages')
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, payload => {
                handleNewMessage(payload.new as Message);
            })
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'order_chat_messages' }, payload => {
                handleNewMessage(payload.new as Message);
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    useEffect(() => {
        if (activeSession) {
            fetchMessages(activeSession.id, activeSession.type);
        }
    }, [activeSession]);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    const getAdminId = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) setAdminId(user.id);
    };

    const fetchSessions = async () => {
        try {
            setLoading(true);
            // Fetch general chats
            const { data: chatsData, error: chatsError } = await supabase
                .from('chats')
                .select(`*, profiles:user_id(first_name, last_name)`);

            if (chatsError) throw chatsError;

            // Fetch order chats
            const { data: orderChatsData, error: orderChatsError } = await supabase
                .from('order_chats')
                .select(`*, profiles:customer_id(first_name, last_name)`);

            if (orderChatsError) {
                console.warn("Order chats fetch failed (might not exist):", orderChatsError);
            }

            // Combine and Transform
            const combined: ChatSession[] = [
                ...(chatsData || []).map(c => ({
                    ...c,
                    type: 'support' as const
                })),
                ...(orderChatsData || []).map(oc => ({
                    ...oc,
                    type: 'order' as const,
                    profiles: oc.profiles // mapping customer_id to profiles
                }))
            ];

            // Sort by last activity
            combined.sort((a, b) =>
                new Date(b.last_message_at || b.created_at).getTime() -
                new Date(a.last_message_at || a.created_at).getTime()
            );

            setSessions(combined);
        } catch (error) {
            console.error("Error fetching sessions:", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchMessages = async (chatId: string, type: 'order' | 'support') => {
        try {
            setLoadingMessages(true);
            const tableName = type === 'order' ? 'order_chat_messages' : 'messages';

            const { data, error } = await supabase
                .from(tableName)
                .select('*')
                .eq('chat_id', chatId)
                .order('created_at', { ascending: true });

            if (error) throw error;
            setMessages(data || []);
        } catch (error) {
            console.error("Error fetching messages:", error);
        } finally {
            setLoadingMessages(false);
        }
    };

    const handleNewMessage = (newMsg: Message) => {
        // If it belongs to active session, add to thread
        if (activeSession && newMsg.chat_id === activeSession.id) {
            setMessages(prev => [...prev, newMsg]);
        }
        // Refresh sessions to update last_message/order
        fetchSessions();
    };

    const handleSendMessage = async () => {
        if (!reply.trim() || !activeSession || !adminId) return;

        try {
            setSending(true);
            const tableName = activeSession.type === 'order' ? 'order_chat_messages' : 'messages';

            const { data, error } = await supabase
                .from(tableName)
                .insert([{
                    chat_id: activeSession.id,
                    sender_id: adminId,
                    content: reply.trim(),
                }])
                .select();

            if (error) throw error;

            // Manual update since real-time might take a sec
            if (data) setMessages(prev => [...prev, data[0]]);
            setReply("");

            // Update last_message_at in chats table
            await supabase
                .from('chats')
                .update({ last_message_at: new Date().toISOString() })
                .eq('id', activeSession.id);

        } catch (error) {
            console.error("Error sending message:", error);
        } finally {
            setSending(false);
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col h-[750px] items-center justify-center bg-white rounded-xl shadow-lg border">
                <LoadingAnimation className="h-40 w-auto mb-4" />
                <p className="text-sm font-medium text-[#F4821F] animate-pulse uppercase tracking-widest">
                    Synchronizing Communications...
                </p>
            </div>
        );
    }

    return (
        <div className="flex h-[750px] bg-white rounded-xl shadow-lg overflow-hidden border">
            {/* Session List */}
            <div className="w-1/3 border-r flex flex-col">
                <div className="p-4 border-b bg-gray-50">
                    <h2 className="text-xl font-bold text-[#1F2050] mb-4">Messages</h2>
                    <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
                        <Input className="pl-9" placeholder="Search chats..." />
                    </div>
                </div>
                <ScrollArea className="flex-1">
                    {sessions.map((session) => (
                        <div
                            key={session.id}
                            onClick={() => setActiveSession(session)}
                            className={`p-4 border-b cursor-pointer transition-colors hover:bg-gray-50 ${activeSession?.id === session.id ? "bg-blue-50 border-l-4 border-l-[#1F2050]" : ""
                                }`}
                        >
                            <div className="flex items-center gap-3">
                                <Avatar>
                                    <AvatarFallback className="bg-[#1F2050] text-white">
                                        {session.profiles?.first_name?.[0] || <User className="h-4 w-4" />}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-start">
                                        <p className="font-semibold text-gray-900 truncate">
                                            {session.profiles ? `${session.profiles.first_name} ${session.profiles.last_name}` : "Unknown User"}
                                        </p>
                                        <span className="text-[10px] text-gray-500">
                                            {session.last_message_at ? format(new Date(session.last_message_at), 'HH:mm') : ''}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2 mt-1">
                                        {session.type === 'order' ? (
                                            <Badge variant="outline" className="text-[10px] py-0 h-4 bg-orange-50 text-orange-600 border-orange-200">
                                                <Package className="h-2 w-2 mr-1" /> Order
                                            </Badge>
                                        ) : (
                                            <Badge variant="outline" className="text-[10px] py-0 h-4 bg-blue-50 text-blue-600 border-blue-200">
                                                <MessageSquare className="h-2 w-2 mr-1" /> Support
                                            </Badge>
                                        )}
                                        <p className="text-xs text-gray-500 truncate">{session.last_message || "No messages yet"}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </ScrollArea>
            </div>

            {/* Message Thread */}
            <div className="flex-1 flex flex-col h-full bg-gray-50 overflow-hidden relative">
                {activeSession ? (
                    <>
                        <div className="p-4 bg-white border-b flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <Avatar>
                                    <AvatarFallback className="bg-[#1F2050] text-white">
                                        {activeSession.profiles?.first_name?.[0] || <User className="h-4 w-4" />}
                                    </AvatarFallback>
                                </Avatar>
                                <div>
                                    <p className="font-bold text-gray-900">
                                        {activeSession.profiles ? `${activeSession.profiles.first_name} ${activeSession.profiles.last_name}` : "Support Chat"}
                                    </p>
                                    <p className="text-xs text-green-500 font-medium">Online</p>
                                </div>
                            </div>
                            {activeSession.request_id && (
                                <Button variant="outline" size="sm" className="text-xs">View Order</Button>
                            )}
                        </div>

                        <div className="flex-1 p-4 overflow-hidden relative">
                            <ScrollArea className="h-full pr-4" viewportRef={scrollRef}>
                                {loadingMessages ? (
                                    <div className="flex h-full items-center justify-center"><LoadingAnimation className="h-12 w-auto" /></div>
                                ) : (
                                    <div className="flex flex-col">
                                        {messages.map((msg) => (
                                            <ChatBubble
                                                key={msg.id}
                                                content={msg.content}
                                                timestamp={msg.created_at}
                                                isSender={msg.sender_id === adminId}
                                                senderName={msg.sender_id === adminId ? "Admin" : activeSession.profiles?.first_name}
                                            />
                                        ))}
                                    </div>
                                )}
                            </ScrollArea>
                        </div>

                        <div className="p-4 bg-white border-t sticky bottom-0">
                            <div className="flex gap-2">
                                <Input
                                    placeholder="Type your message..."
                                    value={reply}
                                    onChange={(e) => setReply(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                                    className="flex-1"
                                />
                                <Button
                                    onClick={handleSendMessage}
                                    disabled={sending || !reply.trim()}
                                    className="bg-[#1F2050] hover:bg-[#2d2e6a]"
                                >
                                    {sending ? <LoadingAnimation className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                                </Button>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-8 text-center">
                        <div className="bg-white p-6 rounded-full shadow-sm mb-4">
                            <MessageSquare className="h-12 w-12 text-gray-200" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900">Select a conversation</h3>
                        <p className="max-w-xs mt-2">Choose a chat from the left to start messaging with users and riders.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
