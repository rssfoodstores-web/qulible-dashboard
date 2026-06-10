"use client";

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
    DollarSign, ArrowUpRight, ArrowDownLeft,
    Calendar, RefreshCw, Search
} from 'lucide-react';
import { LoadingAnimation } from "@/components/ui/loading-screen";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

interface Transaction {
    id: string;
    amount: number;
    type: 'credit' | 'debit';
    description: string;
    reference: string;
    created_at: string;
}

const moneyFormatter = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

const formatMoney = (value: number) => moneyFormatter.format(Number(value || 0));

const AdminWallet = () => {
    const [balance, setBalance] = useState<number>(0);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        fetchWalletData();
    }, []);

    const fetchWalletData = async () => {
        try {
            setLoading(true);

            // 1. Fetch Admin Wallet Balance
            const { data: walletData, error: walletError } = await supabase
                .from('wallets')
                .select('balance, id')
                .eq('type', 'admin')
                .single();

            if (walletError) throw walletError;
            setBalance(Number(walletData.balance) || 0);

            // 2. Fetch Transactions for this wallet
            const { data: transData, error: transError } = await supabase
                .from('transactions')
                .select('*')
                .eq('wallet_id', walletData.id)
                .order('created_at', { ascending: false });

            if (transError) throw transError;
            setTransactions(transData || []);

        } catch (error: unknown) {
            const normalizedError = error as { message?: string; details?: string; hint?: string; code?: string };
            console.error('Error fetching admin wallet:', {
                message: normalizedError.message,
                details: normalizedError.details,
                hint: normalizedError.hint,
                code: normalizedError.code,
                full: error
            });
            toast.error(`Failed to load wallet data: ${normalizedError.message || 'Unknown error'}`);
        } finally {
            setLoading(false);
        }
    };

    const filteredTransactions = transactions.filter(tx =>
        tx.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tx.reference?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tx.amount.toString().includes(searchTerm)
    );

    const promotionRevenue = transactions
        .filter((tx) => tx.type === 'credit' && tx.description?.toLowerCase().includes('promotion'))
        .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);

    if (loading) {
        return (
            <div className="flex h-[400px] flex-col items-center justify-center gap-4 bg-white/50 rounded-3xl border border-dashed border-gray-200 m-6">
                <LoadingAnimation className="h-32 w-auto" />
                <p className="text-sm font-medium text-[#F4821F] animate-pulse uppercase tracking-widest">
                    Loading Wallet Data...
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-6 p-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-[#1F2050]">Platform Wallet</h1>
                    <p className="text-gray-500">Manage platform service fees and financial logs.</p>
                </div>
                <button
                    onClick={fetchWalletData}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors text-sm font-medium"
                >
                    <RefreshCw className="h-4 w-4" /> Refresh Data
                </button>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="bg-[#1F2050] text-white overflow-hidden relative">
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                        <DollarSign size={80} />
                    </div>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-blue-200 uppercase tracking-wider">Available Balance</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">{formatMoney(balance)}</div>
                        <p className="text-xs text-blue-300 mt-1">Accumulated platform service fees</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-gray-500 uppercase tracking-wider">Total Transactions</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">{transactions.length}</div>
                        <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1">
                            <ArrowUpRight className="h-3 w-3" /> All time records
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-gray-500 uppercase tracking-wider">Promotion Revenue</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-emerald-600">
                            {formatMoney(promotionRevenue)}
                        </div>
                        <p className="text-xs text-gray-400 mt-1 italic">Credits tagged as promotion money</p>
                    </CardContent>
                </Card>
            </div>

            {/* Transactions Table */}
            <Card>
                <CardHeader>
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div>
                            <CardTitle>Transaction History</CardTitle>
                            <CardDescription>A detailed log of all platform financial movements.</CardDescription>
                        </div>
                        <div className="relative w-full md:w-72">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input
                                placeholder="Search transactions..."
                                className="pl-10"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="rounded-md border overflow-hidden">
                        <Table>
                            <TableHeader className="bg-gray-50/50">
                                <TableRow>
                                    <TableHead>Description</TableHead>
                                    <TableHead>Reference</TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredTransactions.length > 0 ? (
                                    filteredTransactions.map((tx) => (
                                        <TableRow key={tx.id} className="hover:bg-gray-50/50 transition-colors">
                                            <TableCell>
                                                <div className="font-medium text-gray-900">{tx.description}</div>
                                            </TableCell>
                                            <TableCell className="font-mono text-xs text-gray-500">
                                                {tx.reference || 'N/A'}
                                            </TableCell>
                                            <TableCell className="text-gray-600 flex items-center gap-1.5">
                                                <Calendar className="h-3 w-3" />
                                                {new Date(tx.created_at).toLocaleDateString()}
                                            </TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant="secondary"
                                                    className={tx.type === 'credit'
                                                        ? "bg-emerald-50 text-emerald-700 border-emerald-100"
                                                        : "bg-red-50 text-red-700 border-red-100"}
                                                >
                                                    {tx.type === 'credit' ? (
                                                        <span className="flex items-center gap-1"><ArrowUpRight className="h-3 w-3" /> Credit</span>
                                                    ) : (
                                                        <span className="flex items-center gap-1"><ArrowDownLeft className="h-3 w-3" /> Debit</span>
                                                    )}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className={`text-right font-bold ${tx.type === 'credit' ? 'text-emerald-600' : 'text-red-600'}`}>
                                                {tx.type === 'credit' ? '+' : '-'}{formatMoney(tx.amount)}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-32 text-center text-gray-500">
                                            No transactions found matching your criteria.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

export default AdminWallet;
