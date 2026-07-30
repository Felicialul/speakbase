"use client";

import { useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { Plus, Search } from "lucide-react";
import { db } from "@/lib/db";
import { STORY_CATEGORY_LABELS } from "@/lib/constants";
import type { Story, StoryCategory } from "@/lib/types";
import { useAppStore } from "@/lib/store";
import { StoryCard } from "@/components/stories/story-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";

export function StoryLibrary({ embedded = false }: { embedded?: boolean }) {
  const addToast = useAppStore((state) => state.addToast);
  const data = useLiveQuery(async () => ({ stories: await db.stories.orderBy("updatedAt").reverse().toArray(), relations: await db.questionStoryRelations.toArray() }));
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<StoryCategory | "all">("all");
  const [deleteTarget, setDeleteTarget] = useState<Story | null>(null);
  const filtered = (data?.stories ?? []).filter((story) => `${story.title} ${story.summary} ${story.keywordsZh.join(" ")} ${story.keywordsEn.join(" ")}`.toLowerCase().includes(query.toLowerCase()) && (category === "all" || story.category === category));
  const removeStory = async () => { if (!deleteTarget) return; await db.transaction("rw", [db.stories, db.questionStoryRelations], async () => { await db.questionStoryRelations.where("storyId").equals(deleteTarget.id).delete(); await db.stories.delete(deleteTarget.id); }); setDeleteTarget(null); addToast("故事已删除"); };
  return <div className="page-stack">{!embedded && <PageHeader eyebrow="个人故事" title="一段真实经历，可以回答很多问题" description="先把事实写清楚。英文措辞可以迭代，但经历本身不需要被包装成另一个人。" actions={<Link href="/stories/new" className="button button-primary button-md"><Plus size={17} />新建故事</Link>} />}{embedded && <div className="embedded-library-heading"><div><h2>个人故事</h2><p>把真实经历沉淀成可以重复使用的表达素材。</p></div><Link href="/stories/new" className="button button-primary button-md"><Plus size={17} />新建故事</Link></div>}<section className="filter-bar compact-filters"><label className="search-box"><Search size={18} /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索标题、概述或关键词" aria-label="搜索故事" /></label><Select value={category} onChange={(event) => setCategory(event.target.value as StoryCategory | "all")} aria-label="按分类筛选"><option value="all">全部分类</option>{Object.entries(STORY_CATEGORY_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></section><div className="list-summary"><span>共 {filtered.length} 个故事</span><span>一个故事可关联多道题</span></div>{data === undefined ? <div className="content-loading">正在打开个人故事…</div> : filtered.length ? <div className="card-grid two">{filtered.map((story) => <StoryCard key={story.id} story={story} relationCount={(data.relations ?? []).filter((relation) => relation.storyId === story.id).length} onDelete={setDeleteTarget} />)}</div> : <EmptyState title="还没有可用的故事" description="从一段你真实经历过的项目、冲突或成长开始。" action={<Link href="/stories/new" className="button button-primary button-md">新建故事</Link>} />}<ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} onConfirm={removeStory} title="删除这段故事？" description="故事与问题之间的关联会一并移除，但已经保存的回答不会被改动。" confirmLabel="确认删除" /></div>;
}
