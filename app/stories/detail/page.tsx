"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { StoryForm } from "@/components/stories/story-form";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";

function StoryDetailContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id") ?? "";
  const story = useLiveQuery(() => id ? db.stories.get(id) : undefined, [id]);
  if (story === undefined) return <div className="content-loading">正在读取故事…</div>;
  if (!story) return <EmptyState title="这段故事不存在" description="它可能已经被删除，回到素材库查看其他内容。" action={<Link href="/library?tab=stories" className="button button-primary button-md">返回素材库</Link>} />;
  return <div className="page-stack narrow-page"><Link href="/library?tab=stories" className="back-link"><ArrowLeft size={16} />返回素材库</Link><PageHeader eyebrow={story.isExample ? "示例故事" : "编辑故事"} title={story.title} description="保持事实准确，必要时对公司、客户和数据做匿名化处理。" /><StoryForm initialStory={story} /></div>;
}

export default function StoryDetailPage() {
  return <Suspense fallback={<div className="content-loading">正在读取故事…</div>}><StoryDetailContent /></Suspense>;
}
