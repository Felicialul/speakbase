"use client";

import { useRef, useState } from "react";
import { FileArchive, Upload } from "lucide-react";
import { importBackup, inspectBackup, type ImportBundle } from "@/lib/backup";
import { APP_CONFIG, LEGACY_APP_NAME } from "@/lib/app-config";
import { formatDate } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import { Button } from "@/components/ui/button";

export function DataImportPanel() {
  const inputRef = useRef<HTMLInputElement>(null);
  const addToast = useAppStore((state) => state.addToast);
  const [bundle, setBundle] = useState<ImportBundle | null>(null);
  const [mode, setMode] = useState<"merge" | "replace">("merge");
  const [reading, setReading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");

  const chooseFile = async (file?: File) => {
    if (!file) return;
    setReading(true);
    setError("");
    try {
      setBundle(await inspectBackup(file));
    } catch (caught) {
      setBundle(null);
      setError(caught instanceof Error ? caught.message : "备份读取失败。");
    } finally {
      setReading(false);
    }
  };

  const runImport = async () => {
    if (!bundle) return;
    if (mode === "replace" && !window.confirm(`覆盖导入会先清空当前浏览器中的全部${APP_CONFIG.name}数据。确认继续吗？`)) return;
    setImporting(true);
    try {
      await importBackup(bundle, mode);
      addToast(mode === "merge" ? "备份已合并；冲突内容已使用新 ID 保留两份" : "当前数据已由备份完整恢复");
      setBundle(null);
      if (inputRef.current) inputRef.current.value = "";
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "导入失败，本地现有内容没有被完整更新。");
      addToast("导入失败，请查看文件提示", "error");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="settings-card import-card">
      <span className="settings-icon"><FileArchive size={21} /></span>
      <div className="import-main"><h3>从备份恢复</h3><p>接受由{APP_CONFIG.name}导出的 ZIP，也兼容旧版 {LEGACY_APP_NAME} 备份。选择后会先检查结构并展示摘要，不会立刻修改数据。</p><input ref={inputRef} type="file" accept=".zip,application/zip" onChange={(event) => chooseFile(event.target.files?.[0])} className="sr-only" aria-label={`选择${APP_CONFIG.name} ZIP 备份`} /><Button variant="secondary" onClick={() => inputRef.current?.click()} disabled={reading}><Upload size={17} />{reading ? "正在检查…" : "选择备份文件"}</Button>{error && <p className="inline-error" role="alert">{error}</p>}
        {bundle && <div className="import-preview"><div><strong>备份可用</strong><span>导出于 {formatDate(bundle.summary.exportedAt)}</span></div><div className="import-stats"><span>{bundle.summary.questions} 道问题</span><span>{bundle.summary.stories} 个故事</span><span>{bundle.summary.answers} 份回答</span><span>{bundle.summary.recordings} 段录音</span></div><div className="import-mode"><label><input type="radio" checked={mode === "merge"} onChange={() => setMode("merge")} /><span><strong>合并导入</strong><small>保留当前内容；ID 冲突时为导入内容生成新 ID。</small></span></label><label><input type="radio" checked={mode === "replace"} onChange={() => setMode("replace")} /><span><strong>清空后导入</strong><small>先删除当前全部内容，再完整恢复这份备份。</small></span></label></div><Button onClick={runImport} disabled={importing}>{importing ? "正在导入…" : mode === "merge" ? "确认合并导入" : "确认覆盖导入"}</Button></div>}
      </div>
    </div>
  );
}
