"use client";

import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Check, Clock3, Eye, History, RotateCcw, Save } from "lucide-react";
import { db } from "@/lib/db";
import type { Answer, AnswerDisplayMode, AnswerVersion, DurationType, Question } from "@/lib/types";
import { createId, formatDate, splitLines } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { KeywordEditor } from "./keyword-editor";

const displayModes: { value: AnswerDisplayMode; label: string }[] = [
  { value: "full", label: "完整英文" },
  { value: "outline", label: "分段提纲" },
  { value: "openings", label: "每段首句" },
  { value: "keywords", label: "英文关键词" },
  { value: "chinese", label: "中文结构" },
  { value: "hidden", label: "完全隐藏" },
];

interface DraftAnswer {
  contentEn: string;
  outlineZh: string[];
  sectionPrompts: string[];
  openingPrompts: string[];
  keywords: string[];
}

const emptyDraft: DraftAnswer = { contentEn: "", outlineZh: [], sectionPrompts: [], openingPrompts: [], keywords: [] };

function VersionHistory({ answer, onRestore }: { answer?: Answer; onRestore: (version: AnswerVersion) => void }) {
  const versions = useLiveQuery<AnswerVersion[]>(async () => answer ? await db.answerVersions.where("answerId").equals(answer.id).reverse().sortBy("createdAt") : [], [answer?.id]);
  return (
    <div className="version-list">
      {!versions?.length && <p className="muted-copy">每次主动保存后，这里会留下一份快照。</p>}
      {versions?.map((version, index) => (
        <article key={version.id} className="version-row">
          <div><strong>{index === 0 ? "当前正式回答" : version.note || "保存快照"}</strong><span>{formatDate(version.createdAt)}</span></div>
          <Button variant="ghost" size="sm" onClick={() => onRestore(version)}><RotateCcw size={15} />恢复</Button>
        </article>
      ))}
    </div>
  );
}

function Preview({ mode, draft, question }: { mode: AnswerDisplayMode; draft: DraftAnswer; question: Question }) {
  if (mode === "hidden") return <div className="answer-hidden"><Eye size={22} /><p>回答已隐藏。只看题目，试着自然说出来。</p></div>;
  if (mode === "full") return <div className="answer-prose">{draft.contentEn || "还没有英文回答。"}</div>;
  const items = mode === "outline" ? draft.sectionPrompts : mode === "openings" ? draft.openingPrompts : mode === "keywords" ? draft.keywords : [...question.recommendedStructure, ...draft.outlineZh];
  return items.length ? <ol className={`preview-list preview-${mode}`}>{items.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ol> : <p className="muted-copy">这个提示模式还没有内容。</p>;
}

function DurationEditor({ question, duration, answer, onDrafted }: { question: Question; duration: DurationType; answer?: Answer; onDrafted: () => void }) {
  const addToast = useAppStore((state) => state.addToast);
  const [draft, setDraft] = useState<DraftAnswer>(answer ? { contentEn: answer.contentEn, outlineZh: answer.outlineZh, sectionPrompts: answer.sectionPrompts, openingPrompts: answer.openingPrompts, keywords: answer.keywords } : emptyDraft);
  const [initialDraft, setInitialDraft] = useState(JSON.stringify(draft));
  const [note, setNote] = useState("");
  const [displayMode, setDisplayMode] = useState<AnswerDisplayMode>("full");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(draft) !== initialDraft;

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const update = <K extends keyof DraftAnswer>(key: K, value: DraftAnswer[K]) => setDraft((current) => ({ ...current, [key]: value }));

  const save = async () => {
    setSaving(true);
    try {
      const timestamp = new Date().toISOString();
      const answerId = answer?.id ?? createId("answer");
      const versionId = createId("version");
      const nextAnswer: Answer = {
        id: answerId,
        questionId: question.id,
        duration,
        ...draft,
        currentVersionId: versionId,
        createdAt: answer?.createdAt ?? timestamp,
        updatedAt: timestamp,
      };
      const version: AnswerVersion = { id: versionId, answerId, ...draft, note: note.trim() || undefined, createdAt: timestamp };
      await db.transaction("rw", [db.answers, db.answerVersions], async () => {
        await db.answers.put(nextAnswer);
        await db.answerVersions.add(version);
      });
      setInitialDraft(JSON.stringify(draft));
      setNote("");
      addToast(`${duration} 秒回答已保存，并创建版本快照`);
      if (question.masteryStatus === "not_started") onDrafted();
    } catch {
      addToast("回答保存失败，请稍后重试", "error");
    } finally {
      setSaving(false);
    }
  };

  const restore = async (version: AnswerVersion) => {
    const restored: DraftAnswer = { contentEn: version.contentEn, outlineZh: version.outlineZh, sectionPrompts: version.sectionPrompts, openingPrompts: version.openingPrompts, keywords: version.keywords };
    setDraft(restored);
    setHistoryOpen(false);
    addToast("旧版本已放回编辑区，保存后才会成为正式回答", "info");
  };

  return (
    <div className="answer-workspace">
      <div className="answer-editor-column">
        <div className="answer-toolbar"><div><span className="duration-dot">{duration}s</span><strong>{duration} 秒版</strong><small>{duration === 30 ? "先说结论和最有力的证据" : duration === 60 ? "完整但克制，适合大多数首轮面试" : "补充行动细节与反思"}</small></div><Button variant="secondary" onClick={() => setHistoryOpen(true)}><History size={16} />版本历史</Button></div>
        <Field label="英文正式回答" hint={<>约 {Math.max(1, draft.contentEn.trim().split(/\s+/).filter(Boolean).length)} 个单词</>}><Textarea value={draft.contentEn} onChange={(event) => update("contentEn", event.target.value)} rows={12} placeholder="Write the answer you want to be able to say naturally. Keep it honest, specific, and conversational." /></Field>
        <div className="form-grid">
          <Field label="中文回答框架" hint="每行一个要点"><Textarea value={draft.outlineZh.join("\n")} onChange={(event) => update("outlineZh", splitLines(event.target.value))} rows={7} placeholder="核心观点\n使用哪个故事\n开头\n背景\n我的职责\n关键行动\n结果\n反思" /></Field>
          <Field label="分段英文提纲" hint="L2 提示，每行一个段落"><Textarea value={draft.sectionPrompts.join("\n")} onChange={(event) => update("sectionPrompts", splitLines(event.target.value))} rows={7} placeholder="Point of view\nContext and role\nKey actions\nResult and reflection" /></Field>
          <Field label="每段首句" hint="L3 提示，每行一句"><Textarea value={draft.openingPrompts.join("\n")} onChange={(event) => update("openingPrompts", splitLines(event.target.value))} rows={7} placeholder="I would describe myself as...\nOne example is...\nWhat I learned was..." /></Field>
        </div>
        <div className="field"><span className="field-label"><span>英文关键词</span><span className="field-hint">拖动改变练习时的展示顺序</span></span><KeywordEditor value={draft.keywords} onChange={(value) => update("keywords", value)} /></div>
        <Field label="本次保存备注（可选）"><Input value={note} onChange={(event) => setNote(event.target.value)} placeholder="例如：缩短开头，补充结果" /></Field>
        <div className="save-bar"><span className={dirty ? "dirty" : "saved"}>{dirty ? "有未保存修改" : <><Check size={15} />当前内容已保存</>}</span><Button onClick={save} disabled={saving || (!dirty && Boolean(answer))}><Save size={17} />{saving ? "正在保存…" : "保存并创建快照"}</Button></div>
      </div>
      <aside className="answer-preview-column">
        <div className="preview-heading"><div><p className="eyebrow">练习预览</p><h3>逐步减少依赖</h3></div></div>
        <div className="segmented-control wrap">{displayModes.map((mode) => <button key={mode.value} className={displayMode === mode.value ? "active" : ""} onClick={() => setDisplayMode(mode.value)}>{mode.label}</button>)}</div>
        <div className="answer-preview-paper"><p className="preview-question">{question.questionEn}</p><Preview mode={displayMode} draft={draft} question={question} /></div>
        <div className="preview-tip"><Clock3 size={17} /><p><strong>目标 {duration} 秒</strong> 不必逐字背诵。能顺着结构，用自己的话说出来更重要。</p></div>
      </aside>
      <Modal open={historyOpen} onClose={() => setHistoryOpen(false)} title={`${duration} 秒版 · 修改历史`} description="恢复会先把旧内容放回编辑区，不会立刻覆盖当前正式回答。"><VersionHistory answer={answer} onRestore={restore} /></Modal>
    </div>
  );
}

export function AnswerEditor({ question, onDrafted }: { question: Question; onDrafted: () => void }) {
  const [duration, setDuration] = useState<DurationType>(question.targetDuration);
  const answers = useLiveQuery(() => db.answers.where("questionId").equals(question.id).toArray(), [question.id]);
  const activeAnswer = useMemo(() => answers?.find((answer) => answer.duration === duration), [answers, duration]);
  return (
    <section className="answer-section">
      <div className="answer-section-heading"><div><p className="eyebrow">英文回答版本</p><h2>同一个答案，准备三种长度</h2><p>30、60、90 秒是独立正式版本；修改历史在各自版本内保存。</p></div><div className="duration-tabs" role="tablist" aria-label="回答时长版本">{([30, 60, 90] as DurationType[]).map((value) => <button key={value} role="tab" aria-selected={duration === value} className={duration === value ? "active" : ""} onClick={() => setDuration(value)}>{value} 秒{answers?.some((answer) => answer.duration === value && answer.contentEn.trim()) && <Check size={14} />}</button>)}</div></div>
      <DurationEditor key={`${question.id}-${duration}-${activeAnswer?.id ?? "new"}`} question={question} duration={duration} answer={activeAnswer} onDrafted={onDrafted} />
    </section>
  );
}
