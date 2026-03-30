"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { LoadingAnimation } from "@/components/ui/loading-screen";
import { supabase } from "@/lib/supabase";
import { Save } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

interface BusinessRegistrationControls {
    single_business_mode_enabled: boolean;
}

const DEFAULT_CONTROLS: BusinessRegistrationControls = {
    single_business_mode_enabled: true,
};

export default function BusinessControlsConfig() {
    const [controls, setControls] = useState<BusinessRegistrationControls>(DEFAULT_CONTROLS);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const handleToast = (title: string, desc: string) => {
        if (typeof window !== "undefined") {
            alert(`${title}: ${desc}`);
        }
    };

    const fetchControls = useCallback(async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from("platform_settings")
                .select("value")
                .eq("key", "business_registration_controls")
                .single();

            if (error && error.code !== "PGRST116") throw error;

            const value = (data?.value && typeof data.value === "object")
                ? (data.value as Record<string, unknown>)
                : {};

            setControls({
                single_business_mode_enabled:
                    value.single_business_mode_enabled !== undefined
                        ? Boolean(value.single_business_mode_enabled)
                        : DEFAULT_CONTROLS.single_business_mode_enabled,
            });
        } catch (error) {
            console.error("Error loading business controls:", error);
            handleToast("Error", "Failed to load business controls.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void fetchControls();
    }, [fetchControls]);

    const handleSave = async () => {
        try {
            setSaving(true);
            const { error } = await supabase
                .from("platform_settings")
                .upsert({
                    key: "business_registration_controls",
                    value: controls,
                    description: "Controls whether users can create multiple business profiles from the app side menu",
                });

            if (error) throw error;
            handleToast("Success", "Business controls updated successfully.");
        } catch (error) {
            console.error("Error updating business controls:", error);
            handleToast("Error", "Failed to update business controls.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center p-12 bg-white/50 rounded-2xl border border-dashed border-gray-200 max-w-4xl mx-auto">
                <LoadingAnimation className="h-32 w-auto mb-4" />
                <p className="text-sm font-medium text-[#F4821F] animate-pulse uppercase tracking-widest">
                    Loading Business Controls...
                </p>
            </div>
        );
    }

    return (
        <Card className="w-full max-w-4xl mx-auto">
            <CardHeader>
                <CardTitle className="text-2xl font-bold text-[#1F2050]">Business Registration Controls</CardTitle>
                <CardDescription>
                    Decide whether users can create multiple business profiles from the app side menu.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-8">
                <div className="flex items-center justify-between border-b pb-6">
                    <div className="space-y-1">
                        <Label className="text-base font-semibold">Restrict To One Business (Recommended)</Label>
                        <p className="text-sm text-gray-500">
                            When ON, users who already have a registered business will not see the add-service (+) button.
                        </p>
                        <p className="text-sm text-gray-500">
                            When OFF, users can add more businesses/services even if one is already registered.
                        </p>
                    </div>
                    <Switch
                        checked={controls.single_business_mode_enabled}
                        onCheckedChange={(checked) => setControls({ ...controls, single_business_mode_enabled: checked })}
                    />
                </div>

                <div className="flex justify-end pt-2">
                    <Button onClick={handleSave} disabled={saving} className="bg-[#1F2050] hover:bg-[#2d2e6a]">
                        {saving ? <LoadingAnimation className="mr-2 h-4 w-4" /> : <Save className="mr-2 h-4 w-4" />}
                        Save Controls
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}
