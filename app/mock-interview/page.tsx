"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { MockInterviewSetup } from "@/components/mock/mock-interview-setup";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import Link from "next/link";

export default function MockInterviewPage() {
  const questions = useLiveQuery(() => db.questions.toArray());
  return <div className="page-stack mock-page"><PageHeader eyebrow="模拟面试" title="把一组回答，连成一场真实节奏" description="随机抽题、限时回答、逐题保存。第一版不做虚假的 AI 打分，只留下你可以回听的证据。" />{questions === undefined ? <div className="content-loading">正在整理可用问题…</div> : questions.length ? <MockInterviewSetup questions={questions} /> : <EmptyState title="还没有可用于模拟的问题" description="先在素材库创建至少一道问题。" action={<Link href="/questions/new" className="button button-primary button-md">新建问题</Link>} />}</div>;
}
