"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/lib/supabase";
import { ArrowUpDown, Edit2, Plus, Tag, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

type Category = {
    id: string;
    name: string;
    type: 'restaurant' | 'store';
    is_active: boolean;
    sort_order: number;
    created_at: string;
};

export default function CategoriesPage() {
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'restaurant' | 'store'>('restaurant');

    // Modal state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<Category | null>(null);
    const [formData, setFormData] = useState({ name: '', sort_order: '0' });
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetchCategories();
    }, []);

    const fetchCategories = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('categories')
                .select('*')
                .order('sort_order', { ascending: true })
                .order('created_at', { ascending: false });

            if (error) throw error;
            setCategories(data || []);
        } catch (error: any) {
            toast.error("Failed to load categories: " + error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenModal = (category?: Category) => {
        if (category) {
            setEditingCategory(category);
            setFormData({ name: category.name, sort_order: category.sort_order.toString() });
        } else {
            setEditingCategory(null);
            setFormData({ name: '', sort_order: '0' });
        }
        setIsModalOpen(true);
    };

    const handleSave = async () => {
        if (!formData.name.trim()) {
            toast.error("Category name is required");
            return;
        }

        setSaving(true);
        try {
            const payload = {
                name: formData.name.trim(),
                type: activeTab,
                sort_order: parseInt(formData.sort_order) || 0
            };

            if (editingCategory) {
                const { error } = await supabase
                    .from('categories')
                    .update(payload)
                    .eq('id', editingCategory.id);
                if (error) throw error;
                toast.success("Category updated");
            } else {
                const { error } = await supabase
                    .from('categories')
                    .insert([payload]);
                if (error) throw error;
                toast.success("Category created");
            }
            setIsModalOpen(false);
            fetchCategories();
        } catch (error: any) {
            toast.error(error.message);
        } finally {
            setSaving(false);
        }
    };

    const handleToggleActive = async (category: Category) => {
        try {
            const { error } = await supabase
                .from('categories')
                .update({ is_active: !category.is_active })
                .eq('id', category.id);
            if (error) throw error;

            setCategories(categories.map(c =>
                c.id === category.id ? { ...c, is_active: !c.is_active } : c
            ));
            toast.success(`Category ${!category.is_active ? 'activated' : 'deactivated'}`);
        } catch (error: any) {
            toast.error("Failed to update status");
        }
    };

    const handleDelete = async (id: string, name: string) => {
        if (!window.confirm(`Are you sure you want to delete the category "${name}"?`)) return;

        try {
            const { error } = await supabase
                .from('categories')
                .delete()
                .eq('id', id);
            if (error) throw error;

            setCategories(categories.filter(c => c.id !== id));
            toast.success("Category deleted");
        } catch (error: any) {
            toast.error("Failed to delete category: " + error.message);
        }
    };

    const filteredCategories = categories.filter(c => c.type === activeTab);

    return (
        <div className="p-8 max-w-[1400px] mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Header */}
            <div className="flex justify-between items-start">
                <div>
                    <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent mb-2">
                        Categories configuration
                    </h1>
                    <p className="text-gray-500 text-lg">Manage filter categories for restaurants and stores.</p>
                </div>
                <Button
                    onClick={() => handleOpenModal()}
                    className="bg-[#f27c22] hover:bg-[#d96b1c] text-white shadow-lg shadow-[#f27c22]/20 rounded-xl px-6"
                >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Category
                </Button>
            </div>

            <Tabs defaultValue="restaurant" value={activeTab} onValueChange={(val: any) => setActiveTab(val)} className="w-full">
                <TabsList className="grid w-full grid-cols-2 max-w-[400px] mb-8 bg-gray-100/80 p-1 rounded-xl">
                    <TabsTrigger value="restaurant" className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-[#f27c22] data-[state=active]:shadow-sm">
                        Restaurant Menus
                    </TabsTrigger>
                    <TabsTrigger value="store" className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-[#f27c22] data-[state=active]:shadow-sm">
                        Store Items
                    </TabsTrigger>
                </TabsList>

                <div className="bg-white/60 backdrop-blur-sm shadow-sm border border-gray-100 rounded-2xl overflow-hidden">
                    <Table>
                        <TableHeader className="bg-gray-50/50">
                            <TableRow className="hover:bg-transparent">
                                <TableHead className="w-[100px] font-semibold">Sort Order</TableHead>
                                <TableHead className="font-semibold text-gray-900">Name</TableHead>
                                <TableHead className="w-[150px] font-semibold text-gray-900">Status</TableHead>
                                <TableHead className="w-[150px] text-right font-semibold text-gray-900">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-32 text-center text-gray-500">Loading categories...</TableCell>
                                </TableRow>
                            ) : filteredCategories.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-32 text-center">
                                        <div className="flex flex-col items-center justify-center text-gray-500">
                                            <Tag className="w-8 h-8 mb-2 opacity-20" />
                                            <p>No categories found for {activeTab}s.</p>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredCategories.map((cat) => (
                                    <TableRow key={cat.id} className="group hover:bg-gray-50/50 transition-colors">
                                        <TableCell>
                                            <div className="flex items-center gap-2 text-gray-500">
                                                <ArrowUpDown className="w-3 h-3 opacity-50" />
                                                <span className="font-medium text-gray-700">{cat.sort_order}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="font-medium text-gray-900">{cat.name}</TableCell>
                                        <TableCell>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleToggleActive(cat)}
                                                className={`h-7 px-3 text-xs rounded-full font-medium ${cat.is_active
                                                        ? 'bg-green-100 text-green-700 hover:bg-green-200 hover:text-green-800'
                                                        : 'bg-red-100 text-red-700 hover:bg-red-200 hover:text-red-800'
                                                    }`}
                                            >
                                                {cat.is_active ? 'Active' : 'Hidden'}
                                            </Button>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <Button
                                                    variant="outline"
                                                    size="icon"
                                                    onClick={() => handleOpenModal(cat)}
                                                    className="h-8 w-8 rounded-lg border-gray-200 hover:border-[#f27c22] hover:text-[#f27c22]"
                                                >
                                                    <Edit2 className="w-4 h-4" />
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="icon"
                                                    onClick={() => handleDelete(cat.id, cat.name)}
                                                    className="h-8 w-8 rounded-lg border-red-100 hover:bg-red-50 hover:border-red-200 text-red-600"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </Tabs>

            {/* Modal */}
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogContent className="sm:max-w-[425px] rounded-2xl">
                    <DialogHeader>
                        <DialogTitle className="text-xl">{editingCategory ? 'Edit Category' : 'New Category'}</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">Category Name</label>
                            <Input
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                placeholder="e.g. African Dishes"
                                className="rounded-xl border-gray-200 focus-visible:ring-[#f27c22]"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">Sort Order (Optional)</label>
                            <Input
                                type="number"
                                value={formData.sort_order}
                                onChange={(e) => setFormData({ ...formData, sort_order: e.target.value })}
                                placeholder="0"
                                className="rounded-xl border-gray-200 focus-visible:ring-[#f27c22]"
                            />
                            <p className="text-xs text-gray-500">Lower numbers appear first in the app.</p>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setIsModalOpen(false)}
                            className="rounded-xl"
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSave}
                            disabled={saving}
                            className="bg-[#f27c22] hover:bg-[#d96b1c] rounded-xl text-white"
                        >
                            {saving ? "Saving..." : "Save Category"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
