"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { Plus, Search } from "lucide-react";
import { db } from "@/lib/db";
import { MASTERY_LABELS, QUESTION_CATEGORY_LABELS } from "@/lib/constants";
import type { MasteryStatus, Question, QuestionCategory } from "@/lib/types";
import { useAppStore } from "@/lib/store";
import { QuestionCard } from "@/components/questions/question-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";

export default function QuestionsPage() {
  const addToast = useAppStore((state) => state.addToast);
  const data = useLiveQuery(async () => ({ questions: await db.questions.toArray(), answers: await db.answers.toArray() }));
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<QuestionCategory | "all">("all");
  const [mastery, setMastery] = useState<MasteryStatus | "all">("all");
  const [answerFilter, setAnswerFilter] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState<Question | null>(null);

  const answeredIds = useMemo(() => new Set((data?.answers ?? []).filter((answer) => answer.contentEn.trim()).map((answer) => answer.questionId)), [data?.answers]);
  const filtered = (data?.questions ?? []).filter((question) => {
    const haystack = `${question.questionEn} ${question.questionZh}`.toLowerCase();
    return haystack.includes(query.toLowerCase())
      && (category === "all" || question.category === category)
      && (mastery === "all" || question.masteryStatus === mastery)
      && (answerFilter === "all" || (answerFilter === "answered" ? answeredIds.has(question.id) : !answeredIds.has(question.id)));
  });

  const removeQuestion = async () => {
    if (!deleteTarget) return;
    await db.transaction("rw", [db.questions, db.answers, db.answerVersions, db.questionStoryRelations], async () => {
      const answers = await db.answers.where("questionId").equals(deleteTarget.id).toArray();
      await db.answerVersions.where("answerId").anyOf(answers.map((answer) => answer.id)).delete();
      await db.answers.where("questionId").equals(deleteTarget.id).delete();
      await db.questionStoryRelations.where("questionId").equals(deleteTarget.id).delete();
      await db.questions.delete(deleteTarget.id);
    });
    setDeleteTarget(null);
    addToast("问题已删除；原有练习记录仍保留", "info");
  };

  return (
    <div className="page-stack">
      <PageHeader eyebrow="问题库" title="把高频题，变成你的题" description="预置题目只是起点。真正有用的是与你的经历和表达方式建立连接。" actions={<Link href="/questions/new" className="button button-primary button-md"><Plus size={17} />新建问题</Link>} />
      <section className="filter-bar" aria-label="问题筛选">
        <label className="search-box"><Search size={18} /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索英文题目或中文释义" aria-label="搜索问题" /></label>
        <Select value={category} onChange={(event) => setCategory(event.target.value as QuestionCategory | "all")} aria-label="按分类筛选"><option value="all">全部分类</option>{Object.entries(QUESTION_CATEGORY_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select>
        <Select value={mastery} onChange={(event) => setMastery(event.target.value as MasteryStatus | "all")} aria-label="按熟练度筛选"><option value="all">全部熟练度</option>{Object.entries(MASTERY_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select>
        <Select value={answerFilter} onChange={(event) => setAnswerFilter(event.target.value)} aria-label="按回答状态筛选"><option value="all">全部回答状态</option><option value="answered">已有回答</option><option value="unanswered">暂无回答</option></Select>
      </section>
      <div className="list-summary"><span>共 {filtered.length} 道题</span><span>已收藏 {(data?.questions ?? []).filter((question) => question.isFavorite).length} 道</span></div>
      {data === undefined ? <div className="content-loading">正在读取问题库…</div> : filtered.length ? (
        <div className="card-grid two">{filtered.map((question) => <QuestionCard key={question.id} question={question} hasAnswer={answeredIds.has(question.id)} onDelete={setDeleteTarget} />)}</div>
      ) : <EmptyState title="没有找到匹配的问题" description="换一个筛选条件，或把你遇到的新题加入问题库。" action={<Link href="/questions/new" className="button button-primary button-md">新建问题</Link>} />}
      <ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} onConfirm={removeQuestion} title="删除这道问题？" description="问题、正式回答和回答版本会被删除。为避免误丢音频，已有练习记录会继续保留，并显示为“题目已删除”。" confirmLabel="确认删除" />
    </div>
  );
}
