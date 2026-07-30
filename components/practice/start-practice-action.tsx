"use client";

import { useState } from "react";
import Link from "next/link";
import { FilePenLine, Mic2 } from "lucide-react";
import type { Question } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

export function StartPracticeAction({ question, hasAnswer, className = "button button-primary button-sm", label = "开始练习", quick = false }: { question: Question; hasAnswer: boolean; className?: string; label?: string; quick?: boolean }) {
  const [open, setOpen] = useState(false);
  const practiceHref = `/practice?questionId=${encodeURIComponent(question.id)}&duration=${question.targetDuration}${quick ? "&quick=1" : ""}`;

  if (hasAnswer) return <Link className={className} href={practiceHref}><Mic2 size={16} />{label}</Link>;

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}><Mic2 size={16} />{label}</button>
      <Modal open={open} onClose={() => setOpen(false)} title="这道题还没有准备回答" description="你可以先整理一份正式回答，也可以直接录下现在能说出的内容。" size="sm">
        <div className="unprepared-choice">
          <Link href={`/questions/detail?id=${encodeURIComponent(question.id)}`} className="choice-card horizontal"><span className="choice-icon"><FilePenLine size={20} /></span><span><strong>先整理回答</strong><small>梳理中文思路、英文回答和关键词</small></span></Link>
          <Link href={`${practiceHref}&mode=free`} className="choice-card horizontal"><span className="choice-icon"><Mic2 size={20} /></span><span><strong>直接自由回答</strong><small>先记录你现在能说出的内容</small></span></Link>
        </div>
        <div className="modal-actions"><Button variant="secondary" onClick={() => setOpen(false)}>取消</Button></div>
      </Modal>
    </>
  );
}
