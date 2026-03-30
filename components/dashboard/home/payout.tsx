import React, { useState, useEffect } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { supabase } from '@/lib/supabase';
import { LoadingAnimation } from '@/components/ui/loading-screen';

interface Payout {
  id: string;
  userName: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  date: string;
}

const PayoutRequest: React.FC = () => {
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  useEffect(() => {
    fetchPayouts();
  }, []);

  const fetchPayouts = async () => {
    try {
      const { data, error } = await supabase
        .from('withdrawals')
        .select(`
          id,
          amount,
          status,
          created_at,
          user_id
        `)
        .order('created_at', { ascending: false })
        .limit(20); // Limit for performance

      if (error) throw error;

      // For user names, we'll fetch profiles in a second step to avoid complex joins if RLS is strict
      // Or we can try to join if relations are set up. Let's do separate fetch for simplicity and robustness.
      const userIds = Array.from(new Set(data.map(p => p.user_id)));

      let profilesMap: Record<string, string> = {};

      if (userIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, first_name, last_name')
          .in('id', userIds);

        if (profiles) {
          profiles.forEach(p => {
            profilesMap[p.id] = `${p.first_name} ${p.last_name}`;
          });
        }
      }

      const formattedPayouts: Payout[] = data.map(item => ({
        id: item.id.substring(0, 8), // Shorten ID for display
        userName: profilesMap[item.user_id] || 'Unknown User',
        amount: item.amount,
        status: item.status as Payout['status'],
        date: new Date(item.created_at).toLocaleDateString(),
      }));

      setPayouts(formattedPayouts);
    } catch (error: any) {
      if (error.name === 'AbortError' || error?.message?.includes('aborted')) return;
      console.error('Error fetching payouts:', error);
    } finally {
      setLoading(false);
    }
  };

  const totalPages = Math.ceil(payouts.length / itemsPerPage);
  const paginatedPayouts = payouts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const getStatusBadgeClass = (status: Payout['status']) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="container px-6 py-20 flex flex-col items-center justify-center bg-white/50 rounded-2xl border border-dashed border-gray-200">
        <LoadingAnimation className="h-32 w-auto mb-4" />
        <p className="text-sm font-medium text-[#F4821F] animate-pulse uppercase tracking-widest">
          Processing Payout Data...
        </p>
      </div>
    );
  }

  if (payouts.length === 0) {
    return (
      <div className="container px-6 py-10">
        <div className="rounded-md border p-8 text-center bg-gray-50/50">
          <p className="text-gray-500">No payout requests found.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container px-6 py-10">
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="">ID</TableHead>
              <TableHead>User</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedPayouts.map((payout) => (
              <TableRow key={payout.id}>
                <TableCell className="font-medium">{payout.id}</TableCell>
                <TableCell>{payout.userName}</TableCell>
                <TableCell className="text-right">₦{payout.amount.toFixed(2)}</TableCell>
                <TableCell>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadgeClass(payout.status)}`}>
                    {payout.status}
                  </span>
                </TableCell>
                <TableCell className="text-right">{payout.date}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 bg-white border-t border-gray-200 sm:px-6">
          <div className="text-sm text-gray-700">
            Showing <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> to{' '}
            <span className="font-medium">{Math.min(currentPage * itemsPerPage, payouts.length)}</span> of{' '}
            <span className="font-medium">{payouts.length}</span> results
          </div>
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (currentPage > 1) handlePageChange(currentPage - 1);
                  }}
                />
              </PaginationItem>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <PaginationItem key={page}>
                  <PaginationLink
                    href="#"
                    isActive={currentPage === page}
                    onClick={(e) => {
                      e.preventDefault();
                      handlePageChange(page);
                    }}
                  >
                    {page}
                  </PaginationLink>
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (currentPage < totalPages) handlePageChange(currentPage + 1);
                  }}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  );
};

export default PayoutRequest;