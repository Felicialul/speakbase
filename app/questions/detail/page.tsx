"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, Edit3, Target } from "lucide-react";
import { db } from "@/lib/db";
import { MASTERY_LABELS, QUESTION_CATEGORY_LABELS } from "@/lib/constants";
import type { MasteryStatus } from "@/lib/types";
import { useAppStore } from "@/lib/store";
import { AnswerEditor } from "@/components/answers/answer-editor";
import { StoryRelationManager } from "@/components/answers/story-relation-manager";
import { QuestionForm } from "@/components/questions/question-form";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/form";
import { MasteryBadge } from "@/components/ui/mastery-badge";
import { Modal } from "@/components/ui/modal";
import { StartPracticeAction } from "@/components/practice/start-practice-action";

function QuestionDetailContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id") ?? "";
  const addToast = useAppStore((state) => state.addToast);
  const question = useLiveQuery(() => id ? db.questions.get(id) : undefined, [id]);
  const hasPreparedAnswer = useLiveQuery(async () => id ? (await db.answers.where("questionId").equals(id).toArray()).some((answer) => Boolean(answer.contentEn.trim())) : false, [id]);
  const [editOpen, setEditOpen] = useState(false);
  const [draftSuggestion, setDraftSuggestion] = useState(false);

  if (question === undefined) return <div className="content-loading">正在打开回答编辑器…</div>;
  if (!question) return <EmptyState title="这道问题不存在" description="它可能已经被删除。练习录音如果存在，仍会保留在本地数据中。" action={<Link href="/library?tab=questions" className="button button-primary button-md">返回素材库</Link>} />;

  const updateMastery = async (value: MasteryStatus) => {
    await db.questions.update(question.id, { masteryStatus: value, updatedAt: new Date().toISOString() });
    addToast(`熟练度已更新为“${MASTERY_LABELS[value]}”`);
  };

  return (
    <div className="page-stack answer-page">
      <Link href="/library?tab=questions" className="back-link"><ArrowLeft size={16} />返回素材库</Link>
      <header className="question-detail-header">
        <div className="question-detail-main"><div className="card-meta"><span>{QUESTION_CATEGORY_LABELS[question.category]}</span>{question.isExample && <span className="example-label">含示例模板</span>}</div><h1>{question.questionEn}</h1><p className="question-zh">{question.questionZh}</p><div className="intent-note"><Target size={18} /><span><strong>面试官在看什么</strong>{question.interviewerIntent || "还没有填写考察点。"}</span></div></div>
        <aside className="question-detail-aside"><div><span>当前熟练度</span><MasteryBadge status={question.masteryStatus} /></div><Select value={question.masteryStatus} onChange={(event) => updateMastery(event.target.value as MasteryStatus)} aria-label="修改熟练度">{Object.entries(MASTERY_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select><StartPracticeAction question={question} hasAnswer={Boolean(hasPreparedAnswer)} className="button button-primary button-lg" label="开始录音练习" /><Button variant="secondary" onClick={() => setEditOpen(true)}><Edit3 size={16} />编辑问题信息</Button></aside>
      </header>
      <section className="paper-panel story-link-section"><div className="section-heading"><div><p className="eyebrow">关联故事</p><h2>这道题可以从哪些真实经历展开？</h2></div><Link href="/stories/new">新建故事</Link></div><StoryRelationManager questionId={question.id} /></section>
      <AnswerEditor question={question} onDrafted={() => setDraftSuggestion(true)} />
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="编辑问题信息" size="lg"><QuestionForm initialQuestion={question} onSaved={() => setEditOpen(false)} onCancel={() => setEditOpen(false)} /></Modal>
      <ConfirmDialog open={draftSuggestion} onClose={() => setDraftSuggestion(false)} onConfirm={async () => { await updateMastery("drafted"); setDraftSuggestion(false); }} title="把熟练度更新为“已有初稿”？" description="你已经保存了一份正式回答。熟练度仍由你决定，之后也可以随时调整。" confirmLabel="更新熟练度" tone="primary" />
    </div>
  );
}

export default function QuestionDetailPage() {
  return <Suspense fallback={<div className="content-loading">正在打开回答编辑器…</div>}><QuestionDetailContent /></Suspense>;
}
