"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type RecorderPermission = "unknown" | "requesting" | "granted" | "denied" | "unsupported";
export type RecorderStatus = "idle" | "recording" | "paused" | "stopped" | "error";

function chooseMimeType() {
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/mp4;codecs=mp4a.40.2",
    "audio/mp4",
    "audio/webm",
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
}

export function useAudioRecorder() {
  const [permission, setPermission] = useState<RecorderPermission>("unknown");
  const [status, setStatus] = useState<RecorderStatus>("idle");
  const [elapsedTime, setElapsedTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [mimeType, setMimeType] = useState("");
  const [volume, setVolume] = useState(0);
  const [error, setError] = useState("");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const intervalRef = useRef<number | null>(null);
  const animationRef = useRef<number | null>(null);
  const startedAtRef = useRef(0);
  const accumulatedRef = useRef(0);

  const stopTimers = useCallback(() => {
    if (intervalRef.current !== null) window.clearInterval(intervalRef.current);
    if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
    intervalRef.current = null;
    animationRef.current = null;
  }, []);

  const releaseStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => {
      track.onended = null;
      track.stop();
    });
    streamRef.current = null;
    setVolume(0);
  }, []);

  const startVolumeMeter = useCallback((stream: MediaStream) => {
    try {
      const context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      context.createMediaStreamSource(stream).connect(analyser);
      const values = new Uint8Array(analyser.frequencyBinCount);
      const read = () => {
        analyser.getByteFrequencyData(values);
        const average = values.reduce((sum, item) => sum + item, 0) / values.length;
        setVolume(Math.min(1, average / 80));
        animationRef.current = requestAnimationFrame(read);
      };
      read();
      stream.getAudioTracks()[0]?.addEventListener("ended", () => context.close(), { once: true });
    } catch {
      setVolume(0.1);
    }
  }, []);

  const start = useCallback(async () => {
    setError("");
    setAudioBlob(null);
    setElapsedTime(0);
    accumulatedRef.current = 0;
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setPermission("unsupported");
      setStatus("error");
      setError("当前浏览器不支持网页录音。请尝试最新版 Chrome、Edge 或 Safari。电脑端需使用 localhost 或 HTTPS。 ");
      return;
    }
    setPermission("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      streamRef.current = stream;
      setPermission("granted");
      const selectedMimeType = chooseMimeType();
      const recorder = selectedMimeType ? new MediaRecorder(stream, { mimeType: selectedMimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];
      setMimeType(recorder.mimeType || selectedMimeType || "audio/webm");
      recorder.ondataavailable = (event) => { if (event.data.size > 0) chunksRef.current.push(event.data); };
      recorder.onerror = () => {
        setError("录音意外中断。当前片段可能不完整，请重新录制。 ");
        setStatus("error");
        stopTimers();
        releaseStream();
      };
      recorder.onstop = () => {
        const resolvedType = recorder.mimeType || selectedMimeType || "audio/webm";
        if (chunksRef.current.length) setAudioBlob(new Blob(chunksRef.current, { type: resolvedType }));
        setMimeType(resolvedType);
        setStatus("stopped");
        stopTimers();
        releaseStream();
      };
      stream.getTracks().forEach((track) => {
        track.onended = () => {
          if (mediaRecorderRef.current?.state === "recording" || mediaRecorderRef.current?.state === "paused") {
            setError("麦克风连接已中断，请检查设备后重新录制。 ");
            try { mediaRecorderRef.current.stop(); } catch { /* already stopped */ }
          }
        };
      });
      recorder.start(250);
      startedAtRef.current = performance.now();
      setStatus("recording");
      intervalRef.current = window.setInterval(() => {
        setElapsedTime(accumulatedRef.current + (performance.now() - startedAtRef.current) / 1000);
      }, 100);
      startVolumeMeter(stream);
    } catch (caught) {
      const domError = caught as DOMException;
      const denied = domError?.name === "NotAllowedError" || domError?.name === "PermissionDeniedError";
      setPermission(denied ? "denied" : "unknown");
      setStatus("error");
      setError(denied ? "麦克风权限被拒绝。请在浏览器地址栏的站点设置中允许麦克风，然后重试。" : "暂时无法使用麦克风。请检查是否被其他应用占用，或换一个输入设备。 ");
      releaseStream();
    }
  }, [releaseStream, startVolumeMeter, stopTimers]);

  const pause = useCallback(() => {
    if (mediaRecorderRef.current?.state !== "recording") return;
    mediaRecorderRef.current.pause();
    accumulatedRef.current += (performance.now() - startedAtRef.current) / 1000;
    stopTimers();
    setStatus("paused");
    setVolume(0);
  }, [stopTimers]);

  const resume = useCallback(() => {
    if (mediaRecorderRef.current?.state !== "paused") return;
    mediaRecorderRef.current.resume();
    startedAtRef.current = performance.now();
    setStatus("recording");
    intervalRef.current = window.setInterval(() => setElapsedTime(accumulatedRef.current + (performance.now() - startedAtRef.current) / 1000), 100);
    if (streamRef.current) startVolumeMeter(streamRef.current);
  }, [startVolumeMeter]);

  const stop = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === "inactive") return;
    if (recorder.state === "recording") accumulatedRef.current += (performance.now() - startedAtRef.current) / 1000;
    setElapsedTime(accumulatedRef.current);
    recorder.stop();
  }, []);

  const reset = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try { mediaRecorderRef.current.stop(); } catch { /* noop */ }
    }
    stopTimers();
    releaseStream();
    mediaRecorderRef.current = null;
    chunksRef.current = [];
    accumulatedRef.current = 0;
    setAudioBlob(null);
    setElapsedTime(0);
    setStatus("idle");
    setError("");
  }, [releaseStream, stopTimers]);

  useEffect(() => () => {
    stopTimers();
    releaseStream();
  }, [releaseStream, stopTimers]);

  return { permission, status, elapsedTime, audioBlob, mimeType, volume, error, start, pause, resume, stop, reset };
}
