"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ChevronRight, Save } from "lucide-react";
import { db } from "@/lib/db";
import { QUESTION_CATEGORY_LABELS, SELF_ASSESSMENT_TAGS } from "@/lib/constants";
import type { MockInterviewSession, PracticeSession, Question } from "@/lib/types";
import { createId } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import { AudioRecorder } from "@/components/practice/audio-recorder";
import { Button } from "@/components/ui/button";

export function MockInterviewRunner({ session, questions }: { session: MockInterviewSession; questions: Question[] }) {
  const router = useRouter();
  const addToast = useAppStore((state) => state.addToast);
  const [index, setIndex] = useState(Math.min(session.practiceSessionIds.length, questions.length - 1));
  const [phase, setPhase] = useState<"prepare" | "answer">("prepare");
  const [countdown, setCountdown] = useState(session.preparationSeconds);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [mimeType, setMimeType] = useState("");
  const [duration, setDuration] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [persisted, setPersisted] = useState(false);
  const [recorderKey, setRecorderKey] = useState(0);
  const current = questions[index];
  const autoNext = typeof window !== "undefined" && (sessionStorage.getItem(`youhuakeshuo-mock-autonext-${session.id}`) === "1" || sessionStorage.getItem(`speakbase-mock-autonext-${session.id}`) === "1");

  useEffect(() => {
    if (phase !== "prepare") return;
    if (countdown <= 0) return;
    const timer = window.setTimeout(() => setCountdown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown, phase]);

  if (!current) return <p className="inline-error">本场模拟中的题目已被删除，无法继续。你仍可以在结果页查看已保存的录音。</p>;

  const nextQuestion = () => {
    const nextIndex = index + 1;
    if (nextIndex >= questions.length) {
      router.push(`/mock-interview/result?sessionId=${encodeURIComponent(session.id)}`);
      return;
    }
    setIndex(nextIndex);
    setPhase("prepare");
    setCountdown(session.preparationSeconds);
    setAudioBlob(null);
    setTags([]);
    setPersisted(false);
    setRecorderKey((value) => value + 1);
  };

  const save = async () => {
    if (!audioBlob) return;
    const timestamp = new Date().toISOString();
    const practice: PracticeSession = {
      id: createId("practice"),
      questionId: current.id,
      durationType: session.answerLimitSeconds,
      hintLevel: 6,
      preparationSeconds: session.preparationSeconds,
      actualDurationSeconds: duration,
      audioBlob,
      audioMimeType: mimeType || audioBlob.type || "audio/webm",
      selfAssessmentTags: tags,
      isBestRecording: false,
      createdAt: timestamp,
    };
    const isLast = index >= questions.length - 1;
    try {
      await db.transaction("rw", [db.practiceSessions, db.mockInterviewSessions, db.questions], async () => {
        await db.practiceSessions.add(practice);
        await db.questions.update(current.id, { practiceCount: current.practiceCount + 1, lastPracticedAt: timestamp, updatedAt: timestamp });
        await db.mockInterviewSessions.update(session.id, { practiceSessionIds: [...session.practiceSessionIds, practice.id], completedAt: isLast ? timestamp : undefined });
      });
      session.practiceSessionIds.push(practice.id);
      setPersisted(true);
      addToast(`第 ${index + 1} 题录音已保存`);
      if (isLast) router.push(`/mock-interview/result?sessionId=${encodeURIComponent(session.id)}`);
      else if (autoNext) window.setTimeout(nextQuestion, 400);
    } catch {
      addToast("这题的录音保存失败，请不要刷新并再次尝试", "error");
    }
  };

  return (
    <div className="mock-runner">
      <div className="mock-progress"><div className="mock-progress-copy"><span>第 {index + 1} / {questions.length} 题</span><small>仅展示题目 · 回答上限 {session.answerLimitSeconds} 秒</small></div><div className="progress-track"><span style={{ width: `${((index + 1) / questions.length) * 100}%` }} /></div></div>
      <section className="mock-question-card"><span>{QUESTION_CATEGORY_LABELS[current.category]}</span><h1>{current.questionEn}</h1><p>{current.questionZh}</p></section>
      {phase === "prepare" ? (
        <section className="mock-countdown"><p>准备时间</p><strong>{countdown}</strong><span>{countdown > 0 ? "先想结构，再想例子" : "准备结束，可以开始回答"}</span><Button size="lg" onClick={() => setPhase("answer")}>{countdown > 0 ? "提前开始回答" : "开始录音"}</Button></section>
      ) : (
        <section className="mock-recorder">
          <AudioRecorder key={recorderKey} limitSeconds={session.answerLimitSeconds} showTimer isPersisted={persisted} onReady={(blob, type, seconds) => { setAudioBlob(blob); setMimeType(type); setDuration(seconds); setPersisted(false); }} />
          {audioBlob && <div className="assessment-panel compact-panel"><div><p className="eyebrow">快速自评</p><h2>为这题留一个复盘线索</h2></div><div className="assessment-options">{SELF_ASSESSMENT_TAGS.map((tag) => <button key={tag} className={tags.includes(tag) ? "selected" : ""} onClick={() => setTags((currentTags) => currentTags.includes(tag) ? currentTags.filter((item) => item !== tag) : [...currentTags, tag])}>{tags.includes(tag) && <CheckCircle2 size={14} />}{tag}</button>)}</div><div className="assessment-actions"><Button onClick={save} disabled={persisted}><Save size={17} />{persisted ? "已保存" : index === questions.length - 1 ? "保存并完成模拟" : "保存本题"}</Button>{persisted && !autoNext && index < questions.length - 1 && <Button variant="secondary" onClick={nextQuestion}>下一题<ChevronRight size={17} /></Button>}</div></div>}
        </section>
      )}
    </div>
  );
}
