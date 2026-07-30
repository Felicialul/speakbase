"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BookOpenText,
  Home,
  Library,
  Menu,
  Mic2,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { initializeDatabase } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { ToastRegion } from "@/components/ui/toast";
import { Onboarding } from "./onboarding";

const navItems = [
  { href: "/", label: "首页", icon: Home },
  { href: "/questions", label: "问题库", icon: BookOpenText },
  { href: "/stories", label: "故事库", icon: Library },
  { href: "/mock-interview", label: "模拟面试", icon: Mic2 },
  { href: "/settings", label: "设置", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [databaseError, setDatabaseError] = useState("");

  useEffect(() => {
    initializeDatabase()
      .then(() => setReady(true))
      .catch((error: unknown) => {
        setDatabaseError(error instanceof Error ? error.message : "本地数据读取失败，请刷新重试。");
      });
  }, []);

  useEffect(() => {
    const guardUnsavedRecording = (event: MouseEvent) => {
      if (document.body.dataset.unsavedRecording !== "true") return;
      const anchor = (event.target as HTMLElement).closest("a");
      if (!anchor || anchor.target === "_blank") return;
      if (!window.confirm("当前有尚未保存的录音。离开页面会丢失这段录音，确认离开吗？")) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    document.addEventListener("click", guardUnsavedRecording, true);
    return () => document.removeEventListener("click", guardUnsavedRecording, true);
  }, []);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  if (databaseError) {
    return (
      <main className="fatal-state">
        <span><BookOpenText size={26} /></span>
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
          <Link href="/" className="brand" aria-label="SpeakBase 首页">
            <span className="brand-mark">SB</span>
            <span>
              <strong>SpeakBase</strong>
              <small>面试弹药库</small>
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
              <Link key={item.href} href={item.href} onClick={() => setMobileMenuOpen(false)} className={cn("nav-link", isActive(item.href) && "active")}>
                <Icon size={19} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-note">
          <span className="note-dot" />
          <p>所有材料和录音默认只保存在这台设备的当前浏览器。</p>
          <Link href="/settings">立即备份</Link>
        </div>
      </aside>

      {mobileMenuOpen && <button className="sidebar-scrim" onClick={() => setMobileMenuOpen(false)} aria-label="关闭菜单" />}

      <div className="app-main">
        <div className="mobile-topbar">
          <Button variant="ghost" size="icon" onClick={() => setMobileMenuOpen(true)} aria-label="打开菜单"><Menu size={21} /></Button>
          <Link href="/" className="mobile-brand"><span className="brand-mark">SB</span><strong>SpeakBase</strong></Link>
          <Link href="/settings" className="mobile-settings" aria-label="设置"><Settings size={20} /></Link>
        </div>
        <main className="content">{children}</main>
      </div>

      <nav className="mobile-bottom-nav" aria-label="移动端导航">
        {navItems.slice(0, 4).map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} className={cn(isActive(item.href) && "active")}>
              <Icon size={20} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <Onboarding />
      <ToastRegion />
    </div>
  );
}
