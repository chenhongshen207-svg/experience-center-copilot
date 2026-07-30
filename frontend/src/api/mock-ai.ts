import type { ChatMessage, QuickPrompt } from "./ai";

export const MOCK_PROMPTS: QuickPrompt[] = [
  { id: "today", label: "今日数据概览", icon: "📊" },
  { id: "monthly", label: "本月累计统计", icon: "📈" },
  { id: "overdue", label: "逾期跟进提醒", icon: "⏰" },
  { id: "ranking", label: "团队业绩排名", icon: "🏆" },
  { id: "customers", label: "客户线索分析", icon: "👥" },
  { id: "advice", label: "运营优化建议", icon: "💡" },
];

const MOCK_REPLIES: Record<string, { reply: string; suggestions: string[] }> = {
  default: {
    reply: "你好！我是体验中心销售运营AI助手，可以帮你：\n• 查询今日/本月销售数据\n• 分析客户转化情况\n• 提醒逾期跟进\n• 查看团队排名\n• 提供运营建议\n\n请告诉我你想了解什么？",
    suggestions: ["今日数据概览", "本月累计统计", "逾期跟进提醒", "团队业绩排名"],
  },
  今日: {
    reply: "今日日报概览：\n• 进店 18 组\n• 试驾 10 组\n• 订单 3 单\n• 交付 2 辆\n• 试驾转化率 30.0%\n\n数据表现良好，建议关注未成交客户的后续跟进。",
    suggestions: ["本月累计数据怎么样？", "有哪些逾期需要跟进？", "团队排名如何？"],
  },
  本月: {
    reply: "本月累计数据（7月1日-29日）：\n• 进店 536 组\n• 试驾 406 组\n• 订单 167 单\n• 交付 92 辆\n• 试驾转化率 41.1%\n\n已完成本月93.5%时间，KPI目标：订单 150 单（已超额完成），交付 100 辆（进度 92%）。",
    suggestions: ["试驾转化率趋势怎样？", "哪个渠道客户最多？", "今日日报提交了吗？"],
  },
  逾期: {
    reply: "逾期跟进提醒：\n• 张伟（A级）：逾期 3 天，上次试驾后未跟进\n• 李娜（B级）：逾期 1 天，意向车型库存不足\n• 王强（C级）：逾期 2 天\n\n共 5 位客户需要立即跟进，建议优先联系 A/B 级客户。",
    suggestions: ["张伟的详细信息", "本月客户转化情况", "如何提升跟进效率？"],
  },
  排名: {
    reply: "本月销售排名（截至7月29日）：\n🥇 王销售：47 单\n🥈 赵销售：43 单\n🥉 孙销售：42 单\n4. 周销售：35 单\n\n你在团队中排名第1，继续保持！",
    suggestions: ["我和赵销售的详细对比", "试驾转化率排名", "上月同期排名如何？"],
  },
  客户: {
    reply: "你的客户线索概览：\n• 总客户数：128 位\n• A级客户：18 位（14%）\n• B级客户：35 位（27%）\n• C级客户：52 位（41%）\n• D级客户：23 位（18%）\n\nA/B级客户占比 41%，建议重点跟进A/B级潜在客户。",
    suggestions: ["A级客户有哪些？", "最近新增的客户", "本月新增客户来源"],
  },
  建议: {
    reply: "基于当前数据，有以下建议：\n1. 试驾转化率30.0%，高于团队均值27.1%，继续保持\n2. 进店到试驾转化率53.0%，有提升空间，建议优化接待话术\n3. 逾期跟进5位客户需优先处理\n4. 线上线索渠道客户占比27%，可加强线上获客",
    suggestions: ["详细转化漏斗数据", "渠道来源分析", "本周趋势如何？"],
  },
};

export function getMockReply(message: string): { reply: string; suggestions: string[] } {
  for (const [key, value] of Object.entries(MOCK_REPLIES)) {
    if (key === "default") continue;
    if (message.includes(key)) return value;
  }
  return MOCK_REPLIES.default;
}
