"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Database, Eraser, RefreshCcw, Trash2 } from "lucide-react";
import { clearAllData, db, removeExampleData, restoreExampleData } from "@/lib/db";
import { useAppStore } from "@/lib/store";
import { DataExportPanel } from "@/components/settings/data-export-panel";
import { DataImportPanel } from "@/components/settings/data-import-panel";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, Input, Select } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/page-header";

type DangerAction = "practice" | "audio" | "all" | null;

export default function SettingsPage() {
  const addToast = useAppStore((state) => state.addToast);
  const settings = useLiveQuery(() => db.settings.get("default"));
  const counts = useLiveQuery(async () => ({ questions: await db.questions.count(), stories: await db.stories.count(), recordings: await db.practiceSessions.count() }));
  const [danger, setDanger] = useState<DangerAction>(null);
  const [name, setName] = useState<string | null>(null);
  const [goal, setGoal] = useState<number | null>(null);
  const displayName = name ?? settings?.displayName ?? "";
  const dailyGoal = goal ?? settings?.dailyPracticeGoal ?? 1;

  const savePreferences = async () => {
    await db.settings.update("default", { displayName: displayName.trim() || undefined, dailyPracticeGoal: dailyGoal, updatedAt: new Date().toISOString() });
    addToast("练习偏好已保存");
  };

  const runDanger = async () => {
    if (danger === "practice") {
      await db.transaction("rw", [db.practiceSessions, db.mockInterviewSessions, db.questions], async () => {
        await db.practiceSessions.clear();
        await db.mockInterviewSessions.clear();
        await db.questions.toCollection().modify({ practiceCount: 0, lastPracticedAt: undefined });
      });
      addToast("练习记录和录音已清空");
    }
    if (danger === "audio") {
      await db.practiceSessions.toCollection().modify((session) => { session.audioBlob = new Blob([]); session.audioMimeType = ""; session.isBestRecording = false; });
      addToast("录音文件已清空；练习日期和自评仍保留");
    }
    if (danger === "all") {
      await clearAllData();
      addToast("全部数据已清空，首次引导会重新出现");
    }
    setDanger(null);
  };

  const dangerCopy = danger === "practice" ? { title: "清空全部练习记录？", description: "所有练习记录、录音和模拟面试场次都会永久删除。问题、故事和回答仍会保留。" } : danger === "audio" ? { title: "清空全部录音文件？", description: "音频 Blob 会永久删除，但练习日期、时长和自评标签仍会保留。历史中会显示录音不可读取。" } : { title: "清空 SpeakBase 全部数据？", description: "问题、故事、回答、版本历史、录音、练习和设置都会永久删除。请先导出备份。" };

  return (
    <div className="page-stack settings-page">
      <PageHeader eyebrow="设置" title="让材料留得住，也带得走" description="数据默认只在当前浏览器中。定期备份，是这套本地优先工具最重要的使用习惯。" />
      <section className="settings-summary"><Database size={22} /><div><strong>当前浏览器中的材料</strong><span>{counts?.questions ?? 0} 道问题 · {counts?.stories ?? 0} 个故事 · {counts?.recordings ?? 0} 段录音</span></div></section>
      <section className="settings-section"><div className="section-heading"><div><p className="eyebrow">练习偏好</p><h2>你的工作台</h2></div></div><div className="paper-panel settings-form"><Field label="称呼（可选）"><Input value={displayName} onChange={(event) => setName(event.target.value)} placeholder="首页会用它向你问好" /></Field><Field label="每日建议题数"><Select value={dailyGoal} onChange={(event) => setGoal(Number(event.target.value))}><option value={0}>暂不设置</option><option value={1}>每天 1 题</option><option value={3}>每天 3 题</option></Select></Field><Button onClick={savePreferences}>保存偏好</Button></div></section>
      <section className="settings-section"><div className="section-heading"><div><p className="eyebrow">备份与恢复</p><h2>文字和录音一起迁移</h2></div></div><div className="settings-cards"><DataExportPanel /><DataImportPanel /></div></section>
      <section className="settings-section"><div className="section-heading"><div><p className="eyebrow">示例数据</p><h2>示例只是模板，不是你的经历</h2></div></div><div className="settings-card"><span className="settings-icon"><RefreshCcw size={21} /></span><div><h3>管理示例内容</h3><p>可以恢复示例故事和 Tell me about yourself 的 60 秒模板，也可以一键移除全部示例标记内容。</p></div><div className="inline-actions"><Button variant="secondary" onClick={async () => { await restoreExampleData(); addToast("示例内容已恢复"); }}>恢复示例</Button><Button variant="ghost" onClick={async () => { await removeExampleData(); addToast("示例内容已移除"); }}>移除示例</Button></div></div></section>
      <section className="settings-section danger-zone"><div className="section-heading"><div><p className="eyebrow">危险操作</p><h2>清理本地数据</h2></div></div><div className="danger-actions"><button onClick={() => setDanger("audio")}><Eraser size={18} /><span><strong>清空录音</strong><small>保留练习文字记录</small></span></button><button onClick={() => setDanger("practice")}><Trash2 size={18} /><span><strong>清空练习记录</strong><small>同时删除录音与模拟场次</small></span></button><button className="danger-all" onClick={() => setDanger("all")}><Trash2 size={18} /><span><strong>清空全部数据</strong><small>删除所有内容并重新开始</small></span></button></div></section>
      <ConfirmDialog open={Boolean(danger)} onClose={() => setDanger(null)} onConfirm={runDanger} title={dangerCopy.title} description={dangerCopy.description} confirmLabel="我已了解，继续清空" />
    </div>
  );
}
