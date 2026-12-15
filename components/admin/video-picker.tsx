"use client";

import clsx from "clsx";
import { useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { uploadVideo } from "./upload-image";

/** Upload, preview, replace or remove one MP4; its key is posted as `videoKey`. */
export function VideoPicker({
  id,
  initial,
  error,
  label,
  hint,
  background = false,
  onBusy,
}: {
  id: string;
  label?: string;
  hint: string;
  /** Preview as a muted looping background rather than a video with controls. */
  background?: boolean;
  onBusy?: (busy: boolean) => void;
  initial: { key: string; url: string } | null;
  error?: string;
}) {
  const [video, setVideo] = useState(initial);
  const [progress, setProgress] = useState<number | null>(null);
  const [problem, setProblem] = useState("");
  return (
    <div className="flex flex-col gap-2">
      <input type="hidden" name="videoKey" value={video?.key ?? ""} />
      {label && <span className="text-[13px] font-semibold">{label}</span>}
      {video && (
        <video
          src={video.url}
          muted={background}
          loop={background}
          autoPlay={background}
          controls={!background}
          playsInline
          preload="metadata"
          className={clsx(
            "w-full max-w-[360px] rounded-[10px] border border-line",
            background ? "aspect-[16/7] object-cover" : "aspect-video bg-black object-contain",
          )}
        />
      )}
      {progress !== null && (
        <span className="text-xs text-muted" role="status">
          Uploading… {progress}%
        </span>
      )}
      <input
        id={id}
        type="file"
        accept="video/mp4"
        disabled={progress !== null}
        className="sr-only"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setProblem("");
          setProgress(0);
          onBusy?.(true);
          try {
            setVideo(await uploadVideo(file, setProgress));
          } catch (err) {
            setProblem(err instanceof Error ? err.message : "Upload failed");
          } finally {
            setProgress(null);
            onBusy?.(false);
          }
        }}
      />
      <div className="flex flex-wrap gap-2">
        <label
          htmlFor={id}
          className={buttonClass({ variant: "line", size: "sm" }, "cursor-pointer")}
        >
          {video ? "Replace video" : "Upload MP4"}
        </label>
        {video && (
          <button
            type="button"
            disabled={progress !== null}
            onClick={() => setVideo(null)}
            className={buttonClass({ variant: "text", size: "sm" })}
          >
            Remove video
          </button>
        )}
      </div>
      <span className="text-xs text-muted">{hint}</span>
      {(problem || error) && <p className="text-xs text-danger">{problem || error}</p>}
    </div>
  );
}
