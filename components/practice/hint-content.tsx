import { HINT_LABELS } from "@/lib/constants";
import type { Answer, HintLevel, Question } from "@/lib/types";

export function HintContent({ question, answer, hintLevel, freeMode = false }: { question: Question; answer?: Answer; hintLevel: HintLevel; freeMode?: boolean }) {
  let content: React.ReactNode;
  if (hintLevel === 1) content = answer?.contentEn ? <p className="hint-full">{answer.contentEn}</p> : <p className="muted-copy">这个时长还没有完整英文回答。你仍可以先自由练习。</p>;
  else if (hintLevel === 2) content = <ol>{(answer?.sectionPrompts ?? []).map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ol>;
  else if (hintLevel === 3) content = answer?.openingPrompts.length ? <ol>{answer.openingPrompts.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ol> : <p className="muted-copy">还没有填写每段首句。可以回到回答编辑页补充。</p>;
  else if (hintLevel === 4) content = answer?.keywords.length ? <div className="large-keywords">{answer.keywords.map((item) => <span key={item}>{item}</span>)}</div> : <p className="muted-copy">还没有英文关键词。可以回到回答编辑页添加。</p>;
  else if (hintLevel === 5) content = <ol>{(answer?.outlineZh.length ? answer.outlineZh : freeMode ? question.recommendedStructure : []).filter(Boolean).map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ol>;
  else content = <p className="only-question-note">不再展示回答提示。放慢一点，先想清主线，再用自己的话说。</p>;
  return <div className={`hint-content hint-level-${hintLevel}`}><div className="hint-label">{HINT_LABELS[hintLevel]}</div>{content}</div>;
}
