"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { Save } from "lucide-react";
import { db } from "@/lib/db";
import { QUESTION_CATEGORY_LABELS, STORY_CATEGORY_LABELS } from "@/lib/constants";
import type { QuestionStoryRelation, Story, StoryCategory } from "@/lib/types";
import { createId, splitTags } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";

export function StoryForm({ initialStory }: { initialStory?: Story }) {
  const router = useRouter();
  const addToast = useAppStore((state) => state.addToast);
  const questions = useLiveQuery(() => db.questions.toArray()) ?? [];
  const existingRelations = useLiveQuery<QuestionStoryRelation[]>(
    async () => initialStory ? await db.questionStoryRelations.where("storyId").equals(initialStory.id).toArray() : [],
    [initialStory?.id],
  );
  const [title, setTitle] = useState(initialStory?.title ?? "");
  const [category, setCategory] = useState<StoryCategory>(initialStory?.category ?? "project");
  const [summary, setSummary] = useState(initialStory?.summary ?? "");
  const [situation, setSituation] = useState(initialStory?.situation ?? "");
  const [task, setTask] = useState(initialStory?.task ?? "");
  const [action, setAction] = useState(initialStory?.action ?? "");
  const [result, setResult] = useState(initialStory?.result ?? "");
  const [reflection, setReflection] = useState(initialStory?.reflection ?? "");
  const [keywordsZh, setKeywordsZh] = useState(initialStory?.keywordsZh.join("，") ?? "");
  const [keywordsEn, setKeywordsEn] = useState(initialStory?.keywordsEn.join(", ") ?? "");
  const [isSensitive, setIsSensitive] = useState(initialStory?.isSensitive ?? false);
  const [selectedQuestions, setSelectedQuestions] = useState<string[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const currentSnapshot = JSON.stringify({ title, category, summary, situation, task, action, result, reflection, keywordsZh, keywordsEn, isSensitive, selectedQuestions });
  const initialSnapshot = JSON.stringify({ title: initialStory?.title ?? "", category: initialStory?.category ?? "project", summary: initialStory?.summary ?? "", situation: initialStory?.situation ?? "", task: initialStory?.task ?? "", action: initialStory?.action ?? "", result: initialStory?.result ?? "", reflection: initialStory?.reflection ?? "", keywordsZh: initialStory?.keywordsZh.join("，") ?? "", keywordsEn: initialStory?.keywordsEn.join(", ") ?? "", isSensitive: initialStory?.isSensitive ?? false, selectedQuestions: null });
  const dirty = !saved && currentSnapshot !== initialSnapshot;
  useUnsavedChanges(`story-form-${initialStory?.id ?? "new"}`, "个人故事", dirty);

  const relationIds = selectedQuestions ?? (existingRelations?.map((relation) => relation.questionId) ?? []);
  const toggleQuestion = (id: string) => setSelectedQuestions((current) => {
    const base = current ?? relationIds;
    return base.includes(id) ? base.filter((item) => item !== id) : [...base, id];
  });

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    const timestamp = new Date().toISOString();
    const story: Story = {
      id: initialStory?.id ?? createId("story"),
      title: title.trim(),
      category,
      summary: summary.trim(),
      situation: situation.trim(),
      task: task.trim(),
      action: action.trim(),
      result: result.trim(),
      reflection: reflection.trim(),
      keywordsZh: splitTags(keywordsZh),
      keywordsEn: splitTags(keywordsEn),
      isSensitive,
      createdAt: initialStory?.createdAt ?? timestamp,
      updatedAt: timestamp,
    };
    try {
      await db.transaction("rw", [db.stories, db.questionStoryRelations], async () => {
        await db.stories.put(story);
        const oldRelations = await db.questionStoryRelations.where("storyId").equals(story.id).toArray();
        await db.questionStoryRelations.bulkDelete(oldRelations.filter((item) => !relationIds.includes(item.questionId)).map((item) => item.id));
        for (const questionId of relationIds) {
          if (!oldRelations.some((item) => item.questionId === questionId)) {
            await db.questionStoryRelations.add({ id: createId("relation"), questionId, storyId: story.id, isPrimary: false, createdAt: timestamp });
          }
        }
      });
      addToast(initialStory ? "故事已更新" : "故事已加入你的材料库");
      setSaved(true);
      router.push("/library?tab=stories");
    } catch {
      addToast("保存故事失败，请稍后重试", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="editor-form story-editor" onSubmit={handleSubmit}>
      <section className="form-section">
        <div className="form-section-title"><span>01</span><div><h2>先给这段经历一个定位</h2><p>以后看到标题，就能快速想起它适合回答什么。</p></div></div>
        <div className="form-grid">
          <Field label="故事标题"><Input required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="例如：第一次推动跨团队项目上线" /></Field>
          <Field label="故事分类"><Select value={category} onChange={(event) => setCategory(event.target.value as StoryCategory)}>{Object.entries(STORY_CATEGORY_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></Field>
        </div>
        <Field label="一句话概述"><Input value={summary} onChange={(event) => setSummary(event.target.value)} placeholder="我在什么情况下，做了什么，产生了什么影响？" /></Field>
      </section>

      <section className="form-section">
        <div className="form-section-title"><span>02</span><div><h2>按真实发生顺序拆开</h2><p>不用先写漂亮英文，先把事实和你的贡献写清楚。</p></div></div>
        <Field label="1. 这件事发生在什么背景下？"><Textarea value={situation} onChange={(event) => setSituation(event.target.value)} rows={4} placeholder="团队、项目、用户或业务当时处于什么状态？" /></Field>
        <Field label="2. 当时需要完成什么任务？"><Textarea value={task} onChange={(event) => setTask(event.target.value)} rows={4} placeholder="你的目标和职责是什么？有哪些约束？" /></Field>
        <Field label="3. 你具体做了什么？"><Textarea value={action} onChange={(event) => setAction(event.target.value)} rows={6} placeholder="写你的判断、取舍、沟通和具体行动，避免只写“我们”。" /></Field>
        <Field label="4. 最后产生了什么结果？" hint="尽量填写真实数据、业务结果、用户反馈或可验证的影响。没有数据时不要编造。"><Textarea value={result} onChange={(event) => setResult(event.target.value)} rows={4} placeholder="发生了什么变化？他人如何反馈？" /></Field>
        <Field label="5. 你从中学到了什么？"><Textarea value={reflection} onChange={(event) => setReflection(event.target.value)} rows={4} placeholder="如果重来一次，你会保留或改变什么？" /></Field>
      </section>

      <section className="form-section">
        <div className="form-section-title"><span>03</span><div><h2>给故事加上检索线索</h2><p>关键词会帮助你在准备问题时快速找到这段经历。</p></div></div>
        <div className="form-grid">
          <Field label="中文关键词" hint="用逗号分隔"><Input value={keywordsZh} onChange={(event) => setKeywordsZh(event.target.value)} placeholder="协作，用户研究，优先级" /></Field>
          <Field label="英文关键词" hint="用逗号分隔"><Input value={keywordsEn} onChange={(event) => setKeywordsEn(event.target.value)} placeholder="collaboration, research, prioritization" /></Field>
        </div>
        <label className="check-row"><input type="checkbox" checked={isSensitive} onChange={(event) => setIsSensitive(event.target.checked)} /><span><strong>这段故事含敏感信息</strong><small>提醒自己在面试表达时做匿名化处理。</small></span></label>
      </section>

      <section className="form-section">
        <div className="form-section-title"><span>04</span><div><h2>它可以回答哪些问题？</h2><p>可以多选，同一个故事能够被多个问题复用。</p></div></div>
        <div className="relation-picker">
          {questions.map((question) => (
            <label key={question.id} className="relation-option"><input type="checkbox" checked={relationIds.includes(question.id)} onChange={() => toggleQuestion(question.id)} /><span><strong>{question.questionEn}</strong><small>{QUESTION_CATEGORY_LABELS[question.category]}</small></span></label>
          ))}
        </div>
      </section>

      <div className="sticky-form-actions"><Link href="/library?tab=stories" className="button button-secondary button-md">取消</Link><Button type="submit" disabled={saving || !title.trim()}><Save size={17} />{saving ? "正在保存…" : "保存故事"}</Button></div>
    </form>
  );
}
