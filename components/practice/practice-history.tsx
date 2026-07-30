"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Crown, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { HINT_LABELS } from "@/lib/constants";
import type { PracticeSession } from "@/lib/types";
import { formatDate, formatDuration } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { AudioPlayer } from "./audio-player";

export function PracticeHistory({ questionId }: { questionId: string }) {
  const addToast = useAppStore((state) => state.addToast);
  const sessions = useLiveQuery(() => db.practiceSessions.where("questionId").equals(questionId).reverse().sortBy("createdAt"), [questionId]);
  const [deleteTarget, setDeleteTarget] = useState<PracticeSession | null>(null);

  const toggleBest = async (session: PracticeSession) => {
    await db.transaction("rw", db.practiceSessions, async () => {
      const siblings = await db.practiceSessions.where("questionId").equals(questionId).toArray();
      for (const item of siblings) await db.practiceSessions.update(item.id, { isBestRecording: item.id === session.id ? !session.isBestRecording : false });
    });
    addToast(session.isBestRecording ? "已取消最佳录音" : "已标记为当前最佳录音");
  };

  const remove = async () => {
    if (!deleteTarget) return;
    await db.practiceSessions.delete(deleteTarget.id);
    setDeleteTarget(null);
    addToast("这段录音和练习记录已删除");
  };

  if (!sessions?.length) return <EmptyState title="还没有录音历史" description="完成并保存一次练习后，可以在这里反复回听和比较。" />;
  return (
    <div className="practice-history-list">
      {sessions.map((session) => (
        <article key={session.id} className={`practice-history-row ${session.isBestRecording ? "best" : ""}`}>
          <div className="history-meta"><div>{session.isBestRecording && <span className="best-label"><Crown size={14} />当前最佳</span>}<strong>{session.durationType} 秒版 · {HINT_LABELS[session.hintLevel]}</strong><span>{formatDate(session.createdAt)} · 实际 {formatDuration(session.actualDurationSeconds)}</span></div><div className="history-actions"><Button variant="ghost" size="sm" onClick={() => toggleBest(session)}><Crown size={15} />{session.isBestRecording ? "取消最佳" : "标为最佳"}</Button><Button variant="ghost" size="icon" onClick={() => setDeleteTarget(session)} aria-label="删除录音"><Trash2 size={16} /></Button></div></div>
          <AudioPlayer blob={session.audioBlob} mimeType={session.audioMimeType} label={`${formatDate(session.createdAt)} 的练习录音`} />
          {session.selfAssessmentTags.length > 0 && <div className="assessment-tags">{session.selfAssessmentTags.map((tag) => <span key={tag}>{tag}</span>)}</div>}
        </article>
      ))}
      <ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} onConfirm={remove} title="删除这段录音？" description="音频和本次练习记录会从浏览器中永久删除，无法恢复。" confirmLabel="确认删除" />
    </div>
  );
}
