"use client";

import { useEffect, useCallback } from "react";
import { useCustomerStore } from "@/stores/customer-store";
import { fetchCustomers, fetchCustomerDetail, addFollowup } from "@/api/customers";
import { MOCK_CUSTOMERS, MOCK_DETAIL } from "@/api/mock-customers";
import { usePolling } from "@/hooks/use-polling";
import LastUpdatedIndicator from "@/components/common/last-updated-indicator";
import CustomerFilterBar from "@/components/features/customers/customer-filter-bar";
import CustomerTable from "@/components/features/customers/customer-table";
import CustomerDetailPanel from "@/components/features/customers/customer-detail-panel";

export default function CustomersPage() {
  const {
    items, pagination, filters, loading,
    setItems, setFilters, setLoading,
    selectedId, selectCustomer,
    setDetail, setDetailOpen,
  } = useCustomerStore();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetchCustomers({
        page: pagination.page,
        page_size: pagination.page_size,
        search: filters.search || undefined,
        status: filters.status || undefined,
        level: filters.level || undefined,
        source: filters.source || undefined,
        sort: filters.sort,
      });
      setItems(result.items, result.pagination);
    } catch (err) {
      console.warn("API unreachable, using mock data:", (err as Error).message);
      // Filter mock data client-side to simulate server filtering
      let filtered = [...MOCK_CUSTOMERS];

      // Apply search filter
      if (filters.search) {
        const s = filters.search.toLowerCase();
        filtered = filtered.filter(
          (c) => c.name.includes(s) || c.phone.includes(s)
        );
      }

      // Apply status filter
      if (filters.status) {
        filtered = filtered.filter((c) => c.status === filters.status);
      }

      // Apply level filter
      if (filters.level) {
        filtered = filtered.filter((c) => c.level === filters.level);
      }

      // Apply source filter
      if (filters.source) {
        filtered = filtered.filter((c) => c.source === filters.source);
      }

      // Apply sort
      if (filters.sort === "created_at_asc") {
        filtered.sort((a, b) => (a.created_at || "").localeCompare(b.created_at || ""));
      } else if (filters.sort === "last_followup_desc") {
        filtered.sort((a, b) => (b.last_followup_at || "").localeCompare(a.last_followup_at || ""));
      } else if (filters.sort === "last_followup_asc") {
        filtered.sort((a, b) => (a.last_followup_at || "").localeCompare(b.last_followup_at || ""));
      } else {
        // default: created_at_desc
        filtered.sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
      }

      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pagination.page_size));
      const start = (pagination.page - 1) * pagination.page_size;
      const paged = filtered.slice(start, start + pagination.page_size);

      setItems(paged, {
        page: pagination.page,
        page_size: pagination.page_size,
        total,
        total_pages: totalPages,
      });
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.page_size, filters, setItems, setLoading]);

  useEffect(() => {
    load();
  }, [load]);

  const { refresh, lastUpdated } = usePolling(load, { intervalMs: 30000, enabled: true });

  const handleSelectCustomer = useCallback(async (id: number) => {
    selectCustomer(id);
    try {
      const detail = await fetchCustomerDetail(id);
      setDetail(detail);
    } catch {
      console.warn("API unreachable, using mock detail");
      const mockDetail = MOCK_DETAIL[id];
      if (mockDetail) {
        setDetail(mockDetail);
      }
    }
    setDetailOpen(true);
  }, [selectCustomer, setDetail, setDetailOpen]);

  const handleCreate = () => {
    // Placeholder for create customer modal - Phase 2 enhancement
    alert("新建客户功能开发中，请在后续版本中使用。");
  };

  return (
    <div>
      {/* Page Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">客户中心</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            管理和跟进所有销售线索与客户
          </p>
        </div>
        <div className="flex items-center gap-4">
          <LastUpdatedIndicator lastUpdated={lastUpdated} loading={loading} onRefresh={refresh} />
          <div className="text-xs text-gray-400">
            共 {pagination.total || items.length} 位客户
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <CustomerFilterBar onCreate={handleCreate} />

      {/* Table */}
      <CustomerTable
        items={items}
        loading={loading}
        sort={filters.sort}
        onSort={(s) => setFilters({ sort: s })}
        onSelect={handleSelectCustomer}
      />

      {/* Detail Slide-over */}
      <CustomerDetailPanel />
    </div>
  );
}
