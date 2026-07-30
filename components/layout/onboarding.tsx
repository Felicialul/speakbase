"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, ArrowRight, BookOpenText, Library, NotebookPen } from "lucide-react";
import { db } from "@/lib/db";
import { APP_CONFIG } from "@/lib/app-config";
import { TARGET_ROLE_OPTIONS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";

const planOptions = [
  { label: "每天练习 1 题", daily: 1 },
  { label: "每天练习 3 题", daily: 3 },
  { label: "每周练习 3 次", daily: 0, weekly: 3 },
  { label: "暂不设置", daily: 0 },
];

const startOptions = [
  { value: "question", title: "从一道高频问题开始", description: "先写 Tell me about yourself.", icon: BookOpenText },
  { value: "story", title: "先创建一个个人故事", description: "用 STAR 结构整理真实经历", icon: Library },
  { value: "browse", title: "先浏览示例", description: "看看问题、故事和答案如何关联", icon: NotebookPen },
];

export function Onboarding() {
  const router = useRouter();
  const settings = useLiveQuery(() => db.settings.get("default"));
  const [step, setStep] = useState(1);
  const [roles, setRoles] = useState<string[]>([]);
  const [customRole, setCustomRole] = useState("");
  const [plan, setPlan] = useState(planOptions[0]);
  const [start, setStart] = useState("browse");

  const toggleRole = (role: string) => {
    setRoles((current) => current.includes(role) ? current.filter((item) => item !== role) : [...current, role]);
  };

  const complete = async () => {
    const targetRoles = [...roles, ...(customRole.trim() ? [customRole.trim()] : [])];
    await db.settings.update("default", {
      targetRoles,
      dailyPracticeGoal: plan.daily,
      weeklyPracticeGoal: plan.weekly,
      hasCompletedOnboarding: true,
      updatedAt: new Date().toISOString(),
    });
    if (start === "question") router.push("/questions/detail?id=q-tell-me-about-yourself");
    if (start === "story") router.push("/stories/new");
    if (start === "browse") router.push("/");
  };

  return (
    <Modal
      open={settings?.hasCompletedOnboarding === false}
      onClose={() => undefined}
      closeable={false}
      title={APP_CONFIG.tagline}
      description={`第 ${step} / 3 步 · 大约 1 分钟`}
      size="lg"
    >
      <div className="onboarding-progress"><span style={{ width: `${(step / 3) * 100}%` }} /></div>
      {step === 1 && (
        <section className="onboarding-step">
          <h3>你主要在准备什么岗位？</h3>
          <p>可多选。这里只用于让工作台更贴近你的目标。</p>
          <div className="choice-grid">
            {TARGET_ROLE_OPTIONS.map((role) => (
              <button key={role} className={cn("choice-card compact", roles.includes(role) && "selected")} onClick={() => toggleRole(role)} aria-pressed={roles.includes(role)}>
                {role}
              </button>
            ))}
          </div>
          <Input value={customRole} onChange={(event) => setCustomRole(event.target.value)} placeholder="其他岗位，例如：海外客户成功" aria-label="自定义目标岗位" />
        </section>
      )}
      {step === 2 && (
        <section className="onboarding-step">
          <h3>先设一个轻量练习计划</h3>
          <p>你之后可以随时在设置中修改。</p>
          <div className="choice-grid two-columns">
            {planOptions.map((item) => (
              <button key={item.label} className={cn("choice-card", plan.label === item.label && "selected")} onClick={() => setPlan(item)} aria-pressed={plan.label === item.label}>
                <strong>{item.label}</strong>
                <span>{item.daily === 3 ? "适合冲刺期" : item.weekly ? "保持稳定节奏" : item.daily === 1 ? "每天约 10 分钟" : "先熟悉工具"}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      {step === 3 && (
        <section className="onboarding-step">
          <h3>从哪里开始？</h3>
          <p>示例数据只用于演示，已明确标记，不代表你的经历。</p>
          <div className="choice-stack">
            {startOptions.map((item) => {
              const Icon = item.icon;
              return (
                <button key={item.value} className={cn("choice-card horizontal", start === item.value && "selected")} onClick={() => setStart(item.value)} aria-pressed={start === item.value}>
                  <span className="choice-icon"><Icon size={20} /></span>
                  <span><strong>{item.title}</strong><small>{item.description}</small></span>
                </button>
              );
            })}
          </div>
        </section>
      )}
      <footer className="onboarding-actions">
        <Button variant="ghost" disabled={step === 1} onClick={() => setStep((value) => value - 1)}><ArrowLeft size={17} />上一步</Button>
        {step < 3 ? (
          <Button onClick={() => setStep((value) => value + 1)}>下一步<ArrowRight size={17} /></Button>
        ) : (
          <Button onClick={complete}>进入{APP_CONFIG.name}<ArrowRight size={17} /></Button>
        )}
      </footer>
    </Modal>
  );
}
