"use client";

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Save, Send, Phone, MessageSquare, Mail } from 'lucide-react';
import { LoadingAnimation } from "@/components/ui/loading-screen";

const SUPPORT_ID = '00000000-0000-0000-0000-000000000000';

const SupportSettings = () => {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [config, setConfig] = useState({
        whatsapp_enabled: false,
        whatsapp_number: '',
        email_enabled: false,
        email_address: '',
        call_center_enabled: false,
        call_center_number: '',
        live_chat_enabled: false,
    });

    useEffect(() => {
        fetchConfig();
    }, []);

    const fetchConfig = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('support_config')
                .select('*')
                .eq('id', SUPPORT_ID)
                .single();

            if (data) {
                setConfig(data);
            } else if (error && error.code === 'PGRST116') {
                // If record doesn't exist, we'll create it on first save
                console.log("No config record found, will create on save.");
            } else if (error) {
                throw error;
            }
        } catch (error: any) {
            console.error('Error fetching support config:', error);
            toast.error('Failed to load support settings');
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        try {
            setSaving(true);

            // Basic validation
            if (config.email_enabled && config.email_address && !config.email_address.includes('@')) {
                toast.error("Please enter a valid email address");
                setSaving(false);
                return;
            }

            const { error } = await supabase
                .from('support_config')
                .upsert({
                    id: SUPPORT_ID,
                    ...config,
                    updated_at: new Date().toISOString()
                });

            if (error) throw error;
            toast.success('Support settings updated successfully');
        } catch (error: any) {
            console.error('Error saving support config:', error);
            toast.error('Failed to save changes');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center p-12 bg-white/50 rounded-2xl border border-dashed border-gray-200">
                <LoadingAnimation className="h-24 w-auto mb-4" />
                <p className="text-sm font-medium text-[#F4821F] animate-pulse uppercase tracking-widest">
                    Loading Settings...
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
                {/* WhatsApp Support */}
                <Card className="border-emerald-100 shadow-sm overflow-hidden">
                    <CardHeader className="bg-emerald-50/50 pb-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-emerald-500 rounded-lg text-white">
                                    <MessageSquare className="h-5 w-5" />
                                </div>
                                <div>
                                    <CardTitle className="text-lg">WhatsApp Support</CardTitle>
                                    <CardDescription>Direct messaging support</CardDescription>
                                </div>
                            </div>
                            <Switch
                                checked={config.whatsapp_enabled}
                                onCheckedChange={(val) => setConfig({ ...config, whatsapp_enabled: val })}
                            />
                        </div>
                    </CardHeader>
                    <CardContent className="pt-6 space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="whatsapp_number">WhatsApp Number</Label>
                            <Input
                                id="whatsapp_number"
                                placeholder="+234..."
                                value={config.whatsapp_number || ''}
                                onChange={(e) => setConfig({ ...config, whatsapp_number: e.target.value })}
                                disabled={!config.whatsapp_enabled}
                                className="h-11"
                            />
                        </div>
                    </CardContent>
                </Card>

                {/* Email Support */}
                <Card className="border-blue-100 shadow-sm overflow-hidden">
                    <CardHeader className="bg-blue-50/50 pb-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-blue-500 rounded-lg text-white">
                                    <Mail className="h-5 w-5" />
                                </div>
                                <div>
                                    <CardTitle className="text-lg">Email Support</CardTitle>
                                    <CardDescription>Official support inbox</CardDescription>
                                </div>
                            </div>
                            <Switch
                                checked={config.email_enabled}
                                onCheckedChange={(val) => setConfig({ ...config, email_enabled: val })}
                            />
                        </div>
                    </CardHeader>
                    <CardContent className="pt-6 space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="email_address">Email Address</Label>
                            <Input
                                id="email_address"
                                type="email"
                                placeholder="support@company.com"
                                value={config.email_address || ''}
                                onChange={(e) => setConfig({ ...config, email_address: e.target.value })}
                                disabled={!config.email_enabled}
                                className="h-11"
                            />
                        </div>
                    </CardContent>
                </Card>

                {/* Call Center Support */}
                <Card className="border-orange-100 shadow-sm overflow-hidden">
                    <CardHeader className="bg-orange-50/50 pb-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-[#F27C22] rounded-lg text-white">
                                    <Phone className="h-5 w-5" />
                                </div>
                                <div>
                                    <CardTitle className="text-lg">Call Center</CardTitle>
                                    <CardDescription>Phone call support</CardDescription>
                                </div>
                            </div>
                            <Switch
                                checked={config.call_center_enabled}
                                onCheckedChange={(val) => setConfig({ ...config, call_center_enabled: val })}
                            />
                        </div>
                    </CardHeader>
                    <CardContent className="pt-6 space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="call_center_number">Support Hotline</Label>
                            <Input
                                id="call_center_number"
                                placeholder="+234..."
                                value={config.call_center_number || ''}
                                onChange={(e) => setConfig({ ...config, call_center_number: e.target.value })}
                                disabled={!config.call_center_enabled}
                                className="h-11"
                            />
                        </div>
                    </CardContent>
                </Card>

                {/* Live Chat */}
                <Card className="border-purple-100 shadow-sm overflow-hidden">
                    <CardHeader className="bg-purple-50/50 pb-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-purple-500 rounded-lg text-white">
                                    <Send className="h-5 w-5" />
                                </div>
                                <div>
                                    <CardTitle className="text-lg">Live Chat</CardTitle>
                                    <CardDescription>In-app real-time support</CardDescription>
                                </div>
                            </div>
                            <Switch
                                checked={config.live_chat_enabled}
                                onCheckedChange={(val) => setConfig({ ...config, live_chat_enabled: val })}
                            />
                        </div>
                    </CardHeader>
                    <CardContent className="pt-6 flex items-center h-full">
                        <p className="text-sm text-gray-500 italic">
                            {config.live_chat_enabled
                                ? "Live chat is active in the mobile app. Integrated with the Support Dashboard."
                                : "Live chat is currently hidden in the mobile app."}
                        </p>
                    </CardContent>
                </Card>
            </div>

            <div className="flex justify-end pt-4">
                <Button
                    onClick={handleSave}
                    className="bg-[#1F2050] hover:bg-[#151936] text-white px-8 h-12 rounded-xl flex items-center gap-2"
                    disabled={saving}
                >
                    {saving ? <LoadingAnimation className="h-4 w-4" /> : <Save className="h-4 w-4" />}
                    Save Support Config
                </Button>
            </div>
        </div>
    );
};

export default SupportSettings;
