"use client";

import { useState } from "react";
import { GripVertical, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";

export function KeywordEditor({ value, onChange }: { value: string[]; onChange: (keywords: string[]) => void }) {
  const [draft, setDraft] = useState("");
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const add = () => {
    const keyword = draft.trim();
    if (keyword && !value.includes(keyword)) onChange([...value, keyword]);
    setDraft("");
  };

  const dropAt = (targetIndex: number) => {
    if (draggedIndex === null || draggedIndex === targetIndex) return;
    const next = [...value];
    const [item] = next.splice(draggedIndex, 1);
    next.splice(targetIndex, 0, item);
    onChange(next);
    setDraggedIndex(null);
  };

  return (
    <div className="keyword-editor">
      <div className="keyword-list" aria-label="回答关键词，可拖动排序">
        {value.map((keyword, index) => (
          <span key={`${keyword}-${index}`} draggable onDragStart={() => setDraggedIndex(index)} onDragOver={(event) => event.preventDefault()} onDrop={() => dropAt(index)} className="keyword-chip">
            <GripVertical size={14} aria-hidden="true" />
            {keyword}
            <button type="button" onClick={() => onChange(value.filter((_, itemIndex) => itemIndex !== index))} aria-label={`删除关键词 ${keyword}`}><X size={14} /></button>
          </span>
        ))}
      </div>
      <div className="keyword-input-row">
        <Input value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); add(); } }} placeholder="输入一个英文关键词" aria-label="新关键词" />
        <Button variant="secondary" onClick={add} disabled={!draft.trim()}><Plus size={16} />添加</Button>
      </div>
    </div>
  );
}
