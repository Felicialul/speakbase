"use client";

import JSZip from "jszip";
import { db } from "./db";
import { APP_CONFIG, BACKUP_FILE_PREFIX, LEGACY_APP_NAME } from "./app-config";
import { createId, downloadBlob } from "./utils";
import type {
  Answer,
  AnswerDraft,
  AnswerVersion,
  AppSettings,
  MockInterviewSession,
  PracticeSession,
  Question,
  QuestionStoryRelation,
  RecordingComparisonReview,
  Story,
} from "./types";

interface SerializedPractice extends Omit<PracticeSession, "audioBlob"> {
  audioFile: string;
}

interface BackupData {
  app: "SpeakBase" | "有话可说";
  schemaVersion: 1 | 2;
  exportedAt: string;
  questions: Question[];
  stories: Story[];
  questionStoryRelations: QuestionStoryRelation[];
  answers: Answer[];
  answerDrafts?: AnswerDraft[];
  answerVersions: AnswerVersion[];
  practiceSessions: SerializedPractice[];
  mockInterviewSessions: MockInterviewSession[];
  recordingComparisonReviews?: RecordingComparisonReview[];
  settings: AppSettings[];
}

export interface ImportBundle {
  data: BackupData;
  audioBlobs: Map<string, Blob>;
  summary: {
    questions: number;
    stories: number;
    answers: number;
    recordings: number;
    exportedAt: string;
  };
}

function extensionForMime(type: string) {
  if (type.includes("mp4") || type.includes("m4a")) return "m4a";
  if (type.includes("ogg")) return "ogg";
  if (type.includes("wav")) return "wav";
  return "webm";
}

export async function exportAllData() {
  const [questions, stories, relations, answers, drafts, versions, practices, mocks, reviews, settings] = await Promise.all([
    db.questions.toArray(),
    db.stories.toArray(),
    db.questionStoryRelations.toArray(),
    db.answers.toArray(),
    db.answerDrafts.toArray(),
    db.answerVersions.toArray(),
    db.practiceSessions.toArray(),
    db.mockInterviewSessions.toArray(),
    db.recordingComparisonReviews.toArray(),
    db.settings.toArray(),
  ]);
  const zip = new JSZip();
  const audioFolder = zip.folder("audio");
  const serializedPractices: SerializedPractice[] = [];
  for (const practice of practices) {
    const audioFile = `audio/${practice.id}.${extensionForMime(practice.audioMimeType || practice.audioBlob.type)}`;
    if (practice.audioBlob.size > 0) audioFolder?.file(audioFile.replace("audio/", ""), practice.audioBlob);
    const { audioBlob: _audioBlob, ...practiceData } = practice;
    void _audioBlob;
    serializedPractices.push({ ...practiceData, audioFile });
  }
  const data: BackupData = {
    app: APP_CONFIG.name,
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    questions,
    stories,
    questionStoryRelations: relations,
    answers,
    answerDrafts: drafts,
    answerVersions: versions,
    practiceSessions: serializedPractices,
    mockInterviewSessions: mocks,
    recordingComparisonReviews: reviews,
    settings,
  };
  zip.file("data.json", JSON.stringify(data, null, 2));
  const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
  const date = new Date().toISOString().slice(0, 10);
  downloadBlob(blob, `${BACKUP_FILE_PREFIX}-${date}.zip`);
}

function isBackupData(value: unknown): value is BackupData {
  if (!value || typeof value !== "object") return false;
  const data = value as Partial<BackupData>;
  return (data.app === LEGACY_APP_NAME || data.app === APP_CONFIG.name)
    && (data.schemaVersion === 1 || data.schemaVersion === 2)
    && Array.isArray(data.questions)
    && Array.isArray(data.stories)
    && Array.isArray(data.answers)
    && Array.isArray(data.practiceSessions);
}

export async function inspectBackup(file: File): Promise<ImportBundle> {
  if (!file.name.toLowerCase().endsWith(".zip")) throw new Error(`请选择由${APP_CONFIG.name}导出的 ZIP 备份文件。`);
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(file);
  } catch {
    throw new Error("无法解压这个文件。它可能不是有效的 ZIP，或文件已经损坏。");
  }
  const dataEntry = zip.file("data.json");
  if (!dataEntry) throw new Error(`备份中缺少 data.json，无法识别为${APP_CONFIG.name}备份。`);
  let parsed: unknown;
  try {
    parsed = JSON.parse(await dataEntry.async("text"));
  } catch {
    throw new Error("data.json 内容损坏，无法读取。");
  }
  if (!isBackupData(parsed)) throw new Error(`备份格式或版本不受支持。请使用${APP_CONFIG.name}或旧版 ${LEGACY_APP_NAME} 导出的文件。`);
  const audioBlobs = new Map<string, Blob>();
  for (const practice of parsed.practiceSessions) {
    const entry = zip.file(practice.audioFile);
    if (!entry) {
      if (practice.actualDurationSeconds > 0) throw new Error(`备份缺少录音文件：${practice.audioFile}`);
      continue;
    }
    const bytes = await entry.async("uint8array");
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    audioBlobs.set(practice.id, new Blob([buffer], { type: practice.audioMimeType || "audio/webm" }));
  }
  return {
    data: parsed,
    audioBlobs,
    summary: {
      questions: parsed.questions.length,
      stories: parsed.stories.length,
      answers: parsed.answers.length,
      recordings: parsed.practiceSessions.length,
      exportedAt: parsed.exportedAt,
    },
  };
}

export async function importBackup(bundle: ImportBundle, mode: "merge" | "replace") {
  const { data, audioBlobs } = bundle;
  const allTables = [db.questions, db.stories, db.questionStoryRelations, db.answers, db.answerDrafts, db.answerVersions, db.practiceSessions, db.mockInterviewSessions, db.recordingComparisonReviews, db.settings];
  await db.transaction("rw", allTables, async () => {
    if (mode === "replace") await Promise.all(allTables.map((table) => table.clear()));

    const existing = mode === "merge" ? {
      questions: new Set(await db.questions.toCollection().primaryKeys() as string[]),
      stories: new Set(await db.stories.toCollection().primaryKeys() as string[]),
      answers: new Set(await db.answers.toCollection().primaryKeys() as string[]),
      drafts: new Set(await db.answerDrafts.toCollection().primaryKeys() as string[]),
      versions: new Set(await db.answerVersions.toCollection().primaryKeys() as string[]),
      practices: new Set(await db.practiceSessions.toCollection().primaryKeys() as string[]),
      mocks: new Set(await db.mockInterviewSessions.toCollection().primaryKeys() as string[]),
      relations: new Set(await db.questionStoryRelations.toCollection().primaryKeys() as string[]),
      reviews: new Set(await db.recordingComparisonReviews.toCollection().primaryKeys() as string[]),
    } : { questions: new Set<string>(), stories: new Set<string>(), answers: new Set<string>(), drafts: new Set<string>(), versions: new Set<string>(), practices: new Set<string>(), mocks: new Set<string>(), relations: new Set<string>(), reviews: new Set<string>() };

    const mapIds = (ids: string[], set: Set<string>, prefix: string) => new Map(ids.map((id) => [id, set.has(id) ? createId(prefix) : id]));
    const questionMap = mapIds(data.questions.map((item) => item.id), existing.questions, "question");
    const storyMap = mapIds(data.stories.map((item) => item.id), existing.stories, "story");
    const answerMap = mapIds(data.answers.map((item) => item.id), existing.answers, "answer");
    const draftMap = mapIds((data.answerDrafts ?? []).map((item) => item.id), existing.drafts, "draft");
    const versionMap = mapIds(data.answerVersions.map((item) => item.id), existing.versions, "version");
    const practiceMap = mapIds(data.practiceSessions.map((item) => item.id), existing.practices, "practice");
    const mockMap = mapIds(data.mockInterviewSessions.map((item) => item.id), existing.mocks, "mock");
    const relationMap = mapIds(data.questionStoryRelations.map((item) => item.id), existing.relations, "relation");
    const reviewMap = mapIds((data.recordingComparisonReviews ?? []).map((item) => item.id), existing.reviews, "review");

    await db.questions.bulkPut(data.questions.map((item) => ({ ...item, id: questionMap.get(item.id)! })));
    await db.stories.bulkPut(data.stories.map((item) => ({ ...item, id: storyMap.get(item.id)! })));
    await db.answers.bulkPut(data.answers.map((item) => ({ ...item, id: answerMap.get(item.id)!, questionId: questionMap.get(item.questionId) ?? item.questionId, currentVersionId: item.currentVersionId ? versionMap.get(item.currentVersionId) ?? item.currentVersionId : undefined })));
    await db.answerDrafts.bulkPut((data.answerDrafts ?? []).map((item) => ({ ...item, id: draftMap.get(item.id)!, questionId: questionMap.get(item.questionId) ?? item.questionId })));
    await db.answerVersions.bulkPut(data.answerVersions.map((item) => ({ ...item, id: versionMap.get(item.id)!, answerId: answerMap.get(item.answerId) ?? item.answerId })));
    await db.questionStoryRelations.bulkPut(data.questionStoryRelations.map((item) => ({ ...item, id: relationMap.get(item.id)!, questionId: questionMap.get(item.questionId) ?? item.questionId, storyId: storyMap.get(item.storyId) ?? item.storyId })));
    await db.practiceSessions.bulkPut(data.practiceSessions.map((item) => {
      const { audioFile: _audioFile, ...rest } = item;
      void _audioFile;
      return { ...rest, id: practiceMap.get(item.id)!, questionId: questionMap.get(item.questionId) ?? item.questionId, answerId: item.answerId ? answerMap.get(item.answerId) ?? item.answerId : undefined, audioBlob: audioBlobs.get(item.id) ?? new Blob([], { type: item.audioMimeType }) };
    }));
    await db.mockInterviewSessions.bulkPut(data.mockInterviewSessions.map((item) => ({ ...item, id: mockMap.get(item.id)!, questionIds: item.questionIds.map((id) => questionMap.get(id) ?? id), practiceSessionIds: item.practiceSessionIds.map((id) => practiceMap.get(id) ?? id) })));
    await db.recordingComparisonReviews.bulkPut((data.recordingComparisonReviews ?? []).map((item) => ({ ...item, id: reviewMap.get(item.id)!, questionId: questionMap.get(item.questionId) ?? item.questionId, firstPracticeId: practiceMap.get(item.firstPracticeId) ?? item.firstPracticeId, secondPracticeId: practiceMap.get(item.secondPracticeId) ?? item.secondPracticeId })));
    if (data.settings[0]) await db.settings.put({ ...data.settings[0], id: "default", updatedAt: new Date().toISOString() });
  });
}
