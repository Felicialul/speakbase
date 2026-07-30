"use client";

import Link from "next/link";
import { Bookmark, Clock3 } from "lucide-react";
import { db } from "@/lib/db";
import { QUESTION_CATEGORY_LABELS } from "@/lib/constants";
import type { Question } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { MasteryBadge } from "@/components/ui/mastery-badge";
import { StartPracticeAction } from "@/components/practice/start-practice-action";

export function QuestionCard({
  question,
  hasAnswer,
  compact = false,
  onDelete,
}: {
  question: Question;
  hasAnswer?: boolean;
  compact?: boolean;
  onDelete?: (question: Question) => void;
}) {
  const toggleFavorite = async () => {
    await db.questions.update(question.id, {
      isFavorite: !question.isFavorite,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <article className={`question-card ${compact ? "compact" : ""}`}>
      <div className="question-card-top">
        <div className="card-meta">
          <span>{QUESTION_CATEGORY_LABELS[question.category]}</span>
          {question.isExample && <span className="example-label">示例模板</span>}
        </div>
        <button className={`favorite-button ${question.isFavorite ? "active" : ""}`} onClick={toggleFavorite} aria-label={question.isFavorite ? "取消收藏" : "收藏问题"}>
          <Bookmark size={18} fill={question.isFavorite ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="question-copy">
        <h3><Link href={`/questions/detail?id=${encodeURIComponent(question.id)}`}>{question.questionEn}</Link></h3>
        <p>{question.questionZh}</p>
      </div>
      <div className="question-status-row">
        <MasteryBadge status={question.masteryStatus} />
        <span className="answered-state">{hasAnswer ? "已有回答" : "暂无回答"}</span>
      </div>
      {!compact && (
        <div className="question-detail-row">
          <span><Clock3 size={15} />{formatDate(question.lastPracticedAt)}</span>
          <span>{question.practiceCount} 次练习</span>
          <span>目标 {question.targetDuration} 秒</span>
        </div>
      )}
      <div className="question-card-actions">
        <Link className="button button-secondary button-sm" href={`/questions/detail?id=${encodeURIComponent(question.id)}`}>{hasAnswer ? "继续编辑" : "准备回答"}</Link>
        <StartPracticeAction question={question} hasAnswer={Boolean(hasAnswer)} quick={compact} />
        {onDelete && <Button variant="ghost" size="sm" className="delete-inline" onClick={() => onDelete(question)}>删除</Button>}
      </div>
    </article>
  );
}
