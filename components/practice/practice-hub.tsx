"use client";

import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Bookmark, Clock3, Compass, Dice5, Flame, History, Search } from "lucide-react";
import { db } from "@/lib/db";
import { MASTERY_ORDER } from "@/lib/constants";
import type { Question } from "@/lib/types";
import { StartPracticeAction } from "@/components/practice/start-practice-action";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/form";

function PracticePick({ question, hasAnswer, icon: Icon, note }: { question: Question; hasAnswer: boolean; icon: typeof Flame; note: string }) {
  return <article className="practice-pick"><span><Icon size={18} /></span><div><strong>{question.questionEn}</strong><small>{question.questionZh} · {note}</small></div><StartPracticeAction question={question} hasAnswer={hasAnswer} className="button button-primary button-sm" label="练这题" /></article>;
}

export function PracticeHub() {
  const data = useLiveQuery(async () => {
    const [questions, answers, sessions] = await Promise.all([db.questions.toArray(), db.answers.toArray(), db.practiceSessions.orderBy("createdAt").reverse().toArray()]);
    return { questions, answers, sessions };
  });
  const [selectedId, setSelectedId] = useState("");
  const [randomIndex] = useState(() => Math.floor(Math.random() * 10000));
  const answeredIds = useMemo(() => new Set((data?.answers ?? []).filter((answer) => answer.contentEn.trim()).map((answer) => answer.questionId)), [data?.answers]);
  if (!data) return <div className="content-loading">正在整理练习入口…</div>;
  if (!data.questions.length) return <EmptyState title="还没有可以练习的问题" description="先在素材库创建一道面试问题。" />;

  const questionMap = new Map(data.questions.map((question) => [question.id, question]));
  const lastSession = data.sessions[0];
  const lastQuestion = lastSession ? questionMap.get(lastSession.questionId) : undefined;
  const recommendations = [...data.questions].sort((a, b) => {
    const score = (question: Question) => (question.isFavorite && question.masteryStatus === "not_started" ? -100 : 0) + MASTERY_ORDER.indexOf(question.masteryStatus) * 10 + question.practiceCount;
    return score(a) - score(b);
  }).slice(0, 3);
  const favorite = data.questions.find((question) => question.isFavorite);
  const unmastered = data.questions.find((question) => question.masteryStatus !== "mastered" && answeredIds.has(question.id));
  const random = data.questions[randomIndex % data.questions.length];
  const selected = questionMap.get(selectedId || data.questions[0].id)!;

  return <div className="page-stack practice-hub"><PageHeader eyebrow="开始练习" title="今天开口说哪一题？" description="不必等答案完美。选择一题，先说一遍，再决定下一步改什么。" />
    {lastQuestion && <section className="continue-practice-card"><div><span><History size={18} />继续上一次练习</span><h2>{lastQuestion.questionEn}</h2><p>{lastQuestion.questionZh} · 上次录音 {lastSession.actualDurationSeconds} 秒</p></div><StartPracticeAction question={lastQuestion} hasAnswer={answeredIds.has(lastQuestion.id)} className="button button-primary button-lg" label="继续练习" /></section>}
    <section className="section-block"><div className="section-heading"><div><p className="eyebrow">今日推荐</p><h2>从最值得练的开始</h2></div></div><div className="practice-pick-list">{recommendations.map((question, index) => <PracticePick key={question.id} question={question} hasAnswer={answeredIds.has(question.id)} icon={index === 0 ? Flame : Compass} note={index === 0 ? "今日优先" : "建议复习"} />)}</div></section>
    <section className="practice-entry-grid">
      {favorite && <PracticePick question={favorite} hasAnswer={answeredIds.has(favorite.id)} icon={Bookmark} note="收藏问题" />}
      {unmastered && <PracticePick question={unmastered} hasAnswer icon={Clock3} note="还未脱稿" />}
      <PracticePick question={random} hasAnswer={answeredIds.has(random.id)} icon={Dice5} note="随机抽取" />
    </section>
    <section className="paper-panel free-select-panel"><div><span className="eyebrow">自由选择问题</span><h2>我已经知道想练什么</h2></div><div><label><Search size={17} /><Select value={selected.id} onChange={(event) => setSelectedId(event.target.value)}>{data.questions.map((question) => <option key={question.id} value={question.id}>{question.questionEn}</option>)}</Select></label><StartPracticeAction question={selected} hasAnswer={answeredIds.has(selected.id)} className="button button-primary button-md" /></div></section>
  </div>;
}
