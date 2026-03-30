"use client";

import { LoadingAnimation } from "@/components/ui/loading-screen";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/lib/supabase";
import { Save } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

interface ReferralConfig {
    enabled: boolean;
    reward_type: "fixed" | "percentage";
    reward_value: number;
    duration: "once" | "continuous";
    min_order_amount: number;
    is_banner_visible: boolean;
    banner_title: string;
    banner_subtitle: string;
    banner_cta_text: string;
    is_popup_visible: boolean;
    popup_show_once: boolean;
    popup_title: string;
    popup_subtitle: string;
    popup_reward_highlight: string;
    popup_share_button_text: string;
    popup_code_label: string;
    allow_manual_referral_entry: boolean;
    share_link_base: string;
    share_message_template: string;
}

const DEFAULT_CONFIG: ReferralConfig = {
    enabled: true,
    reward_type: "fixed",
    reward_value: 500,
    duration: "once",
    min_order_amount: 1000,
    is_banner_visible: true,
    banner_title: "INVITE FRIENDS, WIN CASH!",
    banner_subtitle: "Refer a friend and earn rewards when they complete their first order.",
    banner_cta_text: "Invite Friends Now",
    is_popup_visible: true,
    popup_show_once: true,
    popup_title: "INVITE FRIENDS, WIN CASH!",
    popup_subtitle: "Refer a friend and GET 500 into your Quible wallet.",
    popup_reward_highlight: "Refer & Get 500",
    popup_share_button_text: "Share link",
    popup_code_label: "Your code",
    allow_manual_referral_entry: true,
    share_link_base: "https://quible.app/invite",
    share_message_template: "Join me on Quible. Use my referral code {{code}} and sign up with this link: {{link}}",
};

const asBoolean = (value: unknown, fallback: boolean) => {
    if (typeof value === "boolean") return value;
    if (typeof value === "string") {
        const lowered = value.toLowerCase();
        if (lowered === "true") return true;
        if (lowered === "false") return false;
    }
    return fallback;
};

const asNumber = (value: unknown, fallback: number) => {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
};

const asText = (value: unknown, fallback: string) => {
    if (typeof value === "string" && value.trim().length > 0) return value;
    return fallback;
};

const mergeConfig = (raw: unknown): ReferralConfig => {
    const input = (raw && typeof raw === "object") ? (raw as Record<string, unknown>) : {};
    return {
        enabled: asBoolean(input.enabled, DEFAULT_CONFIG.enabled),
        reward_type: input.reward_type === "percentage" ? "percentage" : "fixed",
        reward_value: asNumber(input.reward_value, DEFAULT_CONFIG.reward_value),
        duration: input.duration === "continuous" ? "continuous" : "once",
        min_order_amount: asNumber(input.min_order_amount, DEFAULT_CONFIG.min_order_amount),
        is_banner_visible: asBoolean(input.is_banner_visible, DEFAULT_CONFIG.is_banner_visible),
        banner_title: asText(input.banner_title, DEFAULT_CONFIG.banner_title),
        banner_subtitle: asText(input.banner_subtitle, DEFAULT_CONFIG.banner_subtitle),
        banner_cta_text: asText(input.banner_cta_text, DEFAULT_CONFIG.banner_cta_text),
        is_popup_visible: asBoolean(input.is_popup_visible, DEFAULT_CONFIG.is_popup_visible),
        popup_show_once: asBoolean(input.popup_show_once, DEFAULT_CONFIG.popup_show_once),
        popup_title: asText(input.popup_title, DEFAULT_CONFIG.popup_title),
        popup_subtitle: asText(input.popup_subtitle, DEFAULT_CONFIG.popup_subtitle),
        popup_reward_highlight: asText(input.popup_reward_highlight, DEFAULT_CONFIG.popup_reward_highlight),
        popup_share_button_text: asText(input.popup_share_button_text, DEFAULT_CONFIG.popup_share_button_text),
        popup_code_label: asText(input.popup_code_label, DEFAULT_CONFIG.popup_code_label),
        allow_manual_referral_entry: asBoolean(input.allow_manual_referral_entry, DEFAULT_CONFIG.allow_manual_referral_entry),
        share_link_base: asText(input.share_link_base, DEFAULT_CONFIG.share_link_base),
        share_message_template: asText(input.share_message_template, DEFAULT_CONFIG.share_message_template),
    };
};

export default function ReferralConfigSettings() {
    const [config, setConfig] = useState<ReferralConfig>(DEFAULT_CONFIG);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const handleToast = (title: string, desc: string) => {
        if (typeof window !== "undefined") {
            alert(`${title}: ${desc}`);
        }
    };

    const fetchConfig = useCallback(async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from("platform_settings")
                .select("value")
                .eq("key", "referral_system")
                .single();

            if (error && error.code !== "PGRST116") throw error;
            setConfig(mergeConfig(data?.value));
        } catch (error) {
            console.error("Error fetching referral config:", error);
            handleToast("Error", "Failed to load referral config.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void fetchConfig();
    }, [fetchConfig]);

    const handleSave = async () => {
        try {
            setSaving(true);
            const { error } = await supabase
                .from("platform_settings")
                .upsert({
                    key: "referral_system",
                    value: config,
                    description: "Configuration for referral rewards, referral banner and first-open popup",
                });

            if (error) throw error;
            handleToast("Success", "Referral settings updated successfully.");
        } catch (error) {
            console.error("Error updating referral settings:", error);
            handleToast("Error", "Failed to update referral settings.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center p-12 bg-white/50 rounded-2xl border border-dashed border-gray-200 max-w-4xl mx-auto">
                <LoadingAnimation className="h-32 w-auto mb-4" />
                <p className="text-sm font-medium text-[#F4821F] animate-pulse uppercase tracking-widest">
                    Syncing Referral System...
                </p>
            </div>
        );
    }

    return (
        <Card className="w-full max-w-4xl mx-auto">
            <CardHeader>
                <CardTitle className="text-2xl font-bold text-[#1F2050]">Referral Settings</CardTitle>
                <CardDescription>
                    Control referral rewards, home/invite banner content, and first-open popup behavior.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-8">
                <div className="flex items-center justify-between border-b pb-6">
                    <div className="space-y-0.5">
                        <Label className="text-base font-semibold">Enable Referral System</Label>
                        <p className="text-sm text-gray-500">Turn the entire referral program on or off.</p>
                    </div>
                    <Switch
                        checked={config.enabled}
                        onCheckedChange={(checked) => setConfig({ ...config, enabled: checked })}
                    />
                </div>

                <div className="space-y-4 border-b pb-6">
                    <Label className="text-base font-semibold">Reward Rules</Label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label>Reward Type</Label>
                            <Select
                                value={config.reward_type}
                                onValueChange={(val: "fixed" | "percentage") => setConfig({ ...config, reward_type: val })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="fixed">Fixed Amount (N)</SelectItem>
                                    <SelectItem value="percentage">Percentage (%)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Reward Value ({config.reward_type === "fixed" ? "N" : "%"})</Label>
                            <Input
                                type="number"
                                value={config.reward_value}
                                onChange={(e) => setConfig({ ...config, reward_value: parseFloat(e.target.value) || 0 })}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>Reward Frequency</Label>
                            <Select
                                value={config.duration}
                                onValueChange={(val: "once" | "continuous") => setConfig({ ...config, duration: val })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select frequency" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="once">First Order Only</SelectItem>
                                    <SelectItem value="continuous">Every Eligible Order</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Minimum Order Amount (N)</Label>
                            <Input
                                type="number"
                                value={config.min_order_amount}
                                onChange={(e) => setConfig({ ...config, min_order_amount: parseFloat(e.target.value) || 0 })}
                            />
                            <p className="text-xs text-gray-500">
                                Referrer reward is created only when referee order value is above this amount.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="space-y-4 border-b pb-6">
                    <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                            <Label className="text-base font-semibold">Show Referral Banner in App</Label>
                            <p className="text-sm text-gray-500">Toggle visibility of referral banner blocks.</p>
                        </div>
                        <Switch
                            checked={config.is_banner_visible}
                            onCheckedChange={(checked) => setConfig({ ...config, is_banner_visible: checked })}
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                        <div className="space-y-2">
                            <Label>Banner Title</Label>
                            <Input
                                value={config.banner_title}
                                onChange={(e) => setConfig({ ...config, banner_title: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Banner Subtitle</Label>
                            <Textarea
                                value={config.banner_subtitle}
                                onChange={(e) => setConfig({ ...config, banner_subtitle: e.target.value })}
                                rows={3}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Banner CTA Text</Label>
                            <Input
                                value={config.banner_cta_text}
                                onChange={(e) => setConfig({ ...config, banner_cta_text: e.target.value })}
                            />
                        </div>
                    </div>
                </div>

                <div className="space-y-4 border-b pb-6">
                    <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                            <Label className="text-base font-semibold">First-Open Referral Popup</Label>
                            <p className="text-sm text-gray-500">Control popup visibility and content shown on app open.</p>
                        </div>
                        <Switch
                            checked={config.is_popup_visible}
                            onCheckedChange={(checked) => setConfig({ ...config, is_popup_visible: checked })}
                        />
                    </div>

                    <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                            <Label>Show Popup Once Per Device</Label>
                            <p className="text-sm text-gray-500">When off, popup can reappear on future app opens.</p>
                        </div>
                        <Switch
                            checked={config.popup_show_once}
                            onCheckedChange={(checked) => setConfig({ ...config, popup_show_once: checked })}
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                        <div className="space-y-2">
                            <Label>Popup Title</Label>
                            <Input
                                value={config.popup_title}
                                onChange={(e) => setConfig({ ...config, popup_title: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Popup Subtitle</Label>
                            <Textarea
                                value={config.popup_subtitle}
                                onChange={(e) => setConfig({ ...config, popup_subtitle: e.target.value })}
                                rows={3}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Popup Reward Highlight</Label>
                            <Input
                                value={config.popup_reward_highlight}
                                onChange={(e) => setConfig({ ...config, popup_reward_highlight: e.target.value })}
                            />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Popup Share Button Text</Label>
                                <Input
                                    value={config.popup_share_button_text}
                                    onChange={(e) => setConfig({ ...config, popup_share_button_text: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Popup Code Label</Label>
                                <Input
                                    value={config.popup_code_label}
                                    onChange={(e) => setConfig({ ...config, popup_code_label: e.target.value })}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                            <Label className="text-base font-semibold">Manual Referral Entry</Label>
                            <p className="text-sm text-gray-500">Allow users to input a referral code manually.</p>
                        </div>
                        <Switch
                            checked={config.allow_manual_referral_entry}
                            onCheckedChange={(checked) => setConfig({ ...config, allow_manual_referral_entry: checked })}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label>Share Link Base URL</Label>
                        <Input
                            value={config.share_link_base}
                            onChange={(e) => setConfig({ ...config, share_link_base: e.target.value })}
                            placeholder="https://quible.app/invite"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label>Share Message Template</Label>
                        <Textarea
                            value={config.share_message_template}
                            onChange={(e) => setConfig({ ...config, share_message_template: e.target.value })}
                            rows={4}
                        />
                        <p className="text-xs text-gray-500">
                            Supported variables: {"{{code}}"}, {"{{link}}"}, {"{{deep_link}}"}
                        </p>
                    </div>
                </div>

                <div className="flex justify-end pt-2">
                    <Button onClick={handleSave} disabled={saving} className="bg-[#1F2050] hover:bg-[#2d2e6a]">
                        {saving ? <LoadingAnimation className="mr-2 h-4 w-4" /> : <Save className="mr-2 h-4 w-4" />}
                        Save Settings
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}
