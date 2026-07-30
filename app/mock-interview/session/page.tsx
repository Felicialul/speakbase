"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { MockInterviewRunner } from "@/components/mock/mock-interview-runner";
import { EmptyState } from "@/components/ui/empty-state";

function MockInterviewSessionContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("sessionId") ?? "";
  const data = useLiveQuery(async () => {
    const session = sessionId ? await db.mockInterviewSessions.get(sessionId) : undefined;
    if (!session) return null;
    const fetched = await db.questions.bulkGet(session.questionIds);
    return { session, questions: fetched.filter((item): item is NonNullable<typeof item> => Boolean(item)) };
  }, [sessionId]);
  if (data === undefined) return <div className="content-loading">正在进入模拟面试…</div>;
  if (!data) return <EmptyState title="找不到这场模拟" description="它可能已被清理，重新开始一场即可。" action={<Link href="/mock-interview" className="button button-primary button-md">重新设置</Link>} />;
  if (data.session.completedAt) return <EmptyState title="这场模拟已经完成" description="结果和逐题录音都已保存在浏览器中。" action={<Link href={`/mock-interview/result?sessionId=${encodeURIComponent(data.session.id)}`} className="button button-primary button-md">查看结果</Link>} />;
  return <div className="page-stack mock-session-page"><Link href="/mock-interview" className="back-link"><ArrowLeft size={16} />退出本场模拟</Link><MockInterviewRunner session={data.session} questions={data.questions} /></div>;
}

export default function MockInterviewSessionPage() {
  return <Suspense fallback={<div className="content-loading">正在进入模拟面试…</div>}><MockInterviewSessionContent /></Suspense>;
}
