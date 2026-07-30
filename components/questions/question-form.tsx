"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { db } from "@/lib/db";
import { DEFAULT_STRUCTURE, MASTERY_LABELS, QUESTION_CATEGORY_LABELS } from "@/lib/constants";
import type { DurationType, MasteryStatus, Question, QuestionCategory } from "@/lib/types";
import { createId, splitLines } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";

export function QuestionForm({
  initialQuestion,
  onSaved,
  onCancel,
}: {
  initialQuestion?: Question;
  onSaved?: (question: Question) => void;
  onCancel?: () => void;
}) {
  const router = useRouter();
  const addToast = useAppStore((state) => state.addToast);
  const [questionEn, setQuestionEn] = useState(initialQuestion?.questionEn ?? "");
  const [questionZh, setQuestionZh] = useState(initialQuestion?.questionZh ?? "");
  const [category, setCategory] = useState<QuestionCategory>(initialQuestion?.category ?? "other");
  const [intent, setIntent] = useState(initialQuestion?.interviewerIntent ?? "");
  const [structure, setStructure] = useState((initialQuestion?.recommendedStructure ?? DEFAULT_STRUCTURE).join("\n"));
  const [duration, setDuration] = useState<DurationType>(initialQuestion?.targetDuration ?? 60);
  const [mastery, setMastery] = useState<MasteryStatus>(initialQuestion?.masteryStatus ?? "not_started");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const currentSnapshot = JSON.stringify({ questionEn, questionZh, category, intent, structure, duration, mastery });
  const initialSnapshot = JSON.stringify({ questionEn: initialQuestion?.questionEn ?? "", questionZh: initialQuestion?.questionZh ?? "", category: initialQuestion?.category ?? "other", intent: initialQuestion?.interviewerIntent ?? "", structure: (initialQuestion?.recommendedStructure ?? DEFAULT_STRUCTURE).join("\n"), duration: initialQuestion?.targetDuration ?? 60, mastery: initialQuestion?.masteryStatus ?? "not_started" });
  const dirty = !saved && currentSnapshot !== initialSnapshot;
  useUnsavedChanges(`question-form-${initialQuestion?.id ?? "new"}`, "问题信息", dirty);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!questionEn.trim()) return;
    setSaving(true);
    const timestamp = new Date().toISOString();
    const question: Question = {
      id: initialQuestion?.id ?? createId("question"),
      questionEn: questionEn.trim(),
      questionZh: questionZh.trim(),
      category,
      interviewerIntent: intent.trim(),
      recommendedStructure: splitLines(structure),
      targetDuration: duration,
      masteryStatus: mastery,
      isFavorite: initialQuestion?.isFavorite ?? false,
      practiceCount: initialQuestion?.practiceCount ?? 0,
      lastPracticedAt: initialQuestion?.lastPracticedAt,
      createdAt: initialQuestion?.createdAt ?? timestamp,
      updatedAt: timestamp,
    };
    try {
      await db.questions.put(question);
      setSaved(true);
      addToast(initialQuestion ? "问题已更新" : "问题已加入你的素材库");
      onSaved?.(question);
      if (!onSaved) router.push(`/questions/detail?id=${encodeURIComponent(question.id)}`);
    } catch {
      addToast("保存失败，请稍后重试", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="editor-form" onSubmit={handleSubmit}>
      <div className="form-grid">
        <Field label="英文题目"><Input required value={questionEn} onChange={(event) => setQuestionEn(event.target.value)} placeholder="例如：Tell me about yourself." /></Field>
        <Field label="中文释义"><Input value={questionZh} onChange={(event) => setQuestionZh(event.target.value)} placeholder="帮助你快速理解题目" /></Field>
        <Field label="分类"><Select value={category} onChange={(event) => setCategory(event.target.value as QuestionCategory)}>{Object.entries(QUESTION_CATEGORY_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></Field>
        <Field label="目标回答时长"><Select value={duration} onChange={(event) => setDuration(Number(event.target.value) as DurationType)}><option value={30}>30 秒</option><option value={60}>60 秒</option><option value={90}>90 秒</option></Select></Field>
        {initialQuestion && <Field label="熟练度"><Select value={mastery} onChange={(event) => setMastery(event.target.value as MasteryStatus)}>{Object.entries(MASTERY_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></Field>}
      </div>
      <Field label="面试官考察点"><Textarea value={intent} onChange={(event) => setIntent(event.target.value)} rows={3} placeholder="这道题通常在考察什么？" /></Field>
      <Field label="推荐回答结构" hint="每行一个提示"><Textarea value={structure} onChange={(event) => setStructure(event.target.value)} rows={5} /></Field>
      <div className="form-actions">
        {onCancel && <Button variant="secondary" onClick={() => { if (!dirty || window.confirm("当前修改尚未保存。\n\n离开后，这些修改将会丢失。")) onCancel(); }}>取消</Button>}
        <Button type="submit" disabled={saving || !questionEn.trim()}><Save size={17} />{saving ? "正在保存…" : "保存问题"}</Button>
      </div>
    </form>
  );
}
