"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuthStore } from "@/stores";
import {
  fetchMyReports,
  checkToday,
  submitDailyReport,
  fetchPendingReviews,
  reviewReport,
  fetchMonthlyStats,
} from "@/api/daily-reports";
import type { DailyReportItem, MonthlyStats } from "@/api/daily-reports";
import {
  MOCK_ITEMS,
  MOCK_PENDING,
  MOCK_MONTHLY,
  MOCK_USER_ID,
} from "@/api/mock-daily-reports";
import { usePolling } from "@/hooks/use-polling";
import LastUpdatedIndicator from "@/components/common/last-updated-indicator";
import ReportForm from "@/components/features/daily-report/report-form";
import ReportTable from "@/components/features/daily-report/report-table";
import ReviewPanel from "@/components/features/daily-report/review-panel";
import MonthlyStatsBar from "@/components/features/daily-report/monthly-stats-bar";

function todayStr(): string {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

export default function DailyReportPage() {
  const user = useAuthStore((s) => s.user);
  const role = user?.role ?? "sales";
  const uid = user?.id ?? MOCK_USER_ID;

  const [tab, setTab] = useState<"my" | "review">("my");
  const [today] = useState(todayStr);

  // My reports
  const [myItems, setMyItems] = useState<DailyReportItem[]>([]);
  const [todayReport, setTodayReport] = useState<DailyReportItem | null>(null);
  const [myLoading, setMyLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  // Review
  const [pendingItems, setPendingItems] = useState<DailyReportItem[]>([]);
  const [reviewTarget, setReviewTarget] = useState<DailyReportItem | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);

  // Monthly stats
  const [monthlyStats, setMonthlyStats] = useState<MonthlyStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const loadMyReports = useCallback(async () => {
    try {
      const [items, todayItem] = await Promise.all([
        fetchMyReports(),
        checkToday(),
      ]);
      setMyItems(items.items || []);
      setTodayReport(todayItem);
    } catch {
      setMyItems(MOCK_ITEMS.filter((i) => i.user_id === uid));
      const todayMock = MOCK_ITEMS.find(
        (i) => i.user_id === uid && i.report_date === todayStr(),
      );
      setTodayReport(todayMock || null);
    } finally {
      setMyLoading(false);
    }
  }, [uid]);

  const loadPendingReviews = useCallback(async () => {
    try {
      const result = await fetchPendingReviews();
      setPendingItems(result.items || []);
    } catch {
      setPendingItems(MOCK_PENDING);
    }
  }, []);

  const loadMonthlyStats = useCallback(async () => {
    try {
      const stats = await fetchMonthlyStats();
      setMonthlyStats(stats);
    } catch {
      setMonthlyStats(MOCK_MONTHLY);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMyReports();
    loadMonthlyStats();
  }, [loadMyReports, loadMonthlyStats]);

  useEffect(() => {
    if (tab === "review") loadPendingReviews();
  }, [tab, loadPendingReviews]);

  const loadAll = useCallback(async () => {
    await Promise.all([loadMyReports(), loadMonthlyStats(), tab === "review" ? loadPendingReviews() : Promise.resolve()]);
  }, [loadMyReports, loadMonthlyStats, tab, loadPendingReviews]);

  const { refresh, lastUpdated } = usePolling(loadAll, { intervalMs: 30000, enabled: true });

  const handleSubmit = async (formData: {
    report_date: string;
    store_visits: number;
    test_drives: number;
    orders_count: number;
    deliveries: number;
    notes: string;
  }) => {
    setSubmitLoading(true);
    try {
      const result = await submitDailyReport(formData);
      setTodayReport(result);
      setMyItems((p) => {
        const idx = p.findIndex((i) => i.report_date === result.report_date);
        if (idx >= 0) {
          const updated = [...p];
          updated[idx] = result;
          return updated;
        }
        return [result, ...p];
      });
    } catch {
      // mock fallback
      const mock: DailyReportItem = {
        id: 99,
        user_id: uid,
        user_name: user?.name ?? "当前用户",
        report_date: formData.report_date,
        store_visits: formData.store_visits,
        test_drives: formData.test_drives,
        orders_count: formData.orders_count,
        deliveries: formData.deliveries,
        test_drive_cvr: formData.test_drives
          ? Number((formData.orders_count / formData.test_drives).toFixed(3))
          : null,
        visit_to_drive_cvr: formData.store_visits
          ? Number((formData.test_drives / formData.store_visits).toFixed(3))
          : null,
        notes: formData.notes || null,
        status: todayReport?.status === "rejected" ? "submitted" : "submitted",
        is_anomaly: formData.store_visits >= 200,
        anomaly_reason: formData.store_visits >= 200 ? `进店量异常偏高 (${formData.store_visits})` : null,
        reviewed_by: null,
        reviewer_name: null,
        reviewed_at: null,
        review_note: null,
        created_at: new Date().toISOString().slice(0, 19).replace("T", " "),
      };
      setTodayReport(mock);
      setMyItems((p) => {
        const idx = p.findIndex((i) => i.report_date === mock.report_date);
        if (idx >= 0) {
          const updated = [...p];
          updated[idx] = mock;
          return updated;
        }
        return [mock, ...p];
      });
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleReview = async (
    reportId: number,
    action: "approved" | "rejected",
    note: string,
  ) => {
    setReviewLoading(true);
    try {
      await reviewReport(reportId, action, note);
    } catch {
      // mock: inline update
    }
    // apply locally
    const newStatus = action === "approved" ? "reviewed" : "rejected";
    setPendingItems((p) => p.filter((i) => i.id !== reportId));
    setMyItems((p) =>
      p.map((i) =>
        i.id === reportId
          ? { ...i, status: newStatus, review_note: note, reviewer_name: user?.name ?? null, reviewed_at: new Date().toISOString().slice(0, 19).replace("T", " ") }
          : i,
      ),
    );
    if (todayReport && todayReport.id === reportId) {
      setTodayReport((prev) =>
        prev
          ? { ...prev, status: newStatus, review_note: note, reviewer_name: user?.name ?? null, reviewed_at: new Date().toISOString().slice(0, 19).replace("T", " ") }
          : prev,
      );
    }
    setReviewOpen(false);
    setReviewTarget(null);
    setReviewLoading(false);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">日报管理</h1>
          <p className="text-sm text-gray-400 mt-0.5">销售数据填报、历史记录与审核</p>
        </div>
        <div className="flex items-center gap-4">
          <LastUpdatedIndicator lastUpdated={lastUpdated} loading={myLoading || statsLoading} onRefresh={refresh} />
          {role !== "sales" && (
            <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setTab("my")}
                className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${
                  tab === "my" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                }`}
              >
                我的日报
              </button>
              <button
                onClick={() => setTab("review")}
                className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${
                  tab === "review" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                }`}
              >
                待审核 {pendingItems.length > 0 && `(${pendingItems.length})`}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Monthly Stats */}
      <MonthlyStatsBar stats={monthlyStats} loading={statsLoading} />

      {tab === "my" && (
        <>
          {/* Submit / Edit Today */}
          <ReportForm
            today={today}
            existing={todayReport}
            loading={submitLoading}
            onSubmit={handleSubmit}
          />

          {/* History Table */}
          <div>
            <h3 className="text-base font-semibold text-gray-900 mb-3">历史日报</h3>
            <ReportTable
              items={myItems}
              loading={myLoading}
              role={role}
              currentUserId={uid}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
          </div>
        </>
      )}

      {tab === "review" && (
        <div>
          <h3 className="text-base font-semibold text-gray-900 mb-3">待审核列表</h3>
          <ReportTable
            items={pendingItems}
            loading={false}
            role={role}
            currentUserId={uid}
            selectedId={null}
            onSelect={() => {}}
            onReview={(report) => {
              setReviewTarget(report);
              setReviewOpen(true);
            }}
          />
        </div>
      )}

      {/* Review Panel */}
      <ReviewPanel
        report={reviewTarget}
        open={reviewOpen}
        loading={reviewLoading}
        onClose={() => { setReviewOpen(false); setReviewTarget(null); }}
        onReview={handleReview}
      />
    </div>
  );
}
