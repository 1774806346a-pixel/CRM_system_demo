const displayTextMap: Record<string, string> = {
  "Acme Consulting": "艾科咨询",
  "Beta Data Systems": "贝塔数据系统",
  "Gamma Cloud": "伽马云",
  "New Revenue Prospect": "新收入机会",
  "Zeta Systems": "泽塔系统",
  "Delta Manufacturing": "德尔塔制造",
  "Beta FinOps": "贝塔财务运营",
  "Li Wei": "李伟",
  "Chen Yu": "陈宇",
  "Wang Hao": "王浩",
  "Demo Contact": "演示联系人",
  "Qin Yue": "秦月",
  "IT Services": "信息技术服务",
  "CN-East": "华东",
  SaaS: "软件服务",
  Fintech: "金融科技",
  Manufacturing: "制造业",
  "IT Director": "信息技术负责人",
  "Procurement Manager": "采购负责人",
  "Business Sponsor": "业务发起人",
  "IT Director, Procurement Manager": "信息技术负责人、采购负责人",
  content: "内容获客",
  event: "活动获客",
  manual: "人工录入",
  paid_search: "付费搜索",
  partner: "伙伴共销",
  "industry-fit": "行业匹配",
  "enterprise-size": "企业规模匹配",
  "tech-signal-present": "存在技术采购信号",
  "low-confidence": "置信度偏低",
  "new-intake": "新进线索",
  "manual-rerun": "人工重跑",
  LeadCaptured: "线索已捕获",
  SqlApproved: "销售合格线索已通过",
  OpportunityCreated: "商机已创建",
  QUALIFIED: "已确认",
  DISCOVERY: "需求确认",
  PROPOSAL: "方案阶段",
  NEGOTIATION: "谈判阶段",
  WON: "赢单",
  LOST: "输单",
  APPROVED: "已通过",
  PENDING_REVIEW: "待审核",
  REJECTED: "已退回"
};

export function toChineseText(value: string | undefined | null) {
  if (!value) {
    return value ?? "";
  }

  return displayTextMap[value] ?? value;
}
