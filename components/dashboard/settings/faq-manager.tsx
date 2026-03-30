"use client";

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Plus, Edit2, Trash2, Search, FileQuestion } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { LoadingAnimation } from '@/components/ui/loading-screen';

interface FAQ {
    id: string;
    question: string;
    answer: string;
    category: string;
    is_active: boolean;
    sort_order: number;
    created_at?: string;
}

const CATEGORIES = ['Payments', 'Riders', 'Account', 'Orders', 'General'];

const FAQManager = () => {
    const [faqs, setFaqs] = useState<FAQ[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [editingFaq, setEditingFaq] = useState<Partial<FAQ> | null>(null);

    useEffect(() => {
        fetchFaqs();
    }, []);

    const fetchFaqs = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('faqs')
                .select('*')
                .order('category', { ascending: true })
                .order('sort_order', { ascending: true });

            if (error) throw error;
            setFaqs(data || []);
        } catch (error: any) {
            console.error('Error fetching FAQs:', error);
            toast.error('Failed to load FAQs');
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        if (!editingFaq?.question || !editingFaq?.answer || !editingFaq?.category) {
            toast.error("Please fill in all required fields");
            return;
        }

        try {
            setSaving(true);
            const payload = {
                ...editingFaq,
                updated_at: new Date().toISOString()
            };

            const { error } = editingFaq.id
                ? await supabase.from('faqs').update(payload).eq('id', editingFaq.id)
                : await supabase.from('faqs').insert([payload]);

            if (error) throw error;

            toast.success(editingFaq.id ? 'FAQ updated' : 'New FAQ created');
            setIsModalOpen(false);
            fetchFaqs();
        } catch (error: any) {
            console.error('Error saving FAQ:', error);
            toast.error('Failed to save FAQ');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this FAQ?')) return;

        try {
            const { error } = await supabase.from('faqs').delete().eq('id', id);
            if (error) throw error;
            toast.success('FAQ deleted');
            fetchFaqs();
        } catch (error: any) {
            console.error('Error deleting FAQ:', error);
            toast.error('Failed to delete FAQ');
        }
    };

    const openModal = (faq: FAQ | null = null) => {
        setEditingFaq(faq || {
            question: '',
            answer: '',
            category: 'General',
            is_active: true,
            sort_order: 0
        });
        setIsModalOpen(true);
    };

    const filteredFaqs = faqs.filter(f =>
        f.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        f.category.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
                <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                        placeholder="Search FAQs..."
                        className="pl-10 h-10 border-gray-200"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
                <Button
                    onClick={() => openModal()}
                    className="bg-[#F27C22] hover:bg-[#e6731d] text-white flex items-center gap-2"
                >
                    <Plus className="h-4 w-4" /> Add New FAQ
                </Button>
            </div>

            <div className="rounded-xl border border-gray-100 bg-white shadow-sm overflow-hidden">
                <Table>
                    <TableHeader className="bg-gray-50/50">
                        <TableRow>
                            <TableHead className="w-[200px]">Category</TableHead>
                            <TableHead>Question</TableHead>
                            <TableHead className="w-[100px]">Status</TableHead>
                            <TableHead className="text-right w-[150px]">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={4} className="h-48 text-center p-8">
                                    <div className="flex flex-col items-center justify-center gap-3">
                                        <LoadingAnimation className="h-24 w-auto" />
                                        <p className="text-xs font-medium text-[#F4821F] animate-pulse uppercase tracking-widest">
                                            Fetching Knowledge Base...
                                        </p>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : filteredFaqs.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={4} className="h-32 text-center text-gray-500 italic">
                                    <div className="flex flex-col items-center gap-2">
                                        <FileQuestion className="h-8 w-8 text-gray-200" />
                                        <span>No FAQs found matching your search</span>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredFaqs.map((faq) => (
                                <TableRow key={faq.id} className="hover:bg-gray-50/50 transition-colors">
                                    <TableCell>
                                        <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-100 uppercase text-[10px] font-bold">
                                            {faq.category}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="font-medium text-[#1F2050]">
                                        {faq.question}
                                    </TableCell>
                                    <TableCell>
                                        <Badge className={faq.is_active ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-gray-100 text-gray-500'}>
                                            {faq.is_active ? 'Active' : 'Hidden'}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-1">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                                onClick={() => openModal(faq)}
                                            >
                                                <Edit2 className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                                                onClick={() => handleDelete(faq.id)}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Modal for Create/Edit */}
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogContent className="sm:max-w-[600px]">
                    <DialogHeader>
                        <DialogTitle>{editingFaq?.id ? 'Edit FAQ' : 'Add New FAQ'}</DialogTitle>
                        <DialogDescription>
                            Create or update FAQ entries for the mobile app users.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-6 py-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="category">Category</Label>
                                <Select
                                    value={editingFaq?.category}
                                    onValueChange={(val) => setEditingFaq({ ...editingFaq, category: val })}
                                >
                                    <SelectTrigger id="category">
                                        <SelectValue placeholder="Select category" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {CATEGORIES.map(cat => (
                                            <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2 text-right">
                                <Label className="block pr-1">Active Status</Label>
                                <div className="flex items-center justify-end h-10 gap-2">
                                    <span className="text-xs text-gray-500">{editingFaq?.is_active ? 'Visible' : 'Hidden'}</span>
                                    <Switch
                                        checked={editingFaq?.is_active}
                                        onCheckedChange={(val) => setEditingFaq({ ...editingFaq, is_active: val })}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="question">Question</Label>
                            <Input
                                id="question"
                                value={editingFaq?.question || ''}
                                onChange={(e) => setEditingFaq({ ...editingFaq, question: e.target.value })}
                                placeholder="e.g. How do I change my profile name?"
                                className="h-11"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="answer">Detailed Answer</Label>
                            <Textarea
                                id="answer"
                                value={editingFaq?.answer || ''}
                                onChange={(e) => setEditingFaq({ ...editingFaq, answer: e.target.value })}
                                placeholder="Provide the solution/answer here..."
                                className="min-h-[150px] resize-none"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="sort_order">Display Order (Lower numbers show first)</Label>
                            <Input
                                id="sort_order"
                                type="number"
                                value={editingFaq?.sort_order || 0}
                                onChange={(e) => setEditingFaq({ ...editingFaq, sort_order: parseInt(e.target.value) || 0 })}
                                className="h-11 w-32"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                        <Button
                            onClick={handleSave}
                            disabled={saving}
                            className="bg-[#1F2050] hover:bg-[#151936] text-white px-6"
                        >
                            {saving ? <LoadingAnimation className="mr-2 h-4 w-4" /> : null}
                            {editingFaq?.id ? 'Save Changes' : 'Create FAQ'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default FAQManager;
