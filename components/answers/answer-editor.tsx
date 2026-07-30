"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { Check, ChevronDown, Clock3, Eye, History, Mic2, RotateCcw, Save } from "lucide-react";
import { db } from "@/lib/db";
import type { Answer, AnswerDisplayMode, AnswerDraft, AnswerVersion, DurationType, Question } from "@/lib/types";
import { createId, formatDate, splitLines } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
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

const thoughtLabels = ["核心观点", "使用的故事", "背景", "我的职责", "关键行动", "结果", "反思"];

interface DraftContent {
  contentEn: string;
  outlineZh: string[];
  sectionPrompts: string[];
  openingPrompts: string[];
  keywords: string[];
}

const emptyDraft: DraftContent = { contentEn: "", outlineZh: [], sectionPrompts: [], openingPrompts: [], keywords: [] };

function contentFromAnswer(answer?: Answer): DraftContent {
  if (!answer) return { ...emptyDraft };
  return {
    contentEn: answer.contentEn,
    outlineZh: [...answer.outlineZh],
    sectionPrompts: [...answer.sectionPrompts],
    openingPrompts: [...answer.openingPrompts],
    keywords: [...answer.keywords],
  };
}

function contentFromDraft(draft: AnswerDraft): DraftContent {
  return {
    contentEn: draft.contentEn,
    outlineZh: [...draft.outlineZh],
    sectionPrompts: [...draft.sectionPrompts],
    openingPrompts: [...draft.openingPrompts],
    keywords: [...draft.keywords],
  };
}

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

function Preview({ mode, draft, question }: { mode: AnswerDisplayMode; draft: DraftContent; question: Question }) {
  if (mode === "hidden") return <div className="answer-hidden"><Eye size={22} /><p>回答已隐藏。只看题目，试着自然说出来。</p></div>;
  if (mode === "full") return <div className="answer-prose">{draft.contentEn || "还没有英文正式回答。"}</div>;
  const items = mode === "outline" ? draft.sectionPrompts : mode === "openings" ? draft.openingPrompts : mode === "keywords" ? draft.keywords : (draft.outlineZh.length ? draft.outlineZh : question.recommendedStructure);
  return items.length ? <ol className={`preview-list preview-${mode}`}>{items.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ol> : <p className="muted-copy">这个提示模式还没有内容。</p>;
}

function DurationEditor({ question, duration, answer, onDrafted }: { question: Question; duration: DurationType; answer?: Answer; onDrafted: () => void }) {
  const router = useRouter();
  const addToast = useAppStore((state) => state.addToast);
  const draftId = `answer-draft-${question.id}-${duration}`;
  const storedDraft = useLiveQuery<AnswerDraft | null>(async () => (await db.answerDrafts.get(draftId)) ?? null, [draftId]);
  const formalContent = useMemo(() => contentFromAnswer(answer), [answer]);
  const [draft, setDraft] = useState<DraftContent>(formalContent);
  const [baseline, setBaseline] = useState(JSON.stringify(formalContent));
  const [note, setNote] = useState("");
  const [displayMode, setDisplayMode] = useState<AnswerDisplayMode>("full");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [recoveryHandled, setRecoveryHandled] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState("");
  const dirty = JSON.stringify(draft) !== baseline || Boolean(note.trim());
  const hasNewerDraft = Boolean(storedDraft && (!answer || new Date(storedDraft.updatedAt).getTime() > new Date(answer.updatedAt).getTime()));

  const recoveryResolved = recoveryHandled || (storedDraft !== undefined && !hasNewerDraft);

  const discardDraft = useCallback(async () => {
    await db.answerDrafts.delete(draftId);
  }, [draftId]);
  useUnsavedChanges(`answer-${question.id}-${duration}`, `${duration} 秒回答`, dirty, discardDraft);

  useEffect(() => {
    if (!dirty || !recoveryResolved || storedDraft === undefined) return;
    const timer = window.setTimeout(async () => {
      const timestamp = new Date().toISOString();
      await db.answerDrafts.put({ id: draftId, questionId: question.id, duration, ...draft, note: note.trim() || undefined, updatedAt: timestamp });
      setDraftSavedAt(timestamp);
    }, 800);
    return () => window.clearTimeout(timer);
  }, [dirty, draft, draftId, duration, note, question.id, recoveryResolved, storedDraft]);

  const update = <K extends keyof DraftContent>(key: K, value: DraftContent[K]) => setDraft((current) => ({ ...current, [key]: value }));
  const updateThought = (index: number, value: string) => setDraft((current) => {
    const outlineZh = [...current.outlineZh];
    while (outlineZh.length < thoughtLabels.length) outlineZh.push("");
    outlineZh[index] = value;
    return { ...current, outlineZh };
  });

  const save = async (startPractice = false) => {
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
      await db.transaction("rw", [db.answers, db.answerVersions, db.answerDrafts], async () => {
        await db.answers.put(nextAnswer);
        await db.answerVersions.add(version);
        await db.answerDrafts.delete(draftId);
      });
      setBaseline(JSON.stringify(draft));
      setNote("");
      setDraftSavedAt("");
      addToast(`${duration} 秒回答已保存，并创建版本快照`);
      if (question.masteryStatus === "not_started") onDrafted();
      if (startPractice) router.push(`/practice?questionId=${encodeURIComponent(question.id)}&duration=${duration}`);
    } catch {
      addToast("回答保存失败，请稍后重试", "error");
    } finally {
      setSaving(false);
    }
  };

  const restore = (version: AnswerVersion) => {
    setDraft({ contentEn: version.contentEn, outlineZh: version.outlineZh, sectionPrompts: version.sectionPrompts, openingPrompts: version.openingPrompts, keywords: version.keywords });
    setHistoryOpen(false);
    addToast("旧版本已放回编辑区，保存后才会成为正式回答", "info");
  };

  const discardRecoveredDraft = async () => {
    await db.answerDrafts.delete(draftId);
    setRecoveryHandled(true);
  };

  return (
    <div className="answer-workspace simplified">
      <div className="answer-editor-column">
        <div className="answer-toolbar"><div><span className="duration-dot">{duration}s</span><strong>{duration} 秒版</strong><small>{duration === 30 ? "先说结论和最有力的证据" : duration === 60 ? "完整但克制，适合大多数首轮面试" : "补充行动细节与反思"}</small></div></div>

        <section className="basic-answer-section">
          <div className="editor-subheading"><span>基础模式</span><p>先把内容写清楚，再决定需要多少练习提示。</p></div>
          <fieldset className="thought-framework"><legend>中文回答思路</legend><p>每一格只写一个清晰要点，不必先翻译成英文。</p><div className="thought-grid">{thoughtLabels.map((label, index) => <label key={label}><span>{label}</span><Input value={draft.outlineZh[index] ?? ""} onChange={(event) => updateThought(index, event.target.value)} placeholder={index === 1 ? "选择或写下主要故事" : `写下${label}`} /></label>)}</div></fieldset>
          <Field label="英文正式回答" hint={<>约 {draft.contentEn.trim() ? draft.contentEn.trim().split(/\s+/).length : 0} 个单词</>}><Textarea className="english-answer-input" value={draft.contentEn} onChange={(event) => update("contentEn", event.target.value)} rows={12} placeholder="Write the answer you want to be able to say naturally. Keep it honest, specific, and conversational." /></Field>
          <div className="field"><span className="field-label"><span>英文关键词</span><span className="field-hint">拖动改变练习时的展示顺序</span></span><KeywordEditor value={draft.keywords} onChange={(value) => update("keywords", value)} /></div>
        </section>

        <details className="advanced-settings">
          <summary><span><strong>高级设置</strong><small>分段提示、首句、版本历史与六级提示预览</small></span><ChevronDown size={18} /></summary>
          <div className="advanced-settings-body">
            <div className="form-grid">
              <Field label="分段英文提纲" hint="L2 提示，每行一个段落"><Textarea value={draft.sectionPrompts.join("\n")} onChange={(event) => update("sectionPrompts", splitLines(event.target.value))} rows={7} placeholder="Point of view\nContext and role\nKey actions\nResult and reflection" /></Field>
              <Field label="每段首句" hint="L3 提示，每行一句"><Textarea value={draft.openingPrompts.join("\n")} onChange={(event) => update("openingPrompts", splitLines(event.target.value))} rows={7} placeholder="I would describe myself as...\nOne example is...\nWhat I learned was..." /></Field>
            </div>
            <Field label="本次保存备注（可选）"><Input value={note} onChange={(event) => setNote(event.target.value)} placeholder="例如：缩短开头，补充结果" /></Field>
            <div className="advanced-actions"><Button variant="secondary" onClick={() => setHistoryOpen(true)}><History size={16} />查看版本历史</Button></div>
            <div className="answer-preview-column inline-preview">
              <div className="preview-heading"><div><p className="eyebrow">六级提示预览</p><h3>逐步减少依赖</h3></div></div>
              <div className="segmented-control wrap">{displayModes.map((mode) => <button key={mode.value} className={displayMode === mode.value ? "active" : ""} onClick={() => setDisplayMode(mode.value)}>{mode.label}</button>)}</div>
              <div className="answer-preview-paper"><p className="preview-question">{question.questionEn}</p><Preview mode={displayMode} draft={draft} question={question} /></div>
              <div className="preview-tip"><Clock3 size={17} /><p><strong>目标 {duration} 秒</strong> 不必逐字背诵。能顺着结构，用自己的话说出来更重要。</p></div>
            </div>
          </div>
        </details>

        <div className="save-bar answer-sticky-actions">
          <span className={dirty ? "dirty" : "saved"}>{dirty ? draftSavedAt ? "草稿已自动保存，正式回答尚未更新" : "正在保存草稿…" : <><Check size={15} />当前正式回答已保存</>}</span>
          <div><Button variant="secondary" onClick={() => save(false)} disabled={saving || (!dirty && Boolean(answer))}><Save size={17} />{saving ? "正在保存…" : "保存回答"}</Button><Button onClick={() => save(true)} disabled={saving || !draft.contentEn.trim()}><Mic2 size={17} />保存并开始练习</Button></div>
        </div>
      </div>

      <Modal open={historyOpen} onClose={() => setHistoryOpen(false)} title={`${duration} 秒版 · 修改历史`} description="恢复会先把旧内容放回编辑区，不会立刻覆盖当前正式回答。"><VersionHistory answer={answer} onRestore={restore} /></Modal>
      <ConfirmDialog open={Boolean(hasNewerDraft && !recoveryResolved)} onClose={discardRecoveredDraft} onConfirm={() => { if (storedDraft) { setDraft(contentFromDraft(storedDraft)); setNote(storedDraft.note ?? ""); } setRecoveryHandled(true); }} title="发现一份较新的自动草稿" description="这份草稿比当前正式回答更新。要继续编辑草稿，还是放弃草稿并使用正式回答？" cancelLabel="放弃草稿" confirmLabel="恢复草稿" tone="primary" />
    </div>
  );
}

export function AnswerEditor({ question, onDrafted }: { question: Question; onDrafted: () => void }) {
  const [duration, setDuration] = useState<DurationType>(question.targetDuration);
  const answers = useLiveQuery(() => db.answers.where("questionId").equals(question.id).toArray(), [question.id]);
  const activeAnswer = useMemo(() => answers?.find((answer) => answer.duration === duration), [answers, duration]);
  return (
    <section className="answer-section">
      <div className="answer-section-heading"><div><p className="eyebrow">英文回答版本</p><h2>同一个答案，准备三种长度</h2><p>30、60、90 秒是独立正式版本；只有主动保存才会创建历史快照。</p></div><div className="duration-tabs" role="tablist" aria-label="回答时长版本">{([30, 60, 90] as DurationType[]).map((value) => <button key={value} role="tab" aria-selected={duration === value} className={duration === value ? "active" : ""} onClick={() => setDuration(value)}>{value} 秒{answers?.some((answer) => answer.duration === value && answer.contentEn.trim()) && <Check size={14} />}</button>)}</div></div>
      <DurationEditor key={`${question.id}-${duration}-${activeAnswer?.id ?? "new"}`} question={question} duration={duration} answer={activeAnswer} onDrafted={onDrafted} />
    </section>
  );
}
