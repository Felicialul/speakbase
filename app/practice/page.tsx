"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, CheckCircle2, Edit3, Save } from "lucide-react";
import { db } from "@/lib/db";
import { MASTERY_LABELS, MASTERY_ORDER, QUESTION_CATEGORY_LABELS, SELF_ASSESSMENT_TAGS } from "@/lib/constants";
import type { MasteryStatus, PracticeSession } from "@/lib/types";
import { createId } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import { AudioRecorder } from "@/components/practice/audio-recorder";
import { HintContent } from "@/components/practice/hint-content";
import { PracticeHistory } from "@/components/practice/practice-history";
import { PracticeSetup, type PracticeOptions } from "@/components/practice/practice-setup";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { MasteryBadge } from "@/components/ui/mastery-badge";

type PracticePhase = "setup" | "preparing" | "recording";

function PracticeContent() {
  const searchParams = useSearchParams();
  const questionId = searchParams.get("questionId") ?? "";
  const addToast = useAppStore((state) => state.addToast);
  const data = useLiveQuery(async () => ({ question: questionId ? await db.questions.get(questionId) : undefined, answers: questionId ? await db.answers.where("questionId").equals(questionId).toArray() : [] }), [questionId]);
  const [phase, setPhase] = useState<PracticePhase>("setup");
  const [optionOverrides, setOptionOverrides] = useState<Partial<PracticeOptions>>({ hintLevel: 1, preparationSeconds: 15, showTimer: true });
  const [countdown, setCountdown] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [mimeType, setMimeType] = useState("");
  const [actualDuration, setActualDuration] = useState(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [isBest, setIsBest] = useState(false);
  const [persisted, setPersisted] = useState(false);
  const [suggestedStatus, setSuggestedStatus] = useState<MasteryStatus | null>(null);
  const [recorderKey, setRecorderKey] = useState(0);

  const question = data?.question;
  const options: PracticeOptions = {
    duration: question?.targetDuration ?? 60,
    hintLevel: 1,
    preparationSeconds: 15,
    showTimer: true,
    ...optionOverrides,
  };

  useEffect(() => {
    if (phase !== "preparing") return;
    const timer = window.setTimeout(() => {
      if (countdown <= 1) {
        setCountdown(0);
        setPhase("recording");
      } else {
        setCountdown(countdown - 1);
      }
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [countdown, phase]);

  const answer = useMemo(() => data?.answers.find((item) => item.duration === options.duration), [data?.answers, options.duration]);

  if (data === undefined) return <div className="content-loading">正在准备录音练习…</div>;
  if (!question) return <EmptyState title="找不到这道问题" description="问题可能已被删除。你可以回到问题库选择其他题目。" action={<Link href="/questions" className="button button-primary button-md">返回问题库</Link>} />;

  const startPractice = () => {
    setPersisted(false);
    setAudioBlob(null);
    setSelectedTags([]);
    setCountdown(options.preparationSeconds);
    setPhase(options.preparationSeconds > 0 ? "preparing" : "recording");
  };

  const onRecordingReady = (blob: Blob | null, nextMimeType: string, duration: number) => {
    setAudioBlob(blob);
    setMimeType(nextMimeType);
    setActualDuration(duration);
    setPersisted(false);
  };

  const toggleTag = (tag: string) => setSelectedTags((current) => current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]);

  const savePractice = async () => {
    if (!audioBlob) return;
    const timestamp = new Date().toISOString();
    const session: PracticeSession = {
      id: createId("practice"),
      questionId: question.id,
      answerId: answer?.id,
      durationType: options.duration,
      hintLevel: options.hintLevel,
      preparationSeconds: options.preparationSeconds,
      actualDurationSeconds: actualDuration,
      audioBlob,
      audioMimeType: mimeType || audioBlob.type || "audio/webm",
      selfAssessmentTags: selectedTags,
      isBestRecording: isBest,
      createdAt: timestamp,
    };
    try {
      await db.transaction("rw", [db.practiceSessions, db.questions], async () => {
        if (isBest) {
          const previous = await db.practiceSessions.where("questionId").equals(question.id).toArray();
          for (const item of previous) await db.practiceSessions.update(item.id, { isBestRecording: false });
        }
        await db.practiceSessions.add(session);
        await db.questions.update(question.id, { lastPracticedAt: timestamp, practiceCount: question.practiceCount + 1, updatedAt: timestamp });
      });
      setPersisted(true);
      addToast("本次练习和录音已保存到浏览器");
      const suggestion: MasteryStatus = options.hintLevel <= 2 ? "practicing" : options.hintLevel <= 4 ? "confident" : "mastered";
      if (MASTERY_ORDER.indexOf(suggestion) > MASTERY_ORDER.indexOf(question.masteryStatus)) setSuggestedStatus(suggestion);
    } catch {
      addToast("录音保存失败。请先不要刷新页面，再尝试一次。", "error");
    }
  };

  const newTake = () => {
    setAudioBlob(null);
    setPersisted(false);
    setSelectedTags([]);
    setRecorderKey((value) => value + 1);
  };

  return (
    <div className="page-stack practice-page">
      <Link href={`/questions/detail?id=${encodeURIComponent(question.id)}`} className="back-link"><ArrowLeft size={16} />返回回答编辑</Link>
      <header className="practice-header"><div className="card-meta"><span>{QUESTION_CATEGORY_LABELS[question.category]}</span><MasteryBadge status={question.masteryStatus} /></div><h1>{question.questionEn}</h1><p>{question.questionZh}</p></header>
      {phase === "setup" && <PracticeSetup value={options} onChange={setOptionOverrides} onStart={startPractice} />}
      {phase === "preparing" && (
        <section className="countdown-panel"><span>准备时间</span><strong>{countdown}</strong><p>先想主线，不要在脑中逐字写稿。</p><Button variant="ghost" onClick={() => setPhase("recording")}>跳过准备</Button></section>
      )}
      {phase === "recording" && (
        <div className="practice-layout">
          <section className="practice-prompt-panel"><div className="practice-toolbar"><span>{options.duration} 秒版</span><button onClick={() => setPhase("setup")}>调整设置</button></div><HintContent question={question} answer={answer} hintLevel={options.hintLevel} /></section>
          <section className="practice-recorder-column">
            <AudioRecorder key={recorderKey} limitSeconds={options.showTimer ? options.duration : undefined} showTimer={options.showTimer} isPersisted={persisted} onReady={onRecordingReady} />
            {audioBlob && (
              <div className="assessment-panel">
                <div><p className="eyebrow">本次自评</p><h2>刚才哪里最需要改善？</h2><p>可多选。它们用于你自己回看，不会生成虚假的自动评分。</p></div>
                <div className="assessment-options">{SELF_ASSESSMENT_TAGS.map((tag) => <button key={tag} className={selectedTags.includes(tag) ? "selected" : ""} onClick={() => toggleTag(tag)} aria-pressed={selectedTags.includes(tag)}>{selectedTags.includes(tag) && <CheckCircle2 size={15} />}{tag}</button>)}</div>
                <label className="check-row compact"><input type="checkbox" checked={isBest} onChange={(event) => setIsBest(event.target.checked)} /><span><strong>把这次标记为当前最佳录音</strong><small>同一道题只保留一条当前最佳，你之后可以更改。</small></span></label>
                <div className="assessment-actions"><Button variant="secondary" onClick={newTake}>重新录一遍</Button><Button onClick={savePractice} disabled={persisted}><Save size={17} />{persisted ? "已保存" : "保存本次练习"}</Button></div>
              </div>
            )}
          </section>
        </div>
      )}
      <section className="section-block"><div className="section-heading"><div><p className="eyebrow">录音历史</p><h2>听见自己真正的变化</h2></div><Link href={`/questions/detail?id=${encodeURIComponent(question.id)}`}><Edit3 size={15} />修改回答</Link></div><PracticeHistory questionId={question.id} /></section>
      <ConfirmDialog open={Boolean(suggestedStatus)} onClose={() => setSuggestedStatus(null)} onConfirm={async () => { if (!suggestedStatus) return; await db.questions.update(question.id, { masteryStatus: suggestedStatus, updatedAt: new Date().toISOString() }); addToast(`熟练度已更新为“${MASTERY_LABELS[suggestedStatus]}”`); setSuggestedStatus(null); }} title={suggestedStatus === "mastered" ? "你刚刚在很少提示下完成了回答" : "这次练习比当前熟练度更进一步"} description={`是否将熟练度更新为“${suggestedStatus ? MASTERY_LABELS[suggestedStatus] : ""}”？系统只提供建议，是否更新由你决定。`} confirmLabel="更新熟练度" tone="primary" />
    </div>
  );
}

export default function PracticePage() {
  return <Suspense fallback={<div className="content-loading">正在准备录音练习…</div>}><PracticeContent /></Suspense>;
}
