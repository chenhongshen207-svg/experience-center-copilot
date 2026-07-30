"use client";

import { useState } from "react";
import { useCustomerStore, type CustomerDetail } from "@/stores/customer-store";
import { addFollowup } from "@/api/customers";
import { cn } from "@/lib/utils";
import {
  X,
  Phone,
  MapPin,
  Calendar,
  User,
  Car,
  Tag,
  FileText,
  Send,
  MessageSquare,
  PhoneCall,
  UserCheck,
  Loader2,
} from "lucide-react";

const STATUS_MAP: Record<string, { label: string; className: string }> = {
  new_lead: { label: "新线索", className: "bg-gray-100 text-gray-600" },
  contacted: { label: "已联系", className: "bg-orange-50 text-orange-600" },
  interested: { label: "有需求", className: "bg-amber-50 text-amber-600" },
  test_drive_booked: { label: "已约试驾", className: "bg-blue-50 text-blue-600" },
  test_driven: { label: "已试驾", className: "bg-indigo-50 text-indigo-600" },
  ordered: { label: "已下订", className: "bg-purple-50 text-purple-600" },
  delivered: { label: "已交付", className: "bg-emerald-50 text-emerald-600" },
  lost: { label: "已战败", className: "bg-red-50 text-red-400" },
};

const CONTACT_ICONS: Record<string, typeof Phone> = {
  phone: PhoneCall,
  wechat: MessageSquare,
  in_store: UserCheck,
};

export default function CustomerDetailPanel() {
  const { detail, detailOpen, setDetailOpen, setDetail } = useCustomerStore();

  const [followupForm, setFollowupForm] = useState(false);
  const [followupContent, setFollowupContent] = useState("");
  const [followupType, setFollowupType] = useState("phone");
  const [sending, setSending] = useState(false);

  if (!detailOpen || !detail) return null;

  const st = STATUS_MAP[detail.status] || STATUS_MAP.new_lead;

  const handleAddFollowup = async () => {
    if (!followupContent.trim()) return;
    setSending(true);
    try {
      await addFollowup(detail.id, {
        contact_type: followupType,
        direction: "outbound",
        content: followupContent,
      });
      setFollowupContent("");
      setFollowupForm(false);
    } catch (e) {
      console.warn("添加跟进失败:", e);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/20 z-40 transition-opacity"
        onClick={() => setDetailOpen(false)}
      />

      {/* Slide-over Panel */}
      <div className="fixed right-0 top-0 h-screen w-[480px] bg-white shadow-2xl z-50 flex flex-col animate-[slideIn_0.2s_ease-out]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <div>
            <h2 className="text-base font-semibold text-gray-900">{detail.name}</h2>
            <p className="text-xs text-gray-400 mt-0.5">客户详情</p>
          </div>
          <button
            onClick={() => setDetailOpen(false)}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body - scrollable */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Status badge + actions */}
          <div className="flex items-center gap-3">
            <span className={cn("text-xs px-2.5 py-1 rounded-full font-medium", st.className)}>
              {st.label}
            </span>
            {detail.is_overdue && (
              <span className="text-xs text-red-500 font-medium">
                逾期 {detail.overdue_days} 天未跟进
              </span>
            )}
          </div>

          {/* Info cards */}
          <div className="grid grid-cols-2 gap-3">
            <InfoRow icon={Phone} label="手机号" value={detail.phone} />
            <InfoRow icon={User} label="性别" value={detail.gender === "male" ? "男" : detail.gender === "female" ? "女" : "-"} />
            <InfoRow icon={Car} label="意向车型" value={detail.vehicle_name || "未指定"} />
            <InfoRow icon={Tag} label="客户等级" value={`${detail.level} 级`} />
            <InfoRow icon={MapPin} label="来源渠道" value={detail.source === "walk_in" ? "自然到店" : detail.source === "online_leads" ? "线上线索" : detail.source === "referral" ? "转介绍" : detail.source === "event" ? "市场活动" : detail.source} />
            <InfoRow icon={Calendar} label="创建时间" value={detail.created_at || "-"} />
          </div>

          {/* Budget */}
          {(detail.budget_min || detail.budget_max) && (
            <InfoCard label="预算范围">
              <span className="text-sm font-medium text-gray-900">
                {detail.budget_min} - {detail.budget_max} 万
              </span>
            </InfoCard>
          )}

          {/* Tags */}
          {detail.tags && (
            <InfoCard label="客户标签">
              <div className="flex gap-1.5 flex-wrap">
                {detail.tags.split(",").map((t) => (
                  <span key={t} className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600">
                    {t.trim()}
                  </span>
                ))}
              </div>
            </InfoCard>
          )}

          {/* Notes */}
          {detail.notes && (
            <InfoCard label="备注">
              <p className="text-sm text-gray-600">{detail.notes}</p>
            </InfoCard>
          )}

          {/* Stats */}
          <div className="flex gap-4 p-4 bg-gray-50 rounded-xl">
            <StatItem value={detail.test_drive_count} label="试驾次数" />
            <div className="w-px bg-gray-200" />
            <StatItem value={detail.order_count} label="订单数量" />
          </div>

          {/* Followup Timeline */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-900">跟进记录</h3>
              <button
                onClick={() => setFollowupForm(!followupForm)}
                className="text-xs text-blue-500 font-medium hover:text-blue-600"
              >
                + 添加跟进
              </button>
            </div>

            {/* Add followup form */}
            {followupForm && (
              <div className="mb-4 p-4 bg-blue-50/50 rounded-xl border border-blue-100">
                <div className="flex items-center gap-2 mb-3">
                  <select
                    value={followupType}
                    onChange={(e) => setFollowupType(e.target.value)}
                    className="h-8 px-2 rounded-lg border border-gray-200 bg-white text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value="phone">电话</option>
                    <option value="wechat">微信</option>
                    <option value="in_store">到店</option>
                  </select>
                </div>
                <textarea
                  value={followupContent}
                  onChange={(e) => setFollowupContent(e.target.value)}
                  placeholder="记录跟进内容…"
                  rows={3}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 resize-none"
                />
                <div className="flex items-center gap-2 mt-3 justify-end">
                  <button
                    onClick={() => setFollowupForm(false)}
                    className="h-8 px-3 rounded-lg text-xs text-gray-500 hover:bg-gray-100"
                  >
                    取消
                  </button>
                  <button
                    onClick={handleAddFollowup}
                    disabled={!followupContent.trim() || sending}
                    className="h-8 px-4 rounded-lg bg-blue-500 text-white text-xs font-medium hover:bg-blue-600 disabled:opacity-50 transition-colors flex items-center gap-1.5"
                  >
                    {sending && <Loader2 size={12} className="animate-spin" />}
                    保存
                  </button>
                </div>
              </div>
            )}

            {/* Followup list */}
            {detail.followups.length === 0 ? (
              <p className="text-sm text-gray-400 py-4 text-center">暂无跟进记录</p>
            ) : (
              <div className="space-y-3">
                {detail.followups.map((f, i) => {
                  const Icon = CONTACT_ICONS[f.contact_type] || PhoneCall;
                  return (
                    <div key={f.id} className="relative pl-6">
                      {/* timeline line */}
                      {i < detail.followups.length - 1 && (
                        <div className="absolute left-[7px] top-8 bottom-0 w-px bg-gray-200" />
                      )}
                      {/* dot */}
                      <div className="absolute left-0 top-1 w-[15px] h-[15px] rounded-full border-2 border-blue-500 bg-white" />

                      <div className="flex items-center gap-2 mb-1">
                        <Icon size={13} className="text-gray-400" />
                        <span className="text-xs font-medium text-gray-700">
                          {f.contact_type === "phone" ? "电话" : f.contact_type === "wechat" ? "微信" : "到店"}
                          {" · "}
                          {f.direction === "outbound" ? "主动联系" : "客户来访"}
                        </span>
                        <span className="text-[11px] text-gray-400">{f.created_at}</span>
                      </div>
                      <p className="text-sm text-gray-600 leading-relaxed">{f.content}</p>
                      {f.customer_response && (
                        <span className="inline-block mt-1.5 text-[11px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-500">
                          {f.customer_response === "positive" ? "意向积极" : f.customer_response === "neutral" ? "态度中性" : f.customer_response === "negative" ? "意向消极" : f.customer_response}
                        </span>
                      )}
                      {f.next_followup_at && (
                        <p className="text-[11px] text-gray-400 mt-1">
                          下次跟进：{f.next_followup_at}
                          {f.next_followup_note && ` · ${f.next_followup_note}`}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 border-t border-gray-100 shrink-0 flex gap-2">
          <button className="flex-1 h-9 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 transition-colors">
            编辑客户
          </button>
          <button
            onClick={() => setFollowupForm(true)}
            className="flex-1 h-9 rounded-lg bg-blue-500 text-white text-sm font-medium hover:bg-blue-600 transition-colors flex items-center justify-center gap-1.5"
          >
            <Send size={14} />
            添加跟进
          </button>
        </div>
      </div>

      <style jsx>{`
        @keyframes slideIn {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
      `}</style>
    </>
  );
}

function InfoRow({ icon: Icon, label, value }: { icon: React.ComponentType<{ size?: number; className?: string }>; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <Icon size={14} className="text-gray-400 shrink-0" />
      <span className="text-gray-400 shrink-0">{label}:</span>
      <span className="text-gray-700 truncate">{value}</span>
    </div>
  );
}

function InfoCard({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-gray-400 mb-1.5">{label}</p>
      {children}
    </div>
  );
}

function StatItem({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex-1 text-center">
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-xs text-gray-400 mt-0.5">{label}</p>
    </div>
  );
}
