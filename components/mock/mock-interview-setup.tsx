"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Shuffle } from "lucide-react";
import { db } from "@/lib/db";
import { QUESTION_CATEGORY_LABELS } from "@/lib/constants";
import type { DurationType, Question, QuestionCategory } from "@/lib/types";
import { createId } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";

type Scope = "all" | "favorites" | "unmastered" | "category";

export function MockInterviewSetup({ questions }: { questions: Question[] }) {
  const router = useRouter();
  const addToast = useAppStore((state) => state.addToast);
  const [scope, setScope] = useState<Scope>("all");
  const [category, setCategory] = useState<QuestionCategory>("behavioral");
  const [count, setCount] = useState<3 | 5 | 8>(5);
  const [preparationSeconds, setPreparationSeconds] = useState<15 | 30>(15);
  const [answerLimitSeconds, setAnswerLimitSeconds] = useState<DurationType>(60);
  const [autoNext, setAutoNext] = useState(false);

  const pool = questions.filter((question) => {
    if (scope === "favorites") return question.isFavorite;
    if (scope === "unmastered") return question.masteryStatus !== "confident" && question.masteryStatus !== "mastered";
    if (scope === "category") return question.category === category;
    return true;
  });

  const start = async () => {
    if (!pool.length) {
      addToast("当前筛选下没有可用于模拟的问题", "error");
      return;
    }
    const selected = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(count, pool.length));
    const id = createId("mock");
    await db.mockInterviewSessions.add({ id, questionIds: selected.map((question) => question.id), practiceSessionIds: [], preparationSeconds, answerLimitSeconds, startedAt: new Date().toISOString() });
    sessionStorage.setItem(`youhuakeshuo-mock-autonext-${id}`, autoNext ? "1" : "0");
    router.push(`/mock-interview/session?sessionId=${encodeURIComponent(id)}`);
  };

  return (
    <section className="mock-setup paper-panel">
      <div className="setup-grid mock-grid">
        <label><span>抽题范围</span><Select value={scope} onChange={(event) => setScope(event.target.value as Scope)}><option value="all">全部问题</option><option value="favorites">只抽收藏问题</option><option value="unmastered">只抽未练熟问题</option><option value="category">只抽某一分类</option></Select></label>
        {scope === "category" && <label><span>问题分类</span><Select value={category} onChange={(event) => setCategory(event.target.value as QuestionCategory)}>{Object.entries(QUESTION_CATEGORY_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></label>}
        <label><span>问题数量</span><Select value={count} onChange={(event) => setCount(Number(event.target.value) as 3 | 5 | 8)}><option value={3}>3 题 · 热身</option><option value={5}>5 题 · 标准</option><option value={8}>8 题 · 完整</option></Select></label>
        <label><span>每题准备时间</span><Select value={preparationSeconds} onChange={(event) => setPreparationSeconds(Number(event.target.value) as 15 | 30)}><option value={15}>15 秒</option><option value={30}>30 秒</option></Select></label>
        <label><span>每题回答限制</span><Select value={answerLimitSeconds} onChange={(event) => setAnswerLimitSeconds(Number(event.target.value) as DurationType)}><option value={30}>30 秒</option><option value={60}>60 秒</option><option value={90}>90 秒</option></Select></label>
        <label className="timer-toggle"><input type="checkbox" checked={autoNext} onChange={(event) => setAutoNext(event.target.checked)} /><span><strong>保存后自动进入下一题</strong><small>录音仍需手动点击开始，以兼容移动浏览器权限规则。</small></span></label>
      </div>
      <div className="mock-pool-summary"><span>当前范围可抽取</span><strong>{pool.length}</strong><small>道问题{pool.length < count ? ` · 将按实际数量抽取` : ""}</small></div>
      <Button size="lg" onClick={start} disabled={!pool.length}><Shuffle size={18} />随机抽题并开始</Button>
    </section>
  );
}
