import type {
  HintLevel,
  MasteryStatus,
  QuestionCategory,
  StoryCategory,
} from "./types";

export const QUESTION_CATEGORY_LABELS: Record<QuestionCategory, string> = {
  introduction: "自我介绍",
  motivation: "求职动机",
  strengths: "优势与不足",
  behavioral: "行为面试",
  product: "产品岗位",
  closing: "面试收尾",
  other: "其他",
};

export const STORY_CATEGORY_LABELS: Record<StoryCategory, string> = {
  project: "项目经历",
  problem_solving: "解决问题",
  teamwork: "团队协作",
  conflict: "冲突处理",
  leadership: "领导力",
  learning: "快速学习",
  failure: "失败经历",
  ai: "AI应用",
  user_research: "用户研究",
  growth: "个人成长",
  other: "其他",
};

export const MASTERY_LABELS: Record<MasteryStatus, string> = {
  not_started: "还没写",
  drafted: "已有初稿",
  practicing: "练习中",
  confident: "基本掌握",
  mastered: "已脱稿",
};

export const MASTERY_ORDER: MasteryStatus[] = [
  "not_started",
  "drafted",
  "practicing",
  "confident",
  "mastered",
];

export const HINT_LABELS: Record<HintLevel, string> = {
  1: "L1 · 完整英文回答",
  2: "L2 · 分段英文提纲",
  3: "L3 · 每段首句",
  4: "L4 · 英文关键词",
  5: "L5 · 中文结构",
  6: "L6 · 只展示问题",
};

export const SELF_ASSESSMENT_TAGS = [
  "不知道说什么",
  "知道内容但不会表达",
  "句子太长",
  "停顿太多",
  "忘记结构",
  "时间控制不好",
  "发音不自信",
  "紧张",
  "本次发挥良好",
];

export const TARGET_ROLE_OPTIONS = [
  "产品经理",
  "出海业务",
  "市场营销",
  "To B销售",
  "运营",
];

export const DEFAULT_STRUCTURE = ["观点", "背景", "行动", "结果", "反思"];
