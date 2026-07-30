"use client";

import { useState } from "react";
import { Archive, Download } from "lucide-react";
import { exportAllData } from "@/lib/backup";
import { useAppStore } from "@/lib/store";
import { Button } from "@/components/ui/button";

export function DataExportPanel() {
  const [exporting, setExporting] = useState(false);
  const addToast = useAppStore((state) => state.addToast);
  const handleExport = async () => {
    setExporting(true);
    try {
      await exportAllData();
      addToast("备份已生成，请妥善保存 ZIP 文件");
    } catch {
      addToast("备份生成失败，请稍后重试", "error");
    } finally {
      setExporting(false);
    }
  };
  return <div className="settings-card"><span className="settings-icon"><Archive size={21} /></span><div><h3>导出全部数据</h3><p>生成一个 ZIP，包含文字数据和 audio 目录中的全部录音。换设备前请从内容最新的设备导出。</p></div><Button onClick={handleExport} disabled={exporting}><Download size={17} />{exporting ? "正在打包…" : "导出备份"}</Button></div>;
}
