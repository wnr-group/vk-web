"use client";

import clsx from "clsx";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";

const MAX_FILES = 5;
const MAX_BYTES = 10 * 1024 * 1024;
const RESIZE_ABOVE = 4 * 1024 * 1024;
const TYPES: Record<string, string> = {
  "image/jpeg": "image/jpeg",
  "image/jpg": "image/jpeg",
  "image/png": "image/png",
  "application/pdf": "application/pdf",
};
const BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  pdf: "application/pdf",
};

let sequence = 0;

export type UploadedFile = { key: string; name: string };

type Item = {
  id: string;
  name: string;
  size: number;
  type: string;
  preview: string | null;
  progress: number;
  key: string | null;
  error: string | null;
};

function contentType(file: File) {
  return TYPES[file.type] ?? BY_EXTENSION[file.name.split(".").pop()?.toLowerCase() ?? ""] ?? null;
}

function formatSize(bytes: number) {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

async function shrink(file: File, type: string): Promise<Blob> {
  if (type === "application/pdf" || file.size <= RESIZE_ABOVE) return file;
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const scale = Math.min(1, 3000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.88),
  );
  return blob && blob.size < file.size ? blob : file;
}

export function put(url: string, body: Blob, type: string, onProgress: (pct: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", type);
    xhr.upload.onprogress = (e) =>
      e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("Upload failed"));
    xhr.onerror = () => reject(new Error("Upload failed"));
    xhr.send(body);
  });
}

export function OrderFileUpload({
  name = "files",
  inputId,
  variant = "public",
  hint = "JPG, PNG or PDF · up to 10 MB each · max 5 files · stored privately",
  label = "Drag files here or",
  maxFiles = MAX_FILES,
  onChange,
  onBusyChange,
  resetKey,
}: {
  name?: string;
  inputId: string;
  variant?: "public" | "admin" | "photo";
  hint?: string;
  label?: string;
  maxFiles?: number;
  onChange?: (files: UploadedFile[]) => void;
  onBusyChange?: (busy: boolean) => void;
  resetKey?: number;
}) {
  const [items, setItems] = useState<Item[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const previews = useRef(new Set<string>());
  const [lastReset, setLastReset] = useState(resetKey);

  if (resetKey !== lastReset) {
    setLastReset(resetKey);
    setItems([]);
    setMessage(null);
  }

  const uploaded = items
    .filter((i) => i.key && !i.error)
    .map((i) => ({ key: i.key!, name: i.name }));
  const busy = items.some((i) => !i.key && !i.error);

  useEffect(() => onBusyChange?.(busy), [busy, onBusyChange]);
  const serialized = JSON.stringify(uploaded);
  useEffect(() => onChange?.(JSON.parse(serialized) as UploadedFile[]), [serialized, onChange]);
  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const update = (id: string, patch: Partial<Item>) =>
    setItems((list) => list.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  async function start(file: File, item: Item) {
    try {
      const body = await shrink(file, item.type);
      const res = await fetch("/api/uploads/order-file", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: item.type, size: body.size }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        key?: string;
        uploadUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.key || !data.uploadUrl)
        throw new Error(data.error ?? "Upload failed. Please try again.");
      await put(data.uploadUrl, body, item.type, (progress) => update(item.id, { progress }));
      update(item.id, { key: data.key, progress: 100, size: body.size });
    } catch (error) {
      update(item.id, {
        error: error instanceof Error ? error.message : "Upload failed. Please try again.",
      });
    }
  }

  function add(list: FileList | null) {
    if (!list?.length) return;
    setMessage(null);
    const room = maxFiles - items.filter((i) => !i.error).length;
    const files = Array.from(list);
    if (files.length > room) setMessage(`You can attach up to ${maxFiles} files.`);
    const next: { file: File; item: Item }[] = [];
    for (const file of files.slice(0, Math.max(0, room))) {
      const type = contentType(file);
      if (!type) {
        setMessage(`“${file.name}” is not a JPG, PNG or PDF file.`);
        continue;
      }
      if (type === "application/pdf" && file.size > MAX_BYTES) {
        setMessage(`“${file.name}” is larger than 10 MB.`);
        continue;
      }
      const preview = type.startsWith("image/") ? URL.createObjectURL(file) : null;
      if (preview) previews.current.add(preview);
      next.push({
        file,
        item: {
          id: `file-${++sequence}`,
          name: file.name.slice(0, 120),
          size: file.size,
          type,
          preview,
          progress: 0,
          key: null,
          error: null,
        },
      });
    }
    setItems((current) => [...current, ...next.map((n) => n.item)]);
    next.forEach((n) => void start(n.file, n.item));
  }

  function remove(id: string) {
    setItems((list) => list.filter((i) => i.id !== id));
  }

  const picker = (id: string, capture?: boolean) => (
    <input
      id={id}
      type="file"
      multiple={!capture}
      accept={capture ? "image/*" : "image/jpeg,image/png,application/pdf"}
      capture={capture ? "environment" : undefined}
      className="sr-only"
      onChange={(e) => {
        add(e.currentTarget.files);
        e.currentTarget.value = "";
      }}
    />
  );

  return (
    <div className="flex flex-col gap-3">
      <input type="hidden" name={name} value={serialized} />

      {variant === "photo" ? (
        <label htmlFor={inputId} className={buttonClass({ variant: "line" }, "relative")}>
          <Icon name="camera" />
          {label}
          {picker(inputId, true)}
        </label>
      ) : (
        <label
          htmlFor={inputId}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            add(e.dataTransfer.files);
          }}
          className={clsx(
            "relative cursor-pointer flex-col items-center text-center",
            variant === "public"
              ? "hidden gap-2 rounded-xl border-2 border-dashed p-8 sm:flex"
              : "flex flex-row gap-2.5 rounded-[10px] border-[1.5px] border-dashed p-3 text-left text-sm",
            dragging ? "border-gold bg-highlight" : "border-[#CDB89B] bg-[#FFF9EE]",
          )}
        >
          <Icon name="upload" size={variant === "public" ? "l" : "m"} className="text-gold-text" />
          {variant === "public" ? (
            <>
              <span className="font-semibold">
                {label} <span className="text-gold-text underline">browse</span>
              </span>
              <span className="text-[13px] text-muted">{hint}</span>
            </>
          ) : (
            <span>
              {label} <span className="text-muted">({hint})</span>
            </span>
          )}
          {picker(inputId)}
        </label>
      )}

      {variant === "public" && (
        <div className="grid grid-cols-2 gap-2.5 sm:hidden">
          <label
            htmlFor={`${inputId}-camera`}
            className="relative flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-line bg-card px-2.5 py-5 text-center"
          >
            <Icon name="camera" size="l" className="text-gold-text" />
            <span className="text-sm font-semibold">Take photo</span>
            {picker(`${inputId}-camera`, true)}
          </label>
          <label
            htmlFor={`${inputId}-mobile`}
            className="relative flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-line bg-card px-2.5 py-5 text-center"
          >
            <Icon name="upload" size="l" className="text-gold-text" />
            <span className="text-sm font-semibold">Choose file</span>
            {picker(`${inputId}-mobile`)}
          </label>
          <span className="col-span-2 text-xs text-muted">{hint}</span>
        </div>
      )}

      {message && (
        <p role="alert" className="text-sm text-danger">
          {message}
        </p>
      )}

      {items.length > 0 && (
        <ul className="flex flex-col gap-2" aria-label="Attached files">
          {items.map((item) => (
            <li
              key={item.id}
              className={clsx(
                "flex items-center gap-3 rounded-[10px] border bg-white px-3 py-2.5",
                item.error ? "border-danger-line" : "border-line",
              )}
            >
              {item.preview ? (
                <Image
                  src={item.preview}
                  alt={`${item.name} preview`}
                  width={44}
                  height={44}
                  unoptimized
                  className="size-11 shrink-0 rounded-md object-cover"
                />
              ) : (
                <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-[#9A3324] text-[11px] font-bold text-white">
                  PDF
                </span>
              )}
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="truncate text-sm font-semibold">{item.name}</span>
                {item.error ? (
                  <span className="text-xs text-danger">{item.error}</span>
                ) : item.key ? (
                  <span className="text-xs text-muted">{formatSize(item.size)} · uploaded</span>
                ) : (
                  <span
                    className="h-1.5 overflow-hidden rounded-full bg-[#EFE5D6]"
                    role="progressbar"
                    aria-label={`Uploading ${item.name}`}
                    aria-valuenow={item.progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <span
                      className="block h-full bg-gold transition-[width]"
                      style={{ width: `${item.progress}%` }}
                    />
                  </span>
                )}
              </div>
              {!item.key && !item.error ? (
                <span className="text-[13px] text-muted">{item.progress}%</span>
              ) : (
                <button
                  type="button"
                  onClick={() => remove(item.id)}
                  aria-label={`Remove ${item.name}`}
                  className="min-h-9 cursor-pointer rounded-lg border-0 bg-transparent px-1 text-sm font-semibold text-gold-text hover:text-wood"
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
