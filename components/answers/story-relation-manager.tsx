"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { Star } from "lucide-react";
import { db } from "@/lib/db";
import { createId } from "@/lib/utils";
import { STORY_CATEGORY_LABELS } from "@/lib/constants";

export function StoryRelationManager({ questionId }: { questionId: string }) {
  const data = useLiveQuery(async () => ({ stories: await db.stories.toArray(), relations: await db.questionStoryRelations.where("questionId").equals(questionId).toArray() }), [questionId]);
  if (!data) return <div className="mini-loading">正在读取关联故事…</div>;

  const toggle = async (storyId: string) => {
    const existing = data.relations.find((relation) => relation.storyId === storyId);
    if (existing) {
      await db.questionStoryRelations.delete(existing.id);
    } else {
      await db.questionStoryRelations.add({ id: createId("relation"), questionId, storyId, isPrimary: data.relations.length === 0, createdAt: new Date().toISOString() });
    }
  };

  const makePrimary = async (storyId: string) => {
    await db.transaction("rw", db.questionStoryRelations, async () => {
      for (const relation of data.relations) {
        await db.questionStoryRelations.update(relation.id, { isPrimary: relation.storyId === storyId });
      }
    });
  };

  return (
    <div className="story-relation-manager">
      {data.stories.length ? data.stories.map((story) => {
        const relation = data.relations.find((item) => item.storyId === story.id);
        return (
          <div key={story.id} className={`story-relation-row ${relation ? "selected" : ""}`}>
            <label><input type="checkbox" checked={Boolean(relation)} onChange={() => toggle(story.id)} /><span><strong>{story.title}</strong><small>{STORY_CATEGORY_LABELS[story.category]} · {story.summary || "暂无概述"}</small></span></label>
            {relation && <button className={`primary-story-button ${relation.isPrimary ? "active" : ""}`} onClick={() => makePrimary(story.id)} aria-label={relation.isPrimary ? "当前主要故事" : "设为主要故事"}><Star size={15} fill={relation.isPrimary ? "currentColor" : "none"} />{relation.isPrimary ? "主要故事" : "设为主要"}</button>}
          </div>
        );
      }) : <p className="muted-copy">还没有故事。<Link href="/stories/new">先创建一个真实故事</Link></p>}
    </div>
  );
}
