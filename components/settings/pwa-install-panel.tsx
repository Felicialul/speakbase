"use client";

import { CheckCircle2, Download, Smartphone } from "lucide-react";
import { APP_CONFIG } from "@/lib/app-config";
import { usePwaInstall } from "@/components/pwa/pwa-provider";
import { Button } from "@/components/ui/button";

export function PwaInstallPanel() {
  const { installState, install, showInstructions } = usePwaInstall();
  const installed = installState === "installed";
  const available = installState === "available";

  return (
    <div className="settings-card pwa-settings-card">
      <span className="settings-icon"><Smartphone size={21} /></span>
      <div>
        <h3>{installed ? `${APP_CONFIG.name}已安装` : "安装到手机或电脑"}</h3>
        <p>{installed ? "你正在以独立应用方式使用。业务数据仍保存在这台设备中。" : "添加到桌面后可像普通 App 一样打开；不登录、不自动上传数据。"}</p>
      </div>
      {installed ? <span className="pwa-installed-label"><CheckCircle2 size={17} />已安装</span> : (
        <Button variant="secondary" onClick={available ? install : showInstructions}><Download size={17} />{available ? "安装应用" : "查看安装方法"}</Button>
      )}
    </div>
  );
}
