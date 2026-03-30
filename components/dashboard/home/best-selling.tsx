"use client";

import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { LoadingAnimation } from "@/components/ui/loading-screen";

interface BestSellingItem {
  id: string;
  item: string;
  vendor: string;
  category: string;
  price: number;
  sold: number;
}

const BestSelling = () => {
  const [items, setItems] = useState<BestSellingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  useEffect(() => {
    fetchBestSelling();
  }, []);

  const fetchBestSelling = async () => {
    try {
      // 1. Fetch order items to aggregate sales
      const { data: orderItems, error: orderError } = await supabase
        .from('order_items')
        .select('menu_item_id, quantity')
        .limit(200);

      if (orderError) throw orderError;

      // 2. Aggregate sales by menu_item_id
      const salesMap: Record<string, number> = {};
      orderItems?.forEach(item => {
        if (!item.menu_item_id) return;
        salesMap[item.menu_item_id] = (salesMap[item.menu_item_id] || 0) + (item.quantity || 1);
      });

      // 3. Sort by sales count and take top 10
      const sortedItemIds = Object.keys(salesMap).sort((a, b) => salesMap[b] - salesMap[a]).slice(0, 10);

      if (sortedItemIds.length === 0) {
        setItems([]);
        setLoading(false);
        return;
      }

      // 4. Fetch menu item details
      const { data: menuItems, error: menuError } = await supabase
        .from('menu_items')
        .select('id, name, price, category, restaurant_id')
        .in('id', sortedItemIds);

      if (menuError) throw menuError;

      // 5. Fetch restaurant names
      const restaurantIds = Array.from(new Set(menuItems?.map(i => i.restaurant_id).filter(Boolean) || []));
      let vendorMap: Record<string, string> = {};

      if (restaurantIds.length > 0) {
        const { data: restaurants } = await supabase
          .from('restaurants')
          .select('id, name')
          .in('id', restaurantIds);

        restaurants?.forEach(r => {
          vendorMap[r.id] = r.name;
        });
      }

      // 6. Merge data
      const bestSellingData: BestSellingItem[] = sortedItemIds.map(id => {
        const menuItem = menuItems?.find(m => m.id === id);
        if (!menuItem) return null;
        return {
          id: menuItem.id,
          item: menuItem.name,
          vendor: vendorMap[menuItem.restaurant_id] || 'Unknown Vendor',
          category: menuItem.category || 'Uncategorized',
          price: parseFloat(menuItem.price.toString()),
          sold: salesMap[id]
        };
      }).filter((item): item is BestSellingItem => item !== null);

      setItems(bestSellingData);
    } catch (error: any) {
      console.error("Error fetching best selling items:", error?.message || JSON.stringify(error));
    } finally {
      setLoading(false);
    }
  };

  const totalPages = Math.ceil(items.length / itemsPerPage);
  const paginatedItems = items.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  if (loading) {
    return (
      <div className="container px-6 py-20 flex flex-col items-center justify-center bg-white/50 rounded-2xl border border-dashed border-gray-200">
        <LoadingAnimation className="h-32 w-auto mb-4" />
        <p className="text-sm font-medium text-[#F4821F] animate-pulse uppercase tracking-widest">
          Analyzing Top Performers...
        </p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container px-6 py-10">
        <div className="rounded-md border p-8 text-center bg-gray-50/50">
          <p className="text-gray-500">No sales data available yet.</p>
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
              <TableHead>Item</TableHead>
              <TableHead>Vendor</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="text-right">Price</TableHead>
              <TableHead className="text-right">Units Sold</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedItems.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-medium">{item.item}</TableCell>
                <TableCell>{item.vendor}</TableCell>
                <TableCell>{item.category}</TableCell>
                <TableCell className="text-right">₦{item.price.toFixed(2)}</TableCell>
                <TableCell className="text-right">{item.sold}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 bg-white border-t border-gray-200 sm:px-6">
          <div className="text-sm text-gray-700">
            Showing <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> to{' '}
            <span className="font-medium">{Math.min(currentPage * itemsPerPage, items.length)}</span> of{' '}
            <span className="font-medium">{items.length}</span> results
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
}

export default BestSelling;