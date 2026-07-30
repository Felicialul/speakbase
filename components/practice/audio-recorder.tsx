"use client";

import { useEffect, useRef } from "react";
import { CircleStop, Mic, Pause, Play, RotateCcw } from "lucide-react";
import { useAudioRecorder } from "@/hooks/use-audio-recorder";
import { formatDuration } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { AudioPlayer } from "./audio-player";

export function AudioRecorder({
  limitSeconds,
  showTimer = true,
  isPersisted,
  onReady,
}: {
  limitSeconds?: number;
  showTimer?: boolean;
  isPersisted: boolean;
  onReady: (blob: Blob | null, mimeType: string, duration: number) => void;
}) {
  const recorder = useAudioRecorder();
  const deliveredBlobRef = useRef<Blob | null>(null);

  useEffect(() => {
    if (recorder.audioBlob && deliveredBlobRef.current !== recorder.audioBlob) {
      deliveredBlobRef.current = recorder.audioBlob;
      onReady(recorder.audioBlob, recorder.mimeType, recorder.elapsedTime);
    }
  }, [onReady, recorder.audioBlob, recorder.elapsedTime, recorder.mimeType]);

  useEffect(() => {
    if (limitSeconds && recorder.status === "recording" && recorder.elapsedTime >= limitSeconds) recorder.stop();
  }, [limitSeconds, recorder]);

  const hasUnsaved = Boolean(recorder.audioBlob) && !isPersisted;
  useEffect(() => {
    document.body.dataset.unsavedRecording = hasUnsaved || recorder.status === "recording" || recorder.status === "paused" ? "true" : "false";
    const warn = (event: BeforeUnloadEvent) => {
      if (document.body.dataset.unsavedRecording !== "true") return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      delete document.body.dataset.unsavedRecording;
    };
  }, [hasUnsaved, recorder.status]);

  const reset = () => {
    recorder.reset();
    deliveredBlobRef.current = null;
    onReady(null, "", 0);
  };

  return (
    <div className="recorder-panel">
      <div className={`recording-orb status-${recorder.status}`} aria-label={`录音状态：${recorder.status}`}>
        <span className="orb-ring" style={{ transform: `scale(${1 + recorder.volume * 0.25})` }} />
        <span className="orb-core"><Mic size={32} /></span>
      </div>
      <div className="recorder-status">
        <strong>{recorder.status === "idle" ? "准备好后，开始录音" : recorder.status === "recording" ? "正在录音" : recorder.status === "paused" ? "录音已暂停" : recorder.status === "stopped" ? "本次录音已完成" : "录音暂时不可用"}</strong>
        {showTimer && <span className="recorder-timer">{formatDuration(recorder.elapsedTime)}{limitSeconds ? ` / ${formatDuration(limitSeconds)}` : ""}</span>}
        {(recorder.status === "recording" || recorder.status === "paused") && <div className="volume-meter" aria-label="麦克风音量反馈"><span style={{ width: `${Math.max(5, recorder.volume * 100)}%` }} /></div>}
      </div>
      {recorder.error && <div className="inline-error" role="alert">{recorder.error}{recorder.permission === "denied" && <small>iPhone Safari：设置 → Safari → 麦克风；Chrome：点击地址栏左侧图标 → 网站设置。</small>}</div>}
      <div className="recorder-actions">
        {recorder.status === "idle" || recorder.status === "error" ? <Button size="lg" className="record-start" onClick={recorder.start}><Mic size={20} />开始录音</Button> : null}
        {recorder.status === "recording" && <><Button variant="secondary" onClick={recorder.pause}><Pause size={18} />暂停</Button><Button variant="danger" onClick={recorder.stop}><CircleStop size={18} />结束录音</Button></>}
        {recorder.status === "paused" && <><Button variant="secondary" onClick={recorder.resume}><Play size={18} />继续</Button><Button variant="danger" onClick={recorder.stop}><CircleStop size={18} />结束录音</Button></>}
        {recorder.status === "stopped" && <Button variant="secondary" onClick={reset}><RotateCcw size={17} />重新录制</Button>}
      </div>
      {recorder.audioBlob && <div className="recording-preview"><span>先回听，再决定是否保存</span><AudioPlayer blob={recorder.audioBlob} mimeType={recorder.mimeType} /></div>}
      <p className="compatibility-note">录音只保存在当前浏览器。移动端请使用最新版 Safari 或 Chrome，并保持页面停留在前台。</p>
    </div>
  );
}
