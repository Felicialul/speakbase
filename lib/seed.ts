import type { Answer, AppSettings, Question, QuestionStoryRelation, Story } from "./types";

const now = () => new Date().toISOString();

const questionSeed = (
  id: string,
  questionEn: string,
  questionZh: string,
  category: Question["category"],
  interviewerIntent: string,
  targetDuration: Question["targetDuration"] = 60,
): Question => ({
  id,
  questionEn,
  questionZh,
  category,
  interviewerIntent,
  recommendedStructure:
    category === "behavioral" || category === "product"
      ? ["先给结论", "交代背景和职责", "说明关键行动", "量化结果", "补充反思"]
      : ["直接回应问题", "给出两到三个要点", "用事实或例子支持", "落回岗位匹配"],
  targetDuration,
  masteryStatus: id === "q-tell-me-about-yourself" ? "drafted" : "not_started",
  isFavorite: id === "q-challenge-overcame" || id === "q-product-worked-on",
  practiceCount: 0,
  isExample: id === "q-tell-me-about-yourself",
  createdAt: now(),
  updatedAt: now(),
});

export function createSeedQuestions(): Question[] {
  return [
    questionSeed("q-tell-me-about-yourself", "Tell me about yourself.", "请做一下自我介绍。", "introduction", "能否用清晰主线概括背景、能力与求职方向。", 60),
    questionSeed("q-resume", "Walk me through your resume.", "请介绍一下你的简历。", "introduction", "经历之间是否有逻辑，关键选择是否说得通。", 90),
    questionSeed("q-not-on-resume", "Tell me something that is not on your resume.", "说一件简历上没有写的事。", "introduction", "了解简历之外的个性、动力与潜力。", 60),
    questionSeed("q-role-interest", "Why are you interested in this role?", "为什么对这个岗位感兴趣？", "motivation", "动机是否具体，是否理解岗位。", 60),
    questionSeed("q-company", "Why do you want to join our company?", "为什么想加入我们公司？", "motivation", "是否做过调研，以及公司与个人目标是否匹配。", 60),
    questionSeed("q-hire-you", "Why should we hire you?", "为什么我们应该录用你？", "motivation", "能否把优势转化为岗位价值。", 60),
    questionSeed("q-five-years", "Where do you see yourself in five years?", "你如何规划未来五年？", "motivation", "职业目标是否现实且与岗位路径相关。", 60),
    questionSeed("q-new-opportunity", "Why are you looking for a new opportunity?", "为什么在寻找新的机会？", "motivation", "离职动机是否积极、理性。", 60),
    questionSeed("q-strength", "What is your biggest strength?", "你最大的优势是什么？", "strengths", "优势是否真实、相关且有证据。", 60),
    questionSeed("q-weakness", "What is your biggest weakness?", "你最大的不足是什么？", "strengths", "自我认知和改进能力。", 60),
    questionSeed("q-challenge-overcame", "Tell me about a challenge you overcame.", "讲一个你克服挑战的例子。", "behavioral", "面对阻力时的判断、行动与韧性。", 90),
    questionSeed("q-failed", "Tell me about a time you failed.", "讲一次失败的经历。", "behavioral", "是否能承担责任、复盘并改变。", 90),
    questionSeed("q-difficult-problem", "Tell me about a time you solved a difficult problem.", "讲一次你解决难题的经历。", "behavioral", "问题拆解、分析与执行能力。", 90),
    questionSeed("q-team", "Tell me about a time you worked with a team.", "讲一次团队协作经历。", "behavioral", "协作方式、角色意识与共同结果。", 90),
    questionSeed("q-conflict", "Tell me about a conflict you handled.", "讲一次你处理冲突的经历。", "behavioral", "能否理解分歧并推动建设性解决。", 90),
    questionSeed("q-leadership", "Tell me about a time you showed leadership.", "讲一次你展现领导力的经历。", "behavioral", "在没有正式权力时能否影响他人。", 90),
    questionSeed("q-stress", "How do you handle stress?", "你如何应对压力？", "behavioral", "压力下的自我管理和优先级判断。", 60),
    questionSeed("q-manager", "Describe your ideal manager.", "描述一下你理想的管理者。", "behavioral", "工作偏好、成熟度与团队适配。", 60),
    questionSeed("q-product-worked-on", "Tell me about a product you worked on.", "介绍一个你参与过的产品。", "product", "产品判断、角色贡献与结果意识。", 90),
    questionSeed("q-prioritize", "How do you prioritize product features?", "你如何确定产品功能优先级？", "product", "是否有结构化、兼顾用户与业务的决策方法。", 60),
    questionSeed("q-engineers-designers", "How do you work with engineers and designers?", "你如何与工程师和设计师协作？", "product", "跨职能协作、沟通与取舍能力。", 60),
    questionSeed("q-measure-success", "How do you measure product success?", "你如何衡量产品成功？", "product", "能否从目标出发定义指标并持续验证。", 60),
    questionSeed("q-questions-for-me", "Do you have any questions for me?", "你有什么问题想问我吗？", "closing", "求职诚意、思考深度和双向选择意识。", 30),
  ];
}

export function createSeedStory(): Story {
  return {
    id: "story-example-ai-research",
    title: "示例｜AI产品项目：优化用户需求整理流程",
    category: "ai",
    summary: "用一个小型AI工作流减少访谈纪要整理时间，并保留人工复核。",
    situation: "示例背景：产品团队每周需要整理多份用户访谈，信息分散且重复劳动较多。",
    task: "示例任务：验证能否在不牺牲准确性的前提下缩短需求归纳时间。",
    action: "示例行动：先定义分类标准，再搭建小规模原型；选取历史访谈做盲测，并让产品经理逐条复核高风险结论。",
    result: "示例结果：在试验样本中，初步整理用时下降；具体比例需替换为你自己的真实数据。",
    reflection: "示例反思：AI适合处理重复整理，但关键判断仍需要明确标准和人工确认。",
    keywordsZh: ["用户访谈", "流程优化", "人工复核"],
    keywordsEn: ["user interviews", "workflow", "human review"],
    isSensitive: false,
    isExample: true,
    createdAt: now(),
    updatedAt: now(),
  };
}

export function createSeedAnswer(): Answer {
  return {
    id: "answer-example-intro-60",
    questionId: "q-tell-me-about-yourself",
    duration: 60,
    contentEn:
      "This is an example template, not your personal experience. I am a product-focused candidate with experience turning ambiguous user needs into clear priorities. In a recent project, I worked with cross-functional partners to improve how research insights were organized and reviewed. What I enjoyed most was connecting user evidence with practical delivery decisions. I am now looking for a role where I can keep building products for international users, contribute structured problem solving, and grow through close collaboration with a strong team.",
    outlineZh: ["一句话定位", "相关项目证据", "擅长的工作方式", "求职方向"],
    sectionPrompts: ["Product-focused background", "Research workflow example", "User evidence to decisions", "Why this role"],
    openingPrompts: ["This is an example template...", "In a recent project...", "What I enjoyed most...", "I am now looking for..."],
    keywords: ["product-focused", "user needs", "cross-functional", "international users"],
    isExample: true,
    createdAt: now(),
    updatedAt: now(),
  };
}

export function createSeedRelation(): QuestionStoryRelation {
  return {
    id: "relation-example-intro-ai",
    questionId: "q-tell-me-about-yourself",
    storyId: "story-example-ai-research",
    isPrimary: true,
    createdAt: now(),
  };
}

export function createDefaultSettings(): AppSettings {
  return {
    id: "default",
    targetRoles: [],
    dailyPracticeGoal: 1,
    questionViewMode: "list",
    hasCompletedOnboarding: false,
    createdAt: now(),
    updatedAt: now(),
  };
}
