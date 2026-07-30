export type QuestionCategory =
  | "introduction"
  | "motivation"
  | "strengths"
  | "behavioral"
  | "product"
  | "closing"
  | "other";

export type StoryCategory =
  | "project"
  | "problem_solving"
  | "teamwork"
  | "conflict"
  | "leadership"
  | "learning"
  | "failure"
  | "ai"
  | "user_research"
  | "growth"
  | "other";

export type MasteryStatus =
  | "not_started"
  | "drafted"
  | "practicing"
  | "confident"
  | "mastered";

export type DurationType = 30 | 60 | 90;
export type HintLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface Question {
  id: string;
  questionEn: string;
  questionZh: string;
  category: QuestionCategory;
  interviewerIntent: string;
  recommendedStructure: string[];
  targetDuration: DurationType;
  masteryStatus: MasteryStatus;
  isFavorite: boolean;
  practiceCount: number;
  lastPracticedAt?: string;
  isExample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Story {
  id: string;
  title: string;
  category: StoryCategory;
  summary: string;
  situation: string;
  task: string;
  action: string;
  result: string;
  reflection: string;
  keywordsZh: string[];
  keywordsEn: string[];
  isSensitive: boolean;
  isExample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface QuestionStoryRelation {
  id: string;
  questionId: string;
  storyId: string;
  isPrimary: boolean;
  createdAt: string;
}

export interface Answer {
  id: string;
  questionId: string;
  duration: DurationType;
  contentEn: string;
  outlineZh: string[];
  sectionPrompts: string[];
  openingPrompts: string[];
  keywords: string[];
  currentVersionId?: string;
  isExample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AnswerVersion {
  id: string;
  answerId: string;
  contentEn: string;
  outlineZh: string[];
  sectionPrompts: string[];
  openingPrompts: string[];
  keywords: string[];
  note?: string;
  createdAt: string;
}

export interface AnswerDraft {
  id: string;
  questionId: string;
  duration: DurationType;
  contentEn: string;
  outlineZh: string[];
  sectionPrompts: string[];
  openingPrompts: string[];
  keywords: string[];
  note?: string;
  updatedAt: string;
}

export interface PracticeSession {
  id: string;
  questionId: string;
  answerId?: string;
  durationType: DurationType;
  hintLevel: HintLevel;
  preparationSeconds: number;
  actualDurationSeconds: number;
  audioBlob: Blob;
  audioMimeType: string;
  selfAssessmentTags: string[];
  isBestRecording: boolean;
  isFreePractice?: boolean;
  createdAt: string;
}

export interface RecordingComparisonReview {
  id: string;
  questionId: string;
  firstPracticeId: string;
  secondPracticeId: string;
  improvementTags: string[];
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MockInterviewSession {
  id: string;
  questionIds: string[];
  practiceSessionIds: string[];
  preparationSeconds: number;
  answerLimitSeconds: DurationType;
  startedAt: string;
  completedAt?: string;
}

export interface AppSettings {
  id: "default";
  displayName?: string;
  targetRoles: string[];
  dailyPracticeGoal: number;
  weeklyPracticeGoal?: number;
  questionViewMode?: "list" | "card";
  hasCompletedOnboarding: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AnswerDisplayMode =
  | "full"
  | "outline"
  | "openings"
  | "keywords"
  | "chinese"
  | "hidden";

export interface StructuredStoryResult {
  situation: string;
  task: string;
  action: string;
  result: string;
  reflection: string;
  warnings: string[];
}

export interface RewriteInput {
  content: string;
  targetDuration: DurationType;
}

export interface RewriteResult {
  content: string;
  warnings: string[];
}

export interface DurationInput {
  content: string;
  targetDuration: DurationType;
}

export interface FollowUpInput {
  question: string;
  answer: string;
}

export interface AIService {
  structureStory(input: string): Promise<StructuredStoryResult>;
  rewriteSpokenEnglish(input: RewriteInput): Promise<RewriteResult>;
  generateDurationVersion(input: DurationInput): Promise<string>;
  generateFollowUpQuestion(input: FollowUpInput): Promise<string>;
}
