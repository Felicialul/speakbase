"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { QuestionLibrary } from "@/components/library/question-library";
import { StoryLibrary } from "@/components/library/story-library";
import { PageHeader } from "@/components/ui/page-header";

function LibraryContent() {
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab") === "stories" ? "stories" : "questions";
  return <div className="page-stack library-page"><PageHeader eyebrow="素材库" title="你的经历和问题，都在这里" description="问题决定练什么，故事决定你能说出什么。" /><nav className="library-tabs" aria-label="素材类型"><Link href="/library?tab=questions" className={tab === "questions" ? "active" : ""}>面试问题</Link><Link href="/library?tab=stories" className={tab === "stories" ? "active" : ""}>个人故事</Link></nav>{tab === "questions" ? <QuestionLibrary embedded /> : <StoryLibrary embedded />}</div>;
}

export default function LibraryPage() {
  return <Suspense fallback={<div className="content-loading">正在打开素材库…</div>}><LibraryContent /></Suspense>;
}
