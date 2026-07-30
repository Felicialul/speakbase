"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, CheckCircle2, ChevronDown, GitCompareArrows, RotateCcw, Save } from "lucide-react";
import { db } from "@/lib/db";
import { MASTERY_LABELS, MASTERY_ORDER, QUESTION_CATEGORY_LABELS, SELF_ASSESSMENT_TAGS } from "@/lib/constants";
import type { DurationType, HintLevel, MasteryStatus, PracticeSession, Question } from "@/lib/types";
import { createId } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import { AudioRecorder } from "@/components/practice/audio-recorder";
import { HintContent } from "@/components/practice/hint-content";
import { PracticeHistory } from "@/components/practice/practice-history";
import { PracticeHub } from "@/components/practice/practice-hub";
import { PracticeSetup, type PracticeOptions } from "@/components/practice/practice-setup";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { MasteryBadge } from "@/components/ui/mastery-badge";

type PracticePhase = "setup" | "preparing" | "recording";
interface MasterySuggestion { status: MasteryStatus; reason: string }

function getMasterySuggestion({ question, session, previous }: { question: Question; session: PracticeSession; previous: PracticeSession[] }): MasterySuggestion | null {
  if (session.actualDurationSeconds < 10) return null;
  const totalCount = previous.length + 1;
  const targetRatio = session.actualDurationSeconds / session.durationType;
  const percent = Math.round(targetRatio * 100);
  const tags = new Set(session.selfAssessmentTags);
  const lowHintCount = previous.filter((item) => item.hintLevel >= 5).length + (session.hintLevel >= 5 ? 1 : 0);

  if (!session.isFreePractice
    && session.hintLevel >= 5
    && targetRatio >= 0.7
    && totalCount >= 3
    && lowHintCount >= 2
    && !["不知道说什么", "忘记结构", "时间控制不好"].some((tag) => tags.has(tag))) {
    return { status: "mastered", reason: `你已完成 ${totalCount} 次同题练习，其中 ${lowHintCount} 次只看中文结构或题目；本次时长达到目标的 ${percent}%。` };
  }

  if ((session.hintLevel === 3 || session.hintLevel === 4)
    && targetRatio >= 0.6
    && totalCount >= 2
    && !["不知道说什么", "忘记结构"].some((tag) => tags.has(tag))) {
    return { status: "confident", reason: `你已完成 ${totalCount} 次同题练习，本次只使用${session.hintLevel === 4 ? "英文关键词" : "每段首句"}，时长达到目标的 ${percent}%。` };
  }

  if (MASTERY_ORDER.indexOf(question.masteryStatus) < MASTERY_ORDER.indexOf("practicing")) {
    return { status: "practicing", reason: `这段有效录音为 ${session.actualDurationSeconds} 秒，已经留下了可继续复盘的完整练习记录。` };
  }
  return null;
}

function PracticeContent() {
  const searchParams = useSearchParams();
  const questionId = searchParams.get("questionId") ?? "";
  const freeMode = searchParams.get("mode") === "free";
  const quickStart = searchParams.get("quick") === "1";
  const requestedDuration = Number(searchParams.get("duration"));
  const initialDuration = ([30, 60, 90] as number[]).includes(requestedDuration) ? requestedDuration as DurationType : undefined;
  const addToast = useAppStore((state) => state.addToast);
  const data = useLiveQuery(async () => ({ question: questionId ? await db.questions.get(questionId) : undefined, answers: questionId ? await db.answers.where("questionId").equals(questionId).toArray() : [] }), [questionId]);
  const [phase, setPhase] = useState<PracticePhase>(quickStart ? "recording" : "setup");
  const [optionOverrides, setOptionOverrides] = useState<Partial<PracticeOptions>>({ duration: initialDuration, hintLevel: freeMode ? 5 : 1, preparationSeconds: 15, showTimer: true });
  const [countdown, setCountdown] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [mimeType, setMimeType] = useState("");
  const [actualDuration, setActualDuration] = useState(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [isBest, setIsBest] = useState(false);
  const [persisted, setPersisted] = useState(false);
  const [suggestion, setSuggestion] = useState<MasterySuggestion | null>(null);
  const [recorderKey, setRecorderKey] = useState(0);

  const question = data?.question;
  const options: PracticeOptions = { duration: initialDuration ?? question?.targetDuration ?? 60, hintLevel: freeMode ? 5 : 1, preparationSeconds: 15, showTimer: true, ...optionOverrides };
  const answer = useMemo(() => data?.answers.find((item) => item.duration === options.duration), [data?.answers, options.duration]);
  const disabledReasons = useMemo<Partial<Record<HintLevel, string>>>(() => ({
    1: freeMode || !answer?.contentEn.trim() ? "尚未准备完整英文回答" : undefined,
    2: freeMode || !answer?.sectionPrompts.some(Boolean) ? "尚未填写分段英文提纲" : undefined,
    3: freeMode || !answer?.openingPrompts.some(Boolean) ? "尚未填写每段首句" : undefined,
    4: freeMode || !answer?.keywords.some(Boolean) ? "尚未填写英文关键词" : undefined,
    5: freeMode ? (question?.recommendedStructure.some(Boolean) ? undefined : "尚未填写基础结构") : (!answer?.outlineZh.some(Boolean) ? "尚未填写中文回答思路" : undefined),
  }), [answer, freeMode, question?.recommendedStructure]);

  const effectiveHintLevel = disabledReasons[options.hintLevel] ? (([1, 2, 3, 4, 5, 6] as HintLevel[]).find((level) => !disabledReasons[level]) ?? 6) : options.hintLevel;
  const resolvedOptions: PracticeOptions = { ...options, hintLevel: effectiveHintLevel };

  useEffect(() => {
    if (phase !== "preparing") return;
    const timer = window.setTimeout(() => {
      if (countdown <= 1) { setCountdown(0); setPhase("recording"); }
      else setCountdown(countdown - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [countdown, phase]);

  if (!questionId) return <PracticeHub />;
  if (data === undefined) return <div className="content-loading">正在准备录音练习…</div>;
  if (!question) return <EmptyState title="找不到这道问题" description="问题可能已被删除。你可以回到素材库选择其他题目。" action={<Link href="/library?tab=questions" className="button button-primary button-md">返回素材库</Link>} />;

  const startPractice = () => { setPersisted(false); setAudioBlob(null); setSelectedTags([]); setSuggestion(null); setCountdown(resolvedOptions.preparationSeconds); setPhase(resolvedOptions.preparationSeconds > 0 ? "preparing" : "recording"); };
  const onRecordingReady = (blob: Blob | null, nextMimeType: string, duration: number) => { setAudioBlob(blob); setMimeType(nextMimeType); setActualDuration(duration); setPersisted(false); };
  const toggleTag = (tag: string) => setSelectedTags((current) => current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]);

  const savePractice = async () => {
    if (!audioBlob) return;
    const timestamp = new Date().toISOString();
    const session: PracticeSession = { id: createId("practice"), questionId: question.id, answerId: freeMode ? undefined : answer?.id, durationType: resolvedOptions.duration, hintLevel: resolvedOptions.hintLevel, preparationSeconds: resolvedOptions.preparationSeconds, actualDurationSeconds: actualDuration, audioBlob, audioMimeType: mimeType || audioBlob.type || "audio/webm", selfAssessmentTags: selectedTags, isBestRecording: isBest, isFreePractice: freeMode, createdAt: timestamp };
    try {
      const previous = await db.practiceSessions.where("questionId").equals(question.id).toArray();
      await db.transaction("rw", [db.practiceSessions, db.questions], async () => {
        if (isBest) for (const item of previous) await db.practiceSessions.update(item.id, { isBestRecording: false });
        await db.practiceSessions.add(session);
        await db.questions.update(question.id, { lastPracticedAt: timestamp, practiceCount: question.practiceCount + 1, updatedAt: timestamp });
      });
      setPersisted(true);
      addToast("本次练习和录音已保存到浏览器");
      const nextSuggestion = getMasterySuggestion({ question, session, previous });
      if (nextSuggestion && MASTERY_ORDER.indexOf(nextSuggestion.status) > MASTERY_ORDER.indexOf(question.masteryStatus)) setSuggestion(nextSuggestion);
    } catch {
      addToast("录音保存失败。请先不要刷新页面，再尝试一次。", "error");
    }
  };

  const newTake = () => { setAudioBlob(null); setPersisted(false); setSelectedTags([]); setIsBest(false); setRecorderKey((value) => value + 1); };

  return <div className="page-stack practice-page">
    <Link href="/practice" className="back-link"><ArrowLeft size={16} />返回练习首页</Link>
    <header className="practice-header"><div className="card-meta"><span>{QUESTION_CATEGORY_LABELS[question.category]}</span><MasteryBadge status={question.masteryStatus} />{freeMode && <span className="free-mode-label">自由回答</span>}</div><h1>{question.questionEn}</h1><p>{question.questionZh}</p></header>
    {freeMode && <div className="free-practice-banner"><strong>先记录你现在能说出的内容</strong><span>这里不会展示空白答案，也不会仅凭这次自由回答建议你“已脱稿”。</span></div>}
    {phase === "setup" && <PracticeSetup value={resolvedOptions} onChange={setOptionOverrides} onStart={startPractice} disabledReasons={disabledReasons} freeMode={freeMode} />}
    {phase === "preparing" && <section className="countdown-panel"><span>准备时间</span><strong>{countdown}</strong><p>先想主线，不要在脑中逐字写稿。</p><Button variant="ghost" onClick={() => setPhase("recording")}>跳过准备</Button></section>}
    {phase === "recording" && <div className="practice-layout">
      <details className="practice-prompt-panel practice-prompt-collapse" open><summary><span>{resolvedOptions.duration} 秒版 · 练习提示</span><ChevronDown size={18} /></summary><div className="practice-toolbar"><span>{freeMode ? "自由回答模式" : `L${resolvedOptions.hintLevel}`}</span><button onClick={() => setPhase("setup")}>调整设置</button></div><HintContent question={question} answer={answer} hintLevel={resolvedOptions.hintLevel} freeMode={freeMode} /></details>
      <section className="practice-recorder-column"><AudioRecorder key={recorderKey} limitSeconds={resolvedOptions.showTimer ? resolvedOptions.duration : undefined} showTimer={resolvedOptions.showTimer} isPersisted={persisted} onReady={onRecordingReady} />
        {audioBlob && <div className="assessment-panel"><div><p className="eyebrow">本次自评</p><h2>刚才哪里最需要改善？</h2><p>可多选。它们用于你自己回看，不会生成虚假的自动评分。</p></div><div className="assessment-options">{SELF_ASSESSMENT_TAGS.map((tag) => <button key={tag} className={selectedTags.includes(tag) ? "selected" : ""} onClick={() => toggleTag(tag)} aria-pressed={selectedTags.includes(tag)}>{selectedTags.includes(tag) && <CheckCircle2 size={15} />}{tag}</button>)}</div><label className="check-row compact"><input type="checkbox" checked={isBest} onChange={(event) => setIsBest(event.target.checked)} /><span><strong>把这次标记为当前最佳录音</strong><small>同一道题只保留一条当前最佳，你之后可以更改。</small></span></label><div className="assessment-actions"><Button variant="secondary" onClick={newTake}>重新录一遍</Button><Button onClick={savePractice} disabled={persisted}><Save size={17} />{persisted ? "已保存" : "保存本次练习"}</Button></div>{persisted && <div className="post-save-actions"><Button variant="secondary" onClick={newTake}><RotateCcw size={16} />再录一次</Button><a href="#recording-comparison" className="button button-secondary button-md"><GitCompareArrows size={16} />对比录音</a></div>}</div>}
      </section>
    </div>}
    <section className="section-block" id="recording-comparison"><div className="section-heading"><div><p className="eyebrow">录音历史</p><h2>听见自己真正的变化</h2></div><Link href={`/questions/detail?id=${encodeURIComponent(question.id)}`}>修改回答</Link></div><PracticeHistory questionId={question.id} /></section>
    <ConfirmDialog open={Boolean(suggestion)} onClose={() => setSuggestion(null)} onConfirm={async () => { if (!suggestion) return; await db.questions.update(question.id, { masteryStatus: suggestion.status, updatedAt: new Date().toISOString() }); addToast(`熟练度已更新为“${MASTERY_LABELS[suggestion.status]}”`); setSuggestion(null); }} title={`是否更新为“${suggestion ? MASTERY_LABELS[suggestion.status] : ""}”？`} description={suggestion?.reason ?? ""} confirmLabel="更新熟练度" tone="primary" />
  </div>;
}

export default function PracticePage() {
  return <Suspense fallback={<div className="content-loading">正在准备录音练习…</div>}><PracticeContent /></Suspense>;
}
