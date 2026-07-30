"use client";

import type { DurationType, HintLevel } from "@/lib/types";
import { HINT_LABELS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";

export interface PracticeOptions {
  duration: DurationType;
  hintLevel: HintLevel;
  preparationSeconds: 0 | 15 | 30;
  showTimer: boolean;
}

export function PracticeSetup({ value, onChange, onStart }: { value: PracticeOptions; onChange: (value: PracticeOptions) => void; onStart: () => void }) {
  return (
    <section className="practice-setup paper-panel">
      <div className="setup-grid">
        <label><span>回答版本</span><Select value={value.duration} onChange={(event) => onChange({ ...value, duration: Number(event.target.value) as DurationType })}><option value={30}>30 秒版</option><option value={60}>60 秒版</option><option value={90}>90 秒版</option></Select></label>
        <label><span>提示等级</span><Select value={value.hintLevel} onChange={(event) => onChange({ ...value, hintLevel: Number(event.target.value) as HintLevel })}>{Object.entries(HINT_LABELS).map(([level, label]) => <option key={level} value={level}>{label}</option>)}</Select></label>
        <label><span>准备时间</span><Select value={value.preparationSeconds} onChange={(event) => onChange({ ...value, preparationSeconds: Number(event.target.value) as 0 | 15 | 30 })}><option value={0}>不倒计时</option><option value={15}>15 秒</option><option value={30}>30 秒</option></Select></label>
        <label className="timer-toggle"><input type="checkbox" checked={value.showTimer} onChange={(event) => onChange({ ...value, showTimer: event.target.checked })} /><span><strong>显示回答计时器</strong><small>到达目标时长后自动结束录音</small></span></label>
      </div>
      <div className="setup-guidance"><strong>如何选择提示？</strong><p>先从能顺畅完成的等级开始。下一遍只减少一级，比强迫自己立刻脱稿更有效。</p></div>
      <Button size="lg" onClick={onStart}>进入练习</Button>
    </section>
  );
}
