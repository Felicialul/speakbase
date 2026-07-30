"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowRight, CheckCircle2, Clock3, RotateCcw } from "lucide-react";
import { db } from "@/lib/db";
import { formatDate, formatDuration } from "@/lib/utils";
import { AudioPlayer } from "@/components/practice/audio-player";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";

function MockInterviewResultContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("sessionId") ?? "";
  const data = useLiveQuery(async () => {
    const session = sessionId ? await db.mockInterviewSessions.get(sessionId) : undefined;
    if (!session) return null;
    const [questions, practices] = await Promise.all([db.questions.bulkGet(session.questionIds), db.practiceSessions.bulkGet(session.practiceSessionIds)]);
    return { session, questions, practices };
  }, [sessionId]);
  if (data === undefined) return <div className="content-loading">正在汇总这场模拟…</div>;
  if (!data) return <EmptyState title="找不到模拟结果" description="这场记录可能已经被清理。" action={<Link href="/mock-interview" className="button button-primary button-md">开始新模拟</Link>} />;
  const practices = data.practices.filter((item): item is NonNullable<typeof item> => Boolean(item));
  const total = practices.reduce((sum, practice) => sum + practice.actualDurationSeconds, 0);
  return (
    <div className="page-stack result-page">
      <PageHeader eyebrow="模拟完成" title="一场完整表达，比一个漂亮句子更接近真实面试" description={`开始于 ${formatDate(data.session.startedAt)}。回听每一道，找到下一次最值得改的一件事。`} actions={<Link href="/mock-interview" className="button button-secondary button-md"><RotateCcw size={16} />再来一场</Link>} />
      <section className="result-summary"><article><CheckCircle2 size={20} /><strong>{practices.length}</strong><span>完成题数</span></article><article><Clock3 size={20} /><strong>{formatDuration(total)}</strong><span>总回答时长</span></article><article><strong>{data.session.answerLimitSeconds}s</strong><span>单题回答限制</span></article></section>
      <section className="section-block"><div className="section-heading"><div><p className="eyebrow">逐题回顾</p><h2>把感受变成下一步修改</h2></div></div><div className="result-list">{data.session.questionIds.map((questionId, index) => { const question = data.questions[index]; const practiceId = data.session.practiceSessionIds[index]; const practice = data.practices.find((item) => item?.id === practiceId); return <article key={`${questionId}-${index}`} className="result-row"><div className="result-number">{String(index + 1).padStart(2, "0")}</div><div className="result-content"><h3>{question?.questionEn ?? "题目已删除"}</h3>{question && <p>{question.questionZh}</p>}{practice ? <><div className="result-time">使用 {formatDuration(practice.actualDurationSeconds)}</div><AudioPlayer blob={practice.audioBlob} mimeType={practice.audioMimeType} /><div className="assessment-tags">{practice.selfAssessmentTags.map((tag) => <span key={tag}>{tag}</span>)}</div></> : <p className="muted-copy">这道题没有保存录音。</p>}</div>{question && <Link href={`/questions/detail?id=${encodeURIComponent(question.id)}`}>继续修改 <ArrowRight size={15} /></Link>}</article>; })}</div></section>
    </div>
  );
}

export default function MockInterviewResultPage() {
  return <Suspense fallback={<div className="content-loading">正在汇总这场模拟…</div>}><MockInterviewResultContent /></Suspense>;
}
