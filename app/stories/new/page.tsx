import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { StoryForm } from "@/components/stories/story-form";
import { PageHeader } from "@/components/ui/page-header";

export default function NewStoryPage() {
  return <div className="page-stack narrow-page"><Link href="/library?tab=stories" className="back-link"><ArrowLeft size={16} />返回素材库</Link><PageHeader eyebrow="新建故事" title="把一段经历整理成可复用的面试素材" description="先用中文写清事实。STAR 是结构，不是让你把经历写得像模板。" /><StoryForm /></div>;
}
