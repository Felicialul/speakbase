"use client";

import Link from "next/link";
import { Bookmark, Edit3, MoreHorizontal, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { QUESTION_CATEGORY_LABELS } from "@/lib/constants";
import type { Question } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { MasteryBadge } from "@/components/ui/mastery-badge";
import { StartPracticeAction } from "@/components/practice/start-practice-action";

export function QuestionListRow({ question, hasAnswer, onDelete }: { question: Question; hasAnswer: boolean; onDelete: (question: Question) => void }) {
  const toggleFavorite = async () => db.questions.update(question.id, { isFavorite: !question.isFavorite, updatedAt: new Date().toISOString() });
  return (
    <article className="question-list-row">
      <button className={`favorite-button ${question.isFavorite ? "active" : ""}`} onClick={toggleFavorite} aria-label={question.isFavorite ? "取消收藏" : "收藏问题"}><Bookmark size={18} fill={question.isFavorite ? "currentColor" : "none"} /></button>
      <div className="question-list-copy"><h3><Link href={`/questions/detail?id=${encodeURIComponent(question.id)}`}>{question.questionEn}</Link></h3><p>{question.questionZh || "暂无中文释义"}</p></div>
      <span className="question-list-category">{QUESTION_CATEGORY_LABELS[question.category]}</span>
      <MasteryBadge status={question.masteryStatus} />
      <span className="question-list-date">{formatDate(question.lastPracticedAt)}</span>
      <StartPracticeAction question={question} hasAnswer={hasAnswer} className="button button-primary button-sm question-list-practice" />
      <details className="question-more"><summary aria-label="更多操作"><MoreHorizontal size={19} /></summary><div><Link href={`/questions/detail?id=${encodeURIComponent(question.id)}`}><Edit3 size={15} />编辑问题</Link><button onClick={() => onDelete(question)}><Trash2 size={15} />删除问题</button></div></details>
    </article>
  );
}
