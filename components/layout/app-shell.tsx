"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CircleUserRound,
  Home,
  Library,
  Menu,
  Mic2,
  MessagesSquare,
  Sparkles,
  X,
} from "lucide-react";
import { APP_CONFIG } from "@/lib/app-config";
import { cn } from "@/lib/utils";
import { initializeDatabase } from "@/lib/db";
import { useAppStore } from "@/lib/store";
import { discardAllUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastRegion } from "@/components/ui/toast";
import { Onboarding } from "./onboarding";

const navItems: Array<{ href: string; label: string; mobileLabel?: string; icon: typeof Home; paths: string[] }> = [
  { href: "/", label: "首页", icon: Home, paths: ["/"] },
  { href: "/library?tab=questions", label: "素材库", icon: Library, paths: ["/library", "/questions", "/stories"] },
  { href: "/practice", label: "开始练习", mobileLabel: "练习", icon: Mic2, paths: ["/practice"] },
  { href: "/mock-interview", label: "模拟面试", mobileLabel: "模拟", icon: MessagesSquare, paths: ["/mock-interview"] },
  { href: "/me", label: "我的", icon: CircleUserRound, paths: ["/me", "/settings"] },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [databaseError, setDatabaseError] = useState("");
  const [pendingHref, setPendingHref] = useState("");
  const unsavedSources = useAppStore((state) => state.unsavedSources);
  const clearUnsaved = useAppStore((state) => state.clearUnsaved);
  const hasUnsaved = Object.keys(unsavedSources).length > 0;

  useEffect(() => {
    initializeDatabase()
      .then(() => setReady(true))
      .catch((error: unknown) => {
        setDatabaseError(error instanceof Error ? error.message : "本地数据读取失败，请刷新重试。");
      });
  }, []);

  useEffect(() => {
    const guardUnsavedNavigation = (event: MouseEvent) => {
      if (!hasUnsaved || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as HTMLElement).closest("a");
      if (!anchor || anchor.target === "_blank") return;
      const target = new URL(anchor.href, window.location.href);
      if (target.origin !== window.location.origin || target.href === window.location.href) return;
      event.preventDefault();
      event.stopPropagation();
      setPendingHref(target.href);
    };
    document.addEventListener("click", guardUnsavedNavigation, true);
    return () => document.removeEventListener("click", guardUnsavedNavigation, true);
  }, [hasUnsaved]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (!hasUnsaved) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsaved]);

  const isActive = (paths: string[]) => paths.some((path) => path === "/" ? pathname === "/" : pathname.startsWith(path));

  if (databaseError) {
    return (
      <main className="fatal-state">
        <span><Library size={26} /></span>
        <h1>暂时无法打开你的材料库</h1>
        <p>{databaseError}</p>
        <Button onClick={() => window.location.reload()}>重新载入</Button>
      </main>
    );
  }

  if (!ready) {
    return (
      <main className="app-loading" aria-busy="true">
        <span className="brand-mark"><Sparkles size={20} /></span>
        <p>正在打开你的面试工作台…</p>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <aside className={cn("sidebar", mobileMenuOpen && "sidebar-open")}>
        <div className="brand-row">
          <Link href="/" className="brand" aria-label={`${APP_CONFIG.name}首页`}>
            <span className="brand-mark">{APP_CONFIG.shortName}</span>
            <span>
              <strong>{APP_CONFIG.name}</strong>
              <small>{APP_CONFIG.subtitle}</small>
            </span>
          </Link>
          <Button variant="ghost" size="icon" className="sidebar-close" onClick={() => setMobileMenuOpen(false)} aria-label="关闭菜单">
            <X size={20} />
          </Button>
        </div>
        <nav className="side-nav" aria-label="主要导航">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} onClick={() => setMobileMenuOpen(false)} className={cn("nav-link", item.href === "/practice" && "practice-nav-link", isActive(item.paths) && "active")}>
                <Icon size={19} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-note">
          <span className="note-dot" />
          <p>所有材料和录音默认只保存在这台设备的当前浏览器。</p>
          <Link href="/me">立即备份</Link>
        </div>
      </aside>

      {mobileMenuOpen && <button className="sidebar-scrim" onClick={() => setMobileMenuOpen(false)} aria-label="关闭菜单" />}

      <div className="app-main">
        <div className="mobile-topbar">
          <Button variant="ghost" size="icon" onClick={() => setMobileMenuOpen(true)} aria-label="打开菜单"><Menu size={21} /></Button>
          <Link href="/" className="mobile-brand"><span className="brand-mark">{APP_CONFIG.shortName}</span><strong>{APP_CONFIG.name}</strong></Link>
          <Link href="/me" className="mobile-settings" aria-label="我的"><CircleUserRound size={20} /></Link>
        </div>
        <main className="content">{children}</main>
      </div>

      <nav className="mobile-bottom-nav" aria-label="移动端导航">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} className={cn(item.href === "/practice" && "practice-tab", isActive(item.paths) && "active")}>
              <Icon size={20} />
              <span>{item.mobileLabel ?? item.label}</span>
            </Link>
          );
        })}
      </nav>
      <Onboarding />
      <ToastRegion />
      <ConfirmDialog
        open={Boolean(pendingHref)}
        onClose={() => setPendingHref("")}
        onConfirm={async () => {
          const href = pendingHref;
          await discardAllUnsavedChanges();
          clearUnsaved();
          setPendingHref("");
          window.location.assign(href);
        }}
        title="当前修改尚未保存"
        description="离开后，这些修改将会丢失。"
        cancelLabel="继续编辑"
        confirmLabel="放弃修改并离开"
      />
    </div>
  );
}
