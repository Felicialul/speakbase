"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle } from "lucide-react";

let activeAudio: HTMLAudioElement | null = null;

export function AudioPlayer({ blob, mimeType, label = "录音回放" }: { blob: Blob; mimeType?: string; label?: string }) {
  const [error, setError] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const invalid = !(blob instanceof Blob) || blob.size === 0;
  const url = useMemo(() => {
    if (invalid) return "";
    const normalized = blob.type ? blob : new Blob([blob], { type: mimeType || "audio/webm" });
    return URL.createObjectURL(normalized);
  }, [blob, invalid, mimeType]);

  useEffect(() => {
    const audio = audioRef.current;
    return () => { if (activeAudio === audio) activeAudio = null; if (url) URL.revokeObjectURL(url); };
  }, [url]);

  if (invalid || error) return <div className="audio-error"><AlertCircle size={16} />这段录音无法读取，可能已损坏。</div>;
  return <audio ref={audioRef} className="audio-player" controls preload="metadata" src={url} aria-label={label} onPlay={() => { if (activeAudio && activeAudio !== audioRef.current) activeAudio.pause(); activeAudio = audioRef.current; }} onPause={() => { if (activeAudio === audioRef.current) activeAudio = null; }} onError={() => setError(true)} />;
}
