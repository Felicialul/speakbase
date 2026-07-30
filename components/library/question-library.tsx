"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { Grid2X2, List, Plus, Search } from "lucide-react";
import { db } from "@/lib/db";
import { MASTERY_LABELS, QUESTION_CATEGORY_LABELS } from "@/lib/constants";
import type { MasteryStatus, Question, QuestionCategory } from "@/lib/types";
import { useAppStore } from "@/lib/store";
import { QuestionCard } from "@/components/questions/question-card";
import { QuestionListRow } from "@/components/questions/question-list-row";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";

type QuickFilter = "all" | "pending" | "practicing" | "mastered" | "favorites";

export function QuestionLibrary({ embedded = false }: { embedded?: boolean }) {
  const addToast = useAppStore((state) => state.addToast);
  const data = useLiveQuery(async () => ({ questions: await db.questions.toArray(), answers: await db.answers.toArray(), settings: await db.settings.get("default") }));
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<QuestionCategory | "all">("all");
  const [mastery, setMastery] = useState<MasteryStatus | "all">("all");
  const [answerFilter, setAnswerFilter] = useState("all");
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("all");
  const [deleteTarget, setDeleteTarget] = useState<Question | null>(null);
  const viewMode = data?.settings?.questionViewMode ?? "list";

  const answeredIds = useMemo(() => new Set((data?.answers ?? []).filter((answer) => answer.contentEn.trim()).map((answer) => answer.questionId)), [data?.answers]);
  const filtered = (data?.questions ?? []).filter((question) => {
    const quickMatches = quickFilter === "all"
      || (quickFilter === "pending" && question.masteryStatus === "not_started")
      || (quickFilter === "practicing" && ["drafted", "practicing", "confident"].includes(question.masteryStatus))
      || (quickFilter === "mastered" && question.masteryStatus === "mastered")
      || (quickFilter === "favorites" && question.isFavorite);
    const haystack = `${question.questionEn} ${question.questionZh}`.toLowerCase();
    return quickMatches && haystack.includes(query.toLowerCase())
      && (category === "all" || question.category === category)
      && (mastery === "all" || question.masteryStatus === mastery)
      && (answerFilter === "all" || (answerFilter === "answered" ? answeredIds.has(question.id) : !answeredIds.has(question.id)));
  });

  const setViewMode = async (mode: "list" | "card") => {
    await db.settings.update("default", { questionViewMode: mode, updatedAt: new Date().toISOString() });
  };

  const removeQuestion = async () => {
    if (!deleteTarget) return;
    await db.transaction("rw", [db.questions, db.answers, db.answerDrafts, db.answerVersions, db.questionStoryRelations], async () => {
      const answers = await db.answers.where("questionId").equals(deleteTarget.id).toArray();
      if (answers.length) await db.answerVersions.where("answerId").anyOf(answers.map((answer) => answer.id)).delete();
      await db.answers.where("questionId").equals(deleteTarget.id).delete();
      await db.answerDrafts.where("questionId").equals(deleteTarget.id).delete();
      await db.questionStoryRelations.where("questionId").equals(deleteTarget.id).delete();
      await db.questions.delete(deleteTarget.id);
    });
    setDeleteTarget(null);
    addToast("问题已删除；原有练习记录仍保留", "info");
  };

  return (
    <div className="page-stack question-library-page">
      {!embedded && <PageHeader eyebrow="面试问题" title="把高频题，变成你的题" description="预置题目只是起点。真正有用的是与你的经历和表达方式建立连接。" actions={<Link href="/questions/new" className="button button-primary button-md"><Plus size={17} />新建问题</Link>} />}
      {embedded && <div className="embedded-library-heading"><div><h2>面试问题</h2><p>准备、练习、复盘，都从一道真实问题开始。</p></div><Link href="/questions/new" className="button button-primary button-md"><Plus size={17} />新建问题</Link></div>}
      <div className="quick-filter-row" aria-label="快捷筛选">{([['all','全部'],['pending','待准备'],['practicing','练习中'],['mastered','已脱稿'],['favorites','收藏']] as [QuickFilter,string][]).map(([value,label]) => <button key={value} className={quickFilter === value ? "active" : ""} onClick={() => setQuickFilter(value)}>{label}</button>)}</div>
      <section className="filter-bar" aria-label="问题筛选">
        <label className="search-box"><Search size={18} /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索英文题目或中文释义" aria-label="搜索问题" /></label>
        <Select value={category} onChange={(event) => setCategory(event.target.value as QuestionCategory | "all")} aria-label="按分类筛选"><option value="all">全部分类</option>{Object.entries(QUESTION_CATEGORY_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select>
        <Select value={mastery} onChange={(event) => setMastery(event.target.value as MasteryStatus | "all")} aria-label="按熟练度筛选"><option value="all">全部熟练度</option>{Object.entries(MASTERY_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select>
        <Select value={answerFilter} onChange={(event) => setAnswerFilter(event.target.value)} aria-label="按回答状态筛选"><option value="all">全部回答状态</option><option value="answered">已有回答</option><option value="unanswered">暂无回答</option></Select>
      </section>
      <div className="list-summary"><span>共 {filtered.length} 道题 · 已收藏 {(data?.questions ?? []).filter((question) => question.isFavorite).length} 道</span><div className="view-toggle" aria-label="切换视图"><button className={viewMode === "list" ? "active" : ""} onClick={() => setViewMode("list")} aria-label="列表视图"><List size={17} />列表</button><button className={viewMode === "card" ? "active" : ""} onClick={() => setViewMode("card")} aria-label="卡片视图"><Grid2X2 size={17} />卡片</button></div></div>
      {data === undefined ? <div className="content-loading">正在读取面试问题…</div> : filtered.length ? (
        viewMode === "list" ? <div className="question-list">{filtered.map((question) => <QuestionListRow key={question.id} question={question} hasAnswer={answeredIds.has(question.id)} onDelete={setDeleteTarget} />)}</div> : <div className="card-grid two">{filtered.map((question) => <QuestionCard key={question.id} question={question} hasAnswer={answeredIds.has(question.id)} onDelete={setDeleteTarget} />)}</div>
      ) : <EmptyState title="没有找到匹配的问题" description="换一个筛选条件，或把你遇到的新题加入素材库。" action={<Link href="/questions/new" className="button button-primary button-md">新建问题</Link>} />}
      <ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} onConfirm={removeQuestion} title="删除这道问题？" description="问题、正式回答、自动草稿和回答版本会被删除。为避免误丢音频，已有练习记录会继续保留。" confirmLabel="确认删除" />
    </div>
  );
}
