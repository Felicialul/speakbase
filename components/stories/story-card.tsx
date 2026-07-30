"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, Link2 } from "lucide-react";
import { STORY_CATEGORY_LABELS } from "@/lib/constants";
import type { Story } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function StoryCard({
  story,
  relationCount,
  onDelete,
}: {
  story: Story;
  relationCount: number;
  onDelete: (story: Story) => void;
}) {
  return (
    <article className="story-card">
      <div className="card-meta">
        <span>{STORY_CATEGORY_LABELS[story.category]}</span>
        {story.isExample && <span className="example-label">示例内容</span>}
        {story.isSensitive && <span className="sensitive-label"><AlertTriangle size={13} />含敏感信息</span>}
      </div>
      <div className="story-copy">
        <h3><Link href={`/stories/detail?id=${encodeURIComponent(story.id)}`}>{story.title}</Link></h3>
        <p>{story.summary || "还没有填写一句话概述。"}</p>
      </div>
      <div className="keyword-row">
        {story.keywordsEn.slice(0, 4).map((keyword) => <span key={keyword}>{keyword}</span>)}
      </div>
      <div className="story-footer">
        <span><Link2 size={14} />关联 {relationCount} 道问题</span>
        <span>更新于 {formatDate(story.updatedAt)}</span>
      </div>
      <div className="story-actions">
        <Link href={`/stories/detail?id=${encodeURIComponent(story.id)}`} className="text-link">查看与编辑 <ArrowRight size={15} /></Link>
        <Button variant="ghost" size="sm" className="delete-inline" onClick={() => onDelete(story)}>删除</Button>
      </div>
    </article>
  );
}
