"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Download, RefreshCcw, Smartphone, X } from "lucide-react";
import { APP_CONFIG } from "@/lib/app-config";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

type InstallState = "unavailable" | "available" | "ios" | "installed";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface PwaContextValue {
  installState: InstallState;
  install: () => Promise<void>;
  showInstructions: () => void;
}

const PwaContext = createContext<PwaContextValue | null>(null);
const DISMISSED_KEY = "youhuakeshuo-pwa-install-dismissed";

export function usePwaInstall() {
  const value = useContext(PwaContext);
  if (!value) throw new Error("usePwaInstall must be used inside PwaProvider");
  return value;
}

export function PwaProvider({ children, basePath }: { children: React.ReactNode; basePath: string }) {
  const deferredPrompt = useRef<BeforeInstallPromptEvent | null>(null);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const [installState, setInstallState] = useState<InstallState>("unavailable");
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const [installBannerVisible, setInstallBannerVisible] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    const environmentFrame = window.requestAnimationFrame(() => {
      const standalone = window.matchMedia("(display-mode: standalone)").matches
        || Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
      const ios = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
      setIsIos(ios);
      if (standalone) setInstallState("installed");
      else if (ios) setInstallState("ios");
      setInstallBannerVisible(!standalone && window.localStorage.getItem(DISMISSED_KEY) !== "1");
    });

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      deferredPrompt.current = event as BeforeInstallPromptEvent;
      setInstallState("available");
      if (window.localStorage.getItem(DISMISSED_KEY) !== "1") setInstallBannerVisible(true);
    };
    const onInstalled = () => {
      deferredPrompt.current = null;
      setInstallState("installed");
      setInstallBannerVisible(false);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.cancelAnimationFrame(environmentFrame);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const normalizedBasePath = basePath.replace(/\/$/, "");
    const serviceWorkerUrl = `${normalizedBasePath}/sw.js`;
    const scope = `${normalizedBasePath || ""}/`;
    let controllerChanged = false;

    const register = async () => {
      try {
        const registration = await navigator.serviceWorker.register(serviceWorkerUrl, { scope });
        registrationRef.current = registration;
        if (registration.waiting) setUpdateAvailable(true);
        registration.addEventListener("updatefound", () => {
          const worker = registration.installing;
          worker?.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) setUpdateAvailable(true);
          });
        });
      } catch {
        // PWA installation is optional; the local-first app remains fully usable.
      }
    };
    const onControllerChange = () => {
      if (controllerChanged) return;
      controllerChanged = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
    void register();
    return () => navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
  }, [basePath]);

  const install = useCallback(async () => {
    if (installState === "ios" || !deferredPrompt.current) {
      setInstructionsOpen(true);
      return;
    }
    await deferredPrompt.current.prompt();
    const choice = await deferredPrompt.current.userChoice;
    if (choice.outcome === "accepted") {
      setInstallState("installed");
      setInstallBannerVisible(false);
    }
    deferredPrompt.current = null;
  }, [installState]);

  const dismissBanner = () => {
    window.localStorage.setItem(DISMISSED_KEY, "1");
    setInstallBannerVisible(false);
  };
  const applyUpdate = () => registrationRef.current?.waiting?.postMessage({ type: "SKIP_WAITING" });
  const value = useMemo<PwaContextValue>(() => ({ installState, install, showInstructions: () => setInstructionsOpen(true) }), [install, installState]);

  return (
    <PwaContext.Provider value={value}>
      {children}
      {installBannerVisible && (installState === "available" || installState === "ios") && (
        <aside className="pwa-install-banner" aria-label="安装应用">
          <span className="pwa-banner-icon"><Smartphone size={21} /></span>
          <div><strong>把{APP_CONFIG.name}装到桌面</strong><small>像普通 App 一样打开，数据仍只保存在当前设备。</small></div>
          <Button size="sm" onClick={install}><Download size={16} />{installState === "available" ? "安装" : "查看方法"}</Button>
          <button type="button" className="pwa-banner-close" onClick={dismissBanner} aria-label="稍后再安装"><X size={17} /></button>
        </aside>
      )}
      {updateAvailable && (
        <aside className="pwa-update-banner" role="status">
          <div><strong>新版本已准备好</strong><small>刷新后即可使用，不会清除你的本地数据。</small></div>
          <Button size="sm" onClick={applyUpdate}><RefreshCcw size={16} />立即刷新</Button>
        </aside>
      )}
      <Modal open={instructionsOpen} onClose={() => setInstructionsOpen(false)} title={`安装${APP_CONFIG.name}`} description="安装后会从桌面独立打开，但不会自动把数据上传到云端。" size="sm">
        <ol className="pwa-install-steps">
          {isIos ? (
            <>
              <li><span>1</span><div><strong>打开浏览器分享菜单</strong><p>点击地址栏附近的“分享”按钮。</p></div></li>
              <li><span>2</span><div><strong>选择“添加到主屏幕”</strong><p>如果没有看到，请向下滑动菜单查找。</p></div></li>
              <li><span>3</span><div><strong>确认名称并添加</strong><p>之后可从手机桌面直接打开。</p></div></li>
            </>
          ) : (
            <>
              <li><span>1</span><div><strong>打开浏览器菜单</strong><p>也可以寻找地址栏右侧的安装图标。</p></div></li>
              <li><span>2</span><div><strong>选择“安装应用”</strong><p>部分浏览器显示为“添加到主屏幕”。</p></div></li>
              <li><span>3</span><div><strong>确认安装</strong><p>应用会出现在桌面或应用列表中。</p></div></li>
            </>
          )}
        </ol>
        <div className="pwa-local-note"><strong>换设备前请先导出 ZIP</strong><p>PWA与浏览器的数据都保存在本机。通过“我的 → 备份与恢复”迁移到另一台设备。</p></div>
      </Modal>
    </PwaContext.Provider>
  );
}
