"use client";

import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import SupportSettings from '@/components/dashboard/settings/support-settings';
import FAQManager from '@/components/dashboard/settings/faq-manager';
import { Wrench, FileQuestion, ShieldCheck } from 'lucide-react';

const SupportAndFAQPage = () => {
    return (
        <div className="min-h-screen bg-gray-50/50 p-6 md:p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 text-[#F27C22] font-bold text-sm tracking-widest uppercase mb-2">
                            <ShieldCheck className="h-4 w-4" />
                            Admin Control Center
                        </div>
                        <h1 className="text-3xl font-extrabold text-[#1F2050] tracking-tight">Support & FAQ Management</h1>
                        <p className="text-gray-500 mt-1 max-w-2xl text-lg">
                            Configure how users contact support and manage the help documentation visible in the mobile app.
                        </p>
                    </div>
                </div>

                {/* Management Interface */}
                <Tabs defaultValue="support" className="w-full">
                    <TabsList className="bg-white border p-1 rounded-xl h-auto mb-8 shadow-sm">
                        <TabsTrigger
                            value="support"
                            className="rounded-lg data-[state=active]:bg-[#1F2050] data-[state=active]:text-white px-6 py-2.5 flex items-center gap-2"
                        >
                            <Wrench className="h-4 w-4" />
                            Support Contact Config
                        </TabsTrigger>
                        <TabsTrigger
                            value="faqs"
                            className="rounded-lg data-[state=active]:bg-[#1F2050] data-[state=active]:text-white px-6 py-2.5 flex items-center gap-2"
                        >
                            <FileQuestion className="h-4 w-4" />
                            FAQ Knowledge Base
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="support" className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <SupportSettings />
                    </TabsContent>

                    <TabsContent value="faqs" className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <FAQManager />
                    </TabsContent>
                </Tabs>

                {/* Footer Notice */}
                <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-6 mt-12 flex items-start gap-4">
                    <div className="p-2 bg-blue-500 rounded-lg text-white mt-1">
                        <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div>
                        <h4 className="font-bold text-blue-900">Developer Note</h4>
                        <p className="text-blue-700/80 text-sm mt-1">
                            Changes made here are visible in the mobile app in real-time. Ensure phone numbers are stored in international format (e.g., +2348000000000) for WhatsApp and Call Center links to work correctly on devices.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SupportAndFAQPage;
