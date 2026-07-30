"use client";

import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Crown, GitCompareArrows, Save, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { HINT_LABELS } from "@/lib/constants";
import type { PracticeSession, RecordingComparisonReview } from "@/lib/types";
import { formatDate, formatDuration } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Select, Textarea } from "@/components/ui/form";
import { AudioPlayer } from "./audio-player";

const IMPROVEMENT_TAGS = ["更流畅", "停顿更少", "结构更清晰", "内容更具体", "时间控制更好", "表达更自然", "暂无明显进步"];

function ComparisonCard({ session, title }: { session: PracticeSession; title: string }) {
  return <article className="comparison-recording"><span className="comparison-label">{title}</span><strong>{formatDate(session.createdAt)}</strong><dl><div><dt>回答时长</dt><dd>{formatDuration(session.actualDurationSeconds)}</dd></div><div><dt>目标版本</dt><dd>{session.durationType} 秒</dd></div><div><dt>提示等级</dt><dd>{HINT_LABELS[session.hintLevel]}</dd></div></dl><AudioPlayer blob={session.audioBlob} mimeType={session.audioMimeType} label={`${title}：${formatDate(session.createdAt)}`} />{session.selfAssessmentTags.length > 0 && <div className="assessment-tags">{session.selfAssessmentTags.map((tag) => <span key={tag}>{tag}</span>)}</div>}</article>;
}

function ComparisonReviewEditor({ reviewId, questionId, first, second, savedReview }: { reviewId: string; questionId: string; first: PracticeSession; second: PracticeSession; savedReview: RecordingComparisonReview | null }) {
  const addToast = useAppStore((state) => state.addToast);
  const [tags, setTags] = useState<string[]>(savedReview?.improvementTags ?? []);
  const [note, setNote] = useState(savedReview?.note ?? "");
  const toggleTag = (tag: string) => setTags((current) => {
    if (current.includes(tag)) return current.filter((item) => item !== tag);
    if (tag === "暂无明显进步") return [tag];
    return [...current.filter((item) => item !== "暂无明显进步"), tag];
  });
  const saveReview = async () => {
    const now = new Date().toISOString();
    await db.recordingComparisonReviews.put({ id: reviewId, questionId, firstPracticeId: first.id, secondPracticeId: second.id, improvementTags: tags, note: note.trim() || undefined, createdAt: savedReview?.createdAt ?? now, updatedAt: now });
    addToast("录音对比复盘已保存");
  };
  return <div className="comparison-review"><h3>这次比上一次进步在哪里？</h3><div className="assessment-options">{IMPROVEMENT_TAGS.map((tag) => <button key={tag} className={tags.includes(tag) ? "selected" : ""} onClick={() => toggleTag(tag)}>{tag}</button>)}</div><Textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} placeholder="写一句最值得记住的变化，或下一次要继续改善的地方。" /><Button onClick={saveReview}><Save size={16} />保存复盘</Button></div>;
}

function RecordingComparison({ questionId, sessions }: { questionId: string; sessions: PracticeSession[] }) {
  const latest = sessions[0];
  const oldest = sessions[sessions.length - 1];
  const best = sessions.find((session) => session.isBestRecording && session.id !== latest.id);
  const [firstId, setFirstId] = useState((best ?? oldest).id);
  const [secondId, setSecondId] = useState(latest.id);
  const reviewId = `comparison-${questionId}-${firstId}-${secondId}`;
  const savedReview = useLiveQuery<RecordingComparisonReview | null>(async () => (await db.recordingComparisonReviews.get(reviewId)) ?? null, [reviewId]);
  const first = sessions.find((session) => session.id === firstId) ?? oldest;
  const second = sessions.find((session) => session.id === secondId) ?? latest;
  return <section className="recording-comparison"><div className="comparison-heading"><div><span><GitCompareArrows size={18} />对比录音</span><p>默认比较最有代表性的两次，也可以自由选择任意录音。</p></div><div className="comparison-selectors"><Select value={first.id} onChange={(event) => setFirstId(event.target.value)}>{sessions.map((session) => <option key={session.id} value={session.id}>{formatDate(session.createdAt)} · {formatDuration(session.actualDurationSeconds)}</option>)}</Select><span>VS</span><Select value={second.id} onChange={(event) => setSecondId(event.target.value)}>{sessions.map((session) => <option key={session.id} value={session.id}>{formatDate(session.createdAt)} · {formatDuration(session.actualDurationSeconds)}</option>)}</Select></div></div><div className="comparison-grid"><ComparisonCard session={first} title={first.isBestRecording ? "最佳录音" : first.id === oldest.id ? "第一次录音" : "较早录音"} /><ComparisonCard session={second} title={second.id === latest.id ? "最新录音" : "对比录音"} /></div>{savedReview === undefined ? <div className="content-loading compact-loading">正在读取复盘…</div> : <ComparisonReviewEditor key={`${reviewId}-${savedReview?.updatedAt ?? "new"}`} reviewId={reviewId} questionId={questionId} first={first} second={second} savedReview={savedReview} />}</section>;
}

export function PracticeHistory({ questionId }: { questionId: string }) {
  const addToast = useAppStore((state) => state.addToast);
  const sessions = useLiveQuery(() => db.practiceSessions.where("questionId").equals(questionId).reverse().sortBy("createdAt"), [questionId]);
  const [deleteTarget, setDeleteTarget] = useState<PracticeSession | null>(null);
  const orderedSessions = useMemo(() => sessions ?? [], [sessions]);

  const toggleBest = async (session: PracticeSession) => {
    await db.transaction("rw", db.practiceSessions, async () => {
      const siblings = await db.practiceSessions.where("questionId").equals(questionId).toArray();
      for (const item of siblings) await db.practiceSessions.update(item.id, { isBestRecording: item.id === session.id ? !session.isBestRecording : false });
    });
    addToast(session.isBestRecording ? "已取消最佳录音" : "已标记为当前最佳录音");
  };

  const remove = async () => {
    if (!deleteTarget) return;
    await db.transaction("rw", [db.practiceSessions, db.recordingComparisonReviews], async () => {
      await db.practiceSessions.delete(deleteTarget.id);
      await db.recordingComparisonReviews.filter((review) => review.firstPracticeId === deleteTarget.id || review.secondPracticeId === deleteTarget.id).delete();
    });
    setDeleteTarget(null);
    addToast("这段录音和相关对比复盘已删除");
  };

  if (!orderedSessions.length) return <EmptyState title="还没有录音历史" description="完成并保存一次练习后，可以在这里反复回听和比较。" />;
  return <div className="practice-history-wrap">{orderedSessions.length >= 2 && <RecordingComparison key={`${orderedSessions[0].id}-${orderedSessions.find((session) => session.isBestRecording)?.id ?? "no-best"}`} questionId={questionId} sessions={orderedSessions} />}<div className="practice-history-list">{orderedSessions.map((session) => <article key={session.id} className={`practice-history-row ${session.isBestRecording ? "best" : ""}`}><div className="history-meta"><div>{session.isBestRecording && <span className="best-label"><Crown size={14} />当前最佳</span>}<strong>{session.durationType} 秒版 · {HINT_LABELS[session.hintLevel]}{session.isFreePractice ? " · 自由回答" : ""}</strong><span>{formatDate(session.createdAt)} · 实际 {formatDuration(session.actualDurationSeconds)}</span></div><div className="history-actions"><Button variant="ghost" size="sm" onClick={() => toggleBest(session)}><Crown size={15} />{session.isBestRecording ? "取消最佳" : "标为最佳"}</Button><Button variant="ghost" size="icon" onClick={() => setDeleteTarget(session)} aria-label="删除录音"><Trash2 size={16} /></Button></div></div><AudioPlayer blob={session.audioBlob} mimeType={session.audioMimeType} label={`${formatDate(session.createdAt)} 的练习录音`} />{session.selfAssessmentTags.length > 0 && <div className="assessment-tags">{session.selfAssessmentTags.map((tag) => <span key={tag}>{tag}</span>)}</div>}</article>)}</div><ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} onConfirm={remove} title="删除这段录音？" description="音频、本次练习记录和引用它的对比复盘会从浏览器中永久删除。" confirmLabel="确认删除" /></div>;
}
