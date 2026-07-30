"use client";

import Dexie, { type EntityTable } from "dexie";
import {
  createDefaultSettings,
  createSeedAnswer,
  createSeedQuestions,
  createSeedRelation,
  createSeedStory,
} from "./seed";
import type {
  Answer,
  AnswerVersion,
  AppSettings,
  MockInterviewSession,
  PracticeSession,
  Question,
  QuestionStoryRelation,
  Story,
} from "./types";

export class SpeakBaseDB extends Dexie {
  questions!: EntityTable<Question, "id">;
  stories!: EntityTable<Story, "id">;
  questionStoryRelations!: EntityTable<QuestionStoryRelation, "id">;
  answers!: EntityTable<Answer, "id">;
  answerVersions!: EntityTable<AnswerVersion, "id">;
  practiceSessions!: EntityTable<PracticeSession, "id">;
  mockInterviewSessions!: EntityTable<MockInterviewSession, "id">;
  settings!: EntityTable<AppSettings, "id">;

  constructor() {
    super("SpeakBaseDB");
    this.version(1).stores({
      questions: "id, category, masteryStatus, isFavorite, lastPracticedAt, updatedAt",
      stories: "id, category, updatedAt, isExample",
      questionStoryRelations: "id, questionId, storyId, [questionId+storyId]",
      answers: "id, questionId, duration, &[questionId+duration], updatedAt",
      answerVersions: "id, answerId, createdAt",
      practiceSessions: "id, questionId, answerId, createdAt, isBestRecording",
      mockInterviewSessions: "id, startedAt, completedAt",
      settings: "id",
    });

    this.on("populate", async () => {
      await this.questions.bulkAdd(createSeedQuestions());
      await this.stories.add(createSeedStory());
      await this.answers.add(createSeedAnswer());
      await this.questionStoryRelations.add(createSeedRelation());
      await this.settings.add(createDefaultSettings());
    });
  }
}

export const db = new SpeakBaseDB();

export async function initializeDatabase() {
  try {
    await db.open();
    if ((await db.settings.count()) === 0) {
      await db.settings.add(createDefaultSettings());
    }
  } catch (error) {
    console.error("SpeakBase IndexedDB initialization failed", error);
    throw new Error("本地数据空间初始化失败。请确认浏览器没有禁用站点存储，然后重试。");
  }
}

export async function restoreExampleData() {
  const questions = createSeedQuestions();
  const sampleQuestion = questions.find((question) => question.id === "q-tell-me-about-yourself");
  await db.transaction(
    "rw",
    [db.questions, db.stories, db.answers, db.questionStoryRelations],
    async () => {
      if (sampleQuestion) await db.questions.put(sampleQuestion);
      await db.stories.put(createSeedStory());
      await db.answers.put(createSeedAnswer());
      await db.questionStoryRelations.put(createSeedRelation());
    },
  );
}

export async function removeExampleData() {
  await db.transaction(
    "rw",
    [db.questions, db.stories, db.answers, db.questionStoryRelations],
    async () => {
      await db.stories.filter((story) => Boolean(story.isExample)).delete();
      await db.answers.where("questionId").equals("q-tell-me-about-yourself").filter((answer) => Boolean(answer.isExample)).delete();
      await db.questionStoryRelations.where("id").startsWith("relation-example").delete();
      const question = await db.questions.get("q-tell-me-about-yourself");
      if (question?.isExample) {
        await db.questions.update(question.id, { isExample: false, masteryStatus: "not_started" });
      }
    },
  );
}

export async function clearAllData() {
  await db.transaction("rw", db.tables, async () => {
    await Promise.all(db.tables.map((table) => table.clear()));
  });
  await db.settings.add(createDefaultSettings());
}
