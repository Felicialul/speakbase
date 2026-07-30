"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowRight, BookOpenText, History, Library, Mic2, Plus, Shuffle } from "lucide-react";
import { db } from "@/lib/db";
import { APP_CONFIG } from "@/lib/app-config";
import { MASTERY_ORDER, HINT_LABELS } from "@/lib/constants";
import type { PracticeSession, Question } from "@/lib/types";
import { formatDate, formatDuration } from "@/lib/utils";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { QuestionCard } from "@/components/questions/question-card";

function getRecommendations(questions: Question[], answeredQuestionIds: Set<string>, referenceTime: number) {
  const selected: Question[] = [];
  const add = (question?: Question) => {
    if (question && !selected.some((item) => item.id === question.id)) selected.push(question);
  };
  add(questions.find((question) => question.isFavorite && question.masteryStatus === "not_started"));
  add(questions.find((question) => answeredQuestionIds.has(question.id) && MASTERY_ORDER.indexOf(question.masteryStatus) <= 2));
  const sevenDaysAgo = referenceTime - 7 * 24 * 60 * 60 * 1000;
  add(questions.find((question) => question.lastPracticedAt && new Date(question.lastPracticedAt).getTime() < sevenDaysAgo));
  [...questions].sort((a, b) => a.practiceCount - b.practiceCount).forEach(add);
  return selected.slice(0, 3);
}

export function Dashboard() {
  const data = useLiveQuery(async () => {
    const [questions, answers, stories, sessions, settings] = await Promise.all([
      db.questions.toArray(),
      db.answers.toArray(),
      db.stories.toArray(),
      db.practiceSessions.orderBy("createdAt").reverse().toArray(),
      db.settings.get("default"),
    ]);
    return { questions, answers, stories, sessions, settings, loadedAt: Date.now() };
  });

  if (!data) return <div className="content-loading">正在整理今天的练习…</div>;

  const answeredIds = new Set(data.answers.filter((answer) => answer.contentEn.trim()).map((answer) => answer.questionId));
  const recommendations = getRecommendations(data.questions, answeredIds, data.loadedAt);
  const questionMap = new Map(data.questions.map((question) => [question.id, question]));
  const weekStart = data.loadedAt - 7 * 24 * 60 * 60 * 1000;
  const stats = [
    ["总问题", data.questions.length],
    ["已有回答", answeredIds.size],
    ["已脱稿", data.questions.filter((question) => question.masteryStatus === "mastered").length],
    ["总录音", data.sessions.length],
    ["本周练习", data.sessions.filter((session) => new Date(session.createdAt).getTime() >= weekStart).length],
    ["个人故事", data.stories.filter((story) => !story.isExample).length],
  ];
  const lastSession = data.sessions[0];
  const lastQuestion = lastSession ? questionMap.get(lastSession.questionId) : undefined;

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="今日工作台"
        title={data.settings?.displayName ? `${data.settings.displayName}，今天想练什么？` : "今天，练一段真正属于你的回答"}
        description={APP_CONFIG.tagline}
        actions={<Link href="/questions/new" className="button button-primary button-md"><Plus size={17} />新建问题</Link>}
      />

      {lastQuestion && <section className="home-continue-card"><div><span><History size={17} />继续上一次练习</span><h2>{lastQuestion.questionEn}</h2><p>{lastQuestion.questionZh}</p></div><Link className="button button-primary button-lg" href={`/practice?questionId=${encodeURIComponent(lastQuestion.id)}&duration=${lastSession.durationType}&quick=1`}><Mic2 size={18} />继续练习</Link></section>}

      <section className="dashboard-hero">
        <div>
          <p className="eyebrow light">连续积累，比临时背诵更可靠</p>
          <h2>{APP_CONFIG.slogan}</h2>
          <p>{APP_CONFIG.tagline}</p>
        </div>
        <div className="hero-goal"><span>今日建议</span><strong>{Math.max(1, data.settings?.dailyPracticeGoal ?? 1)} 题</strong><small>从低提示练起</small></div>
      </section>

      <section className="section-block">
        <div className="section-heading"><div><p className="eyebrow">今日练习</p><h2>从这几道开始</h2></div><Link href="/practice">查看全部 <ArrowRight size={15} /></Link></div>
        {recommendations.length ? (
          <div className="card-grid three">
            {recommendations.map((question) => <QuestionCard key={question.id} question={question} hasAnswer={answeredIds.has(question.id)} compact />)}
          </div>
        ) : (
          <EmptyState title="从一道高频问题开始" description="建立你的第一份英文回答，之后这里会自动推荐练习内容。" action={<Link className="button button-primary button-md" href="/questions/new">新建问题</Link>} />
        )}
      </section>

      <section className="section-block">
        <div className="section-heading"><div><p className="eyebrow">学习进度</p><h2>你的材料正在变厚</h2></div></div>
        <div className="progress-grid">
          {stats.map(([label, value]) => <article key={label} className="progress-card"><strong>{value}</strong><span>{label}</span></article>)}
        </div>
      </section>

      <div className="dashboard-columns">
        <section className="section-block recent-panel">
          <div className="section-heading"><div><p className="eyebrow">最近练习</p><h2>刚刚留下的声音</h2></div></div>
          {data.sessions.length ? (
            <div className="recent-list">
              {data.sessions.slice(0, 5).map((session: PracticeSession) => {
                const question = questionMap.get(session.questionId);
                return (
                  <Link href={question ? `/practice?questionId=${encodeURIComponent(question.id)}` : "/questions"} key={session.id} className="recent-row">
                    <span className="recent-icon"><Mic2 size={17} /></span>
                    <span className="recent-main"><strong>{question?.questionEn ?? "题目已删除"}</strong><small>{formatDate(session.createdAt)} · {session.durationType} 秒版 · {HINT_LABELS[session.hintLevel]}</small></span>
                    <span className="recent-duration">{formatDuration(session.actualDurationSeconds)}{session.isBestRecording && <em>最佳</em>}</span>
                  </Link>
                );
              })}
            </div>
          ) : <EmptyState title="还没有练习记录" description="完成第一次录音后，你可以在这里看到练习轨迹。" />}
        </section>

        <section className="section-block quick-panel">
          <div className="section-heading"><div><p className="eyebrow">快速操作</p><h2>继续丰富素材库</h2></div></div>
          <div className="quick-actions">
            <Link href="/questions/new"><span><BookOpenText size={19} /></span><strong>新建问题</strong><small>加入你遇到的新题</small></Link>
            <Link href="/stories/new"><span><Library size={19} /></span><strong>新建故事</strong><small>整理一段真实经历</small></Link>
            <Link href="/practice"><span><Shuffle size={19} /></span><strong>随机练习</strong><small>现在就开口说一遍</small></Link>
            <Link href="/mock-interview"><span><Mic2 size={19} /></span><strong>模拟面试</strong><small>连续完成一组题目</small></Link>
          </div>
        </section>
      </div>
    </div>
  );
}
