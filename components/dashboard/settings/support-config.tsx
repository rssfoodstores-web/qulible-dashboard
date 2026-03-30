"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/lib/supabase";
import { Check, Edit2, Plus, Save, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { LoadingAnimation } from "@/components/ui/loading-screen";

interface SupportConfig {
    id: string;
    whatsapp_enabled: boolean;
    whatsapp_number: string;
    email_enabled: boolean;
    email_address: string;
    call_center_enabled: boolean;
    call_center_number: string;
    live_chat_enabled: boolean;
}

interface FAQ {
    id: string;
    category: string;
    question: string;
    answer: string;
    sort_order: number;
    is_active: boolean;
}

export default function SupportConfigSettings() {
    // Contact Config State
    const [config, setConfig] = useState<SupportConfig | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // FAQ State
    const [faqs, setFaqs] = useState<FAQ[]>([]);
    const [loadingFaqs, setLoadingFaqs] = useState(true);
    const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
    const [newFaq, setNewFaq] = useState<Partial<FAQ> | null>(null);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);
            setLoadingFaqs(true);

            // Fetch Config
            const { data: configData, error: configError } = await supabase
                .from("support_config")
                .select("*")
                .limit(1)
                .single();

            if (configError) throw configError;
            setConfig(configData);

            // Fetch FAQs
            const { data: faqData, error: faqError } = await supabase
                .from("faqs")
                .select("*")
                .order("sort_order", { ascending: true });

            if (faqError) throw faqError;
            setFaqs(faqData || []);
        } catch (error) {
            console.error("Error fetching data:", error);
        } finally {
            setLoading(false);
            setLoadingFaqs(false);
        }
    };

    const handleSaveConfig = async () => {
        if (!config) return;
        try {
            setSaving(true);
            const { error } = await supabase
                .from("support_config")
                .update({
                    whatsapp_enabled: config.whatsapp_enabled,
                    whatsapp_number: config.whatsapp_number,
                    email_enabled: config.email_enabled,
                    email_address: config.email_address,
                    call_center_enabled: config.call_center_enabled,
                    call_center_number: config.call_center_number,
                    live_chat_enabled: config.live_chat_enabled,
                    updated_at: new Date().toISOString(),
                })
                .eq("id", config.id);

            if (error) throw error;
            alert("Contact settings updated successfully!");
        } catch (error) {
            console.error("Error updating settings:", error);
            alert("Failed to update settings.");
        } finally {
            setSaving(false);
        }
    };

    // FAQ Handlers
    const handleAddFaq = () => {
        setNewFaq({
            category: "General",
            question: "",
            answer: "",
            sort_order: faqs.length + 1,
            is_active: true
        });
    };

    const handleSaveNewFaq = async () => {
        if (!newFaq?.question || !newFaq?.answer) return;
        try {
            const { data, error } = await supabase
                .from("faqs")
                .insert([newFaq])
                .select();

            if (error) throw error;
            if (data) setFaqs([...faqs, data[0]]);
            setNewFaq(null);
        } catch (error) {
            console.error("Error adding FAQ:", error);
            alert("Failed to add FAQ.");
        }
    };

    const handleDeleteFaq = async (id: string) => {
        if (!confirm("Are you sure you want to delete this FAQ?")) return;
        try {
            const { error } = await supabase
                .from("faqs")
                .delete()
                .eq("id", id);

            if (error) throw error;
            setFaqs(faqs.filter(f => f.id !== id));
        } catch (error) {
            console.error("Error deleting FAQ:", error);
        }
    };

    const handleUpdateFaq = async (faq: FAQ) => {
        try {
            const { error } = await supabase
                .from("faqs")
                .update(faq)
                .eq("id", faq.id);

            if (error) throw error;
            setEditingFaqId(null);
            setFaqs(faqs.map(f => f.id === faq.id ? faq : f));
        } catch (error) {
            console.error("Error updating FAQ:", error);
            alert("Failed to update FAQ.");
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center p-12 bg-white/50 rounded-2xl border border-dashed border-gray-200 max-w-4xl mx-auto">
                <LoadingAnimation className="h-32 w-auto mb-4" />
                <p className="text-sm font-medium text-[#F4821F] animate-pulse uppercase tracking-widest">
                    Initializing Config...
                </p>
            </div>
        );
    }

    if (!config) return <div className="p-8 text-center">No configuration found.</div>;

    return (
        <div className="space-y-8 pb-20">
            {/* Contact Config Card */}
            <Card className="w-full max-w-4xl mx-auto">
                <CardHeader>
                    <CardTitle className="text-2xl font-bold text-[#1F2050]">Mobile App Support Settings</CardTitle>
                    <CardDescription>
                        Configure the support channels and contact info. These changes update the mobile app instantly.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-8">

                    {/* WhatsApp */}
                    <div className="flex flex-col space-y-4 border-b pb-6">
                        <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                                <Label className="text-base font-semibold">WhatsApp Support</Label>
                                <p className="text-sm text-gray-500">Enable users to contact support via WhatsApp</p>
                            </div>
                            <Switch
                                checked={config.whatsapp_enabled}
                                onCheckedChange={(checked) => setConfig({ ...config, whatsapp_enabled: checked })}
                            />
                        </div>
                        {config.whatsapp_enabled && (
                            <div className="grid w-full max-w-sm items-center gap-1.5 pl-4 ml-4 border-l-2 border-green-100">
                                <Label htmlFor="whatsapp">WhatsApp Number</Label>
                                <Input
                                    id="whatsapp"
                                    value={config.whatsapp_number}
                                    onChange={(e) => setConfig({ ...config, whatsapp_number: e.target.value })}
                                    placeholder="+1234567890"
                                />
                            </div>
                        )}
                    </div>

                    {/* Email */}
                    <div className="flex flex-col space-y-4 border-b pb-6">
                        <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                                <Label className="text-base font-semibold">Email Support</Label>
                                <p className="text-sm text-gray-500">Enable users to send support emails</p>
                            </div>
                            <Switch
                                checked={config.email_enabled}
                                onCheckedChange={(checked) => setConfig({ ...config, email_enabled: checked })}
                            />
                        </div>
                        {config.email_enabled && (
                            <div className="grid w-full max-w-sm items-center gap-1.5 pl-4 ml-4 border-l-2 border-blue-100">
                                <Label htmlFor="email">Support Email</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    value={config.email_address}
                                    onChange={(e) => setConfig({ ...config, email_address: e.target.value })}
                                    placeholder="support@quible.com"
                                />
                            </div>
                        )}
                    </div>

                    {/* Call Center */}
                    <div className="flex flex-col space-y-4 border-b pb-6">
                        <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                                <Label className="text-base font-semibold">Call Center</Label>
                                <p className="text-sm text-gray-500">Enable direct phone calling</p>
                            </div>
                            <Switch
                                checked={config.call_center_enabled}
                                onCheckedChange={(checked) => setConfig({ ...config, call_center_enabled: checked })}
                            />
                        </div>
                        {config.call_center_enabled && (
                            <div className="grid w-full max-w-sm items-center gap-1.5 pl-4 ml-4 border-l-2 border-purple-100">
                                <Label htmlFor="call_center">Phone Number</Label>
                                <Input
                                    id="call_center"
                                    value={config.call_center_number}
                                    onChange={(e) => setConfig({ ...config, call_center_number: e.target.value })}
                                    placeholder="+1234567890"
                                />
                            </div>
                        )}
                    </div>

                    {/* Live Chat */}
                    <div className="flex flex-col space-y-4 border-b pb-6">
                        <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                                <Label className="text-base font-semibold">In-App Live Chat</Label>
                                <p className="text-sm text-gray-500">Enable the in-app messaging system</p>
                            </div>
                            <Switch
                                checked={config.live_chat_enabled}
                                onCheckedChange={(checked) => setConfig({ ...config, live_chat_enabled: checked })}
                            />
                        </div>
                    </div>

                    <div className="flex justify-end pt-4">
                        <Button onClick={handleSaveConfig} disabled={saving} className="bg-[#1F2050] hover:bg-[#2d2e6a]">
                            {saving ? <LoadingAnimation className="mr-2 h-4 w-4" /> : <Save className="mr-2 h-4 w-4" />}
                            Save Contact Info
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* FAQs Management Card */}
            <Card className="w-full max-w-4xl mx-auto">
                <CardHeader className="flex flex-row items-center justify-between space-y-0">
                    <div>
                        <CardTitle className="text-2xl font-bold text-[#1F2050]">FAQ Management</CardTitle>
                        <CardDescription>Manage the list of frequently asked questions shown in the app.</CardDescription>
                    </div>
                    <Button onClick={handleAddFaq} className="bg-[#F27C22] hover:bg-[#e06b12]">
                        <Plus className="mr-2 h-4 w-4" /> Add FAQ
                    </Button>
                </CardHeader>
                <CardContent>
                    {loadingFaqs ? (
                        <div className="flex justify-center p-4"><LoadingAnimation className="h-10 w-auto" /></div>
                    ) : (
                        <div className="space-y-4">
                            {/* New FAQ Form */}
                            {newFaq && (
                                <Card className="border-2 border-dashed border-[#F27C22] shadow-sm">
                                    <CardContent className="pt-6 space-y-4">
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <Label>Category</Label>
                                                <Input
                                                    value={newFaq.category}
                                                    onChange={(e) => setNewFaq({ ...newFaq, category: e.target.value })}
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label>Sort Order</Label>
                                                <Input
                                                    type="number"
                                                    value={newFaq.sort_order}
                                                    onChange={(e) => setNewFaq({ ...newFaq, sort_order: parseInt(e.target.value) || 0 })}
                                                />
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Question</Label>
                                            <Input
                                                value={newFaq.question}
                                                onChange={(e) => setNewFaq({ ...newFaq, question: e.target.value })}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Answer</Label>
                                            <Textarea
                                                value={newFaq.answer}
                                                onChange={(e) => setNewFaq({ ...newFaq, answer: e.target.value })}
                                            />
                                        </div>
                                        <div className="flex justify-end gap-2">
                                            <Button variant="outline" onClick={() => setNewFaq(null)}>Cancel</Button>
                                            <Button className="bg-[#F27C22]" onClick={handleSaveNewFaq}>Create FAQ</Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            )}

                            {/* FAQs List */}
                            <div className="border rounded-lg overflow-hidden">
                                <table className="w-full text-sm">
                                    <thead className="bg-gray-50 border-b">
                                        <tr>
                                            <th className="px-4 py-3 text-left font-medium text-gray-500">Ord</th>
                                            <th className="px-4 py-3 text-left font-medium text-gray-500">Category</th>
                                            <th className="px-4 py-3 text-left font-medium text-gray-500">Question</th>
                                            <th className="px-4 py-3 text-right font-medium text-gray-500">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {faqs.map((faq) => (
                                            <tr key={faq.id} className="hover:bg-gray-50 transition-colors">
                                                {editingFaqId === faq.id ? (
                                                    <td colSpan={4} className="p-4 bg-blue-50/50">
                                                        <div className="space-y-4">
                                                            <div className="grid grid-cols-2 gap-4">
                                                                <div className="space-y-1">
                                                                    <Label className="text-xs">Category</Label>
                                                                    <Input
                                                                        value={faq.category}
                                                                        onChange={(e) => setFaqs(faqs.map(f => f.id === faq.id ? { ...f, category: e.target.value } : f))}
                                                                    />
                                                                </div>
                                                                <div className="space-y-1">
                                                                    <Label className="text-xs">Sort Order</Label>
                                                                    <Input
                                                                        type="number"
                                                                        value={faq.sort_order}
                                                                        onChange={(e) => setFaqs(faqs.map(f => f.id === faq.id ? { ...f, sort_order: parseInt(e.target.value) } : f))}
                                                                    />
                                                                </div>
                                                            </div>
                                                            <div className="space-y-1">
                                                                <Label className="text-xs">Question</Label>
                                                                <Input
                                                                    value={faq.question}
                                                                    onChange={(e) => setFaqs(faqs.map(f => f.id === faq.id ? { ...f, question: e.target.value } : f))}
                                                                />
                                                            </div>
                                                            <div className="space-y-1">
                                                                <Label className="text-xs">Answer</Label>
                                                                <Textarea
                                                                    value={faq.answer}
                                                                    onChange={(e) => setFaqs(faqs.map(f => f.id === faq.id ? { ...f, answer: e.target.value } : f))}
                                                                />
                                                            </div>
                                                            <div className="flex justify-end gap-2">
                                                                <Button size="sm" variant="ghost" onClick={() => setEditingFaqId(null)}><X className="h-4 w-4 mr-1" /> Cancel</Button>
                                                                <Button size="sm" className="bg-[#1F2050]" onClick={() => handleUpdateFaq(faq)}><Check className="h-4 w-4 mr-1" /> Save Update</Button>
                                                            </div>
                                                        </div>
                                                    </td>
                                                ) : (
                                                    <>
                                                        <td className="px-4 py-3">{faq.sort_order}</td>
                                                        <td className="px-4 py-3 font-medium">{faq.category}</td>
                                                        <td className="px-4 py-3 group">
                                                            <span className="font-semibold block">{faq.question}</span>
                                                            <span className="text-gray-500 text-xs line-clamp-1">{faq.answer}</span>
                                                        </td>
                                                        <td className="px-4 py-3 text-right">
                                                            <div className="flex justify-end gap-1">
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => setEditingFaqId(faq.id)}>
                                                                    <Edit2 className="h-4 w-4" />
                                                                </Button>
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600" onClick={() => handleDeleteFaq(faq.id)}>
                                                                    <Trash2 className="h-4 w-4" />
                                                                </Button>
                                                            </div>
                                                        </td>
                                                    </>
                                                )}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                {faqs.length === 0 && (
                                    <div className="p-8 text-center text-gray-500">No FAQs found. Click "Add FAQ" to create one.</div>
                                )}
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
