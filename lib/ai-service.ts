import type {
  AIService,
  DurationInput,
  FollowUpInput,
  RewriteInput,
  RewriteResult,
  StructuredStoryResult,
} from "./types";

/**
 * 离线模板实现。它不会杜撰经历，也不会发起网络请求。
 * 后续接入真实模型时只需替换服务端实现，编辑器仍要求用户确认后保存。
 */
export class TemplateAIService implements AIService {
  async structureStory(input: string): Promise<StructuredStoryResult> {
    return {
      situation: input,
      task: "",
      action: "",
      result: "",
      reflection: "",
      warnings: ["这是离线整理模板，请补充真实任务、行动和结果。"],
    };
  }

  async rewriteSpokenEnglish(input: RewriteInput): Promise<RewriteResult> {
    return {
      content: input.content,
      warnings: [
        `当前未连接 AI 服务，已保留原文。请手动确认其是否适合 ${input.targetDuration} 秒口语表达。`,
      ],
    };
  }

  async generateDurationVersion(input: DurationInput): Promise<string> {
    return input.content;
  }

  async generateFollowUpQuestion(input: FollowUpInput): Promise<string> {
    return input.answer.trim()
      ? `Could you tell me more about the result of your answer to “${input.question}”?`
      : "Could you give me a specific example?";
  }
}

export const aiService: AIService = new TemplateAIService();
