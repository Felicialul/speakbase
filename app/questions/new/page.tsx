import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { QuestionForm } from "@/components/questions/question-form";
import { PageHeader } from "@/components/ui/page-header";

export default function NewQuestionPage() {
  return (
    <div className="page-stack narrow-page">
      <Link href="/library?tab=questions" className="back-link"><ArrowLeft size={16} />返回素材库</Link>
      <PageHeader eyebrow="新建问题" title="记下一道值得准备的问题" description="先写清面试官为什么问，再开始准备回答。" />
      <section className="paper-panel"><QuestionForm /></section>
    </div>
  );
}
