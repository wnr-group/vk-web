"use client";

import type { BannerPlacement, FaqPage } from "@prisma/client";
import Image from "next/image";
import { useActionState, useState, useTransition } from "react";
import {
  saveBannerAction,
  saveFaqAction,
  saveHomeRowsAction,
  saveSiteImageAction,
  saveStatsAction,
} from "@/app/admin/(panel)/content/actions";
import { buttonClass } from "@/components/ui/button";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/field";
import { Icon } from "@/components/ui/icons";
import { SubmitButton } from "@/components/ui/submit-button";
import type { MediaFolder } from "@/lib/files";
import { FormStatus } from "@/components/admin/form-status";
import { idle, type FormState } from "@/lib/forms";
import { put } from "@/components/site/order-file-upload";
import { uploadImage } from "./upload-image";

export function ImagePicker({
  id,
  name,
  folder,
  initial,
  error,
  aspect = "aspect-[16/9]",
}: {
  id: string;
  name: string;
  folder: MediaFolder;
  initial: { key: string; url: string } | null;
  error?: string;
  aspect?: string;
}) {
  const [image, setImage] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  return (
    <div className="flex flex-col gap-2">
      <input type="hidden" name={name} value={image?.key ?? ""} />
      <div
        className={`relative w-full max-w-[360px] overflow-hidden rounded-[10px] border border-line bg-linen ${aspect}`}
      >
        {image ? (
          <Image src={image.url} alt="" fill sizes="360px" className="object-cover" />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-xs text-muted">
            No photo yet
          </span>
        )}
        {busy && (
          <span className="absolute inset-0 flex animate-pulse items-center justify-center bg-white/60 text-sm">
            Uploading…
          </span>
        )}
      </div>
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="sr-only"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          setBusy(true);
          setProblem("");
          try {
            setImage(await uploadImage(file, folder));
          } catch (err) {
            setProblem(err instanceof Error ? err.message : "Upload failed");
          } finally {
            setBusy(false);
            e.target.value = "";
          }
        }}
      />
      <label
        htmlFor={id}
        className={buttonClass({ variant: "line", size: "sm" }, "cursor-pointer self-start")}
      >
        <Icon name="plus" size="s" /> {image ? "Replace photo" : "Upload photo"}
      </label>
      {(problem || error) && <p className="text-xs text-danger">{problem || error}</p>}
    </div>
  );
}

export type BannerValues = {
  id: string;
  title: string;
  subtitle: string | null;
  highlight: string | null;
  imageKey: string | null;
  imageUrl: string | null;
  videoKey: string | null;
  videoUrl: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  isActive: boolean;
  startsAt: string;
  endsAt: string;
};

function VideoPicker({
  id,
  initial,
  error,
}: {
  id: string;
  initial: { key: string; url: string } | null;
  error?: string;
}) {
  const [video, setVideo] = useState(initial);
  const [progress, setProgress] = useState<number | null>(null);
  const [problem, setProblem] = useState("");
  return (
    <div className="flex flex-col gap-2">
      <input type="hidden" name="videoKey" value={video?.key ?? ""} />
      <span className="text-[13px] font-semibold">Background video (optional)</span>
      {video && (
        <video
          src={video.url}
          muted
          loop
          autoPlay
          playsInline
          className="aspect-[16/7] w-full max-w-[360px] rounded-[10px] border border-line object-cover"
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
        className="sr-only"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setProblem("");
          if (file.type !== "video/mp4") return setProblem("Upload an MP4 video.");
          if (file.size > 30 * 1024 * 1024) return setProblem("That video is larger than 30 MB.");
          setProgress(0);
          try {
            const res = await fetch("/api/admin/uploads/video", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ type: file.type, size: file.size }),
            });
            const data = (await res.json()) as { key?: string; uploadUrl?: string; error?: string };
            if (!res.ok || !data.key || !data.uploadUrl)
              throw new Error(data.error ?? "Upload failed");
            await put(data.uploadUrl, file, file.type, setProgress);
            setVideo({ key: data.key, url: `/media/${data.key}` });
          } catch (err) {
            setProblem(err instanceof Error ? err.message : "Upload failed");
          } finally {
            setProgress(null);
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
            onClick={() => setVideo(null)}
            className={buttonClass({ variant: "text", size: "sm" })}
          >
            Remove video
          </button>
        )}
      </div>
      <span className="text-xs text-muted">
        Plays muted on loop behind the slide; the photo shows while it loads and for visitors who
        turn off motion. MP4, up to 30 MB.
      </span>
      {(problem || error) && <p className="text-xs text-danger">{problem || error}</p>}
    </div>
  );
}

export function BannerForm({
  placement,
  banner,
}: {
  placement: BannerPlacement;
  banner: BannerValues | null;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveBannerAction.bind(null, banner?.id ?? null, placement),
    idle,
  );
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const p = banner?.id ?? `new-${placement}`;
  const isTicker = placement === "TICKER";
  const isTile = placement === "HOME_TILE";
  return (
    <form action={action} noValidate className="flex flex-col gap-3">
      {!isTicker && (
        <ImagePicker
          id={`${p}-img`}
          name="imageKey"
          folder="banners"
          initial={
            banner?.imageKey && banner.imageUrl
              ? { key: banner.imageKey, url: banner.imageUrl }
              : null
          }
          error={errors.imageKey}
          aspect={isTile ? "aspect-square max-w-[160px]" : "aspect-[16/7]"}
        />
      )}
      {placement === "HOME_HERO" && (
        <VideoPicker
          id={`${p}-video`}
          initial={
            banner?.videoKey && banner.videoUrl
              ? { key: banner.videoKey, url: banner.videoUrl }
              : null
          }
          error={errors.videoKey}
        />
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {isTicker ? (
          <>
            <Field id={`${p}-title`} label="Text before" hint="e.g. Festive Sale —">
              <Input id={`${p}-title`} name="title" defaultValue={banner?.title} />
            </Field>
            <Field id={`${p}-hl`} label="Gold words" error={errors.highlight}>
              <Input
                id={`${p}-hl`}
                name="highlight"
                defaultValue={banner?.highlight ?? ""}
                invalid={!!errors.highlight}
              />
            </Field>
            <Field id={`${p}-sub`} label="Text after" className="sm:col-span-2">
              <Input id={`${p}-sub`} name="subtitle" defaultValue={banner?.subtitle ?? ""} />
            </Field>
          </>
        ) : (
          <>
            <Field
              id={`${p}-title`}
              label={isTile ? "Label" : "Title"}
              required
              error={errors.title}
            >
              <Input
                id={`${p}-title`}
                name="title"
                defaultValue={banner?.title}
                invalid={!!errors.title}
                required
              />
            </Field>
            {!isTile && (
              <Field id={`${p}-sub`} label="Subtitle">
                <Input id={`${p}-sub`} name="subtitle" defaultValue={banner?.subtitle ?? ""} />
              </Field>
            )}
          </>
        )}
        {!isTile && !isTicker && (
          <Field id={`${p}-cta`} label="Button text">
            <Input id={`${p}-cta`} name="ctaLabel" defaultValue={banner?.ctaLabel ?? ""} />
          </Field>
        )}
        <Field
          id={`${p}-href`}
          label="Link"
          hint="e.g. /products?category=doors"
          error={errors.ctaHref}
        >
          <Input
            id={`${p}-href`}
            name="ctaHref"
            defaultValue={banner?.ctaHref ?? ""}
            invalid={!!errors.ctaHref}
          />
        </Field>
        <Field id={`${p}-from`} label="Show from (optional)">
          <Input
            id={`${p}-from`}
            name="startsAt"
            type="date"
            defaultValue={banner?.startsAt ?? ""}
          />
        </Field>
        <Field id={`${p}-to`} label="Show until (optional)" error={errors.endsAt}>
          <Input
            id={`${p}-to`}
            name="endsAt"
            type="date"
            defaultValue={banner?.endsAt ?? ""}
            invalid={!!errors.endsAt}
          />
        </Field>
      </div>
      <Checkbox
        id={`${p}-on`}
        name="isActive"
        label="Show on the website"
        defaultChecked={banner?.isActive ?? true}
      />
      <FormStatus state={state} />
      <SubmitButton size="sm" className="self-start" disabled={pending}>
        {pending ? "Saving…" : banner ? "Save" : "Add"}
      </SubmitButton>
    </form>
  );
}

export function FaqForm({
  page,
  faq,
}: {
  page: FaqPage;
  faq: { id: string; question: string; answer: string; isActive: boolean } | null;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveFaqAction.bind(null, faq?.id ?? null, page),
    idle,
  );
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const p = faq?.id ?? `new-faq-${page}`;
  return (
    <form action={action} noValidate className="flex flex-col gap-3">
      <Field id={`${p}-q`} label="Question" required error={errors.question}>
        <Input
          id={`${p}-q`}
          name="question"
          defaultValue={faq?.question}
          invalid={!!errors.question}
          required
        />
      </Field>
      <Field id={`${p}-a`} label="Answer" required error={errors.answer}>
        <Textarea
          id={`${p}-a`}
          name="answer"
          defaultValue={faq?.answer}
          invalid={!!errors.answer}
          required
        />
      </Field>
      <Checkbox
        id={`${p}-on`}
        name="isActive"
        label="Show on the website"
        defaultChecked={faq?.isActive ?? true}
      />
      <FormStatus state={state} />
      <SubmitButton size="sm" className="self-start" disabled={pending}>
        {pending ? "Saving…" : faq ? "Save" : "Add question"}
      </SubmitButton>
    </form>
  );
}

export function StatsForm({
  stats,
}: {
  stats: { years: string; craftsmen: string; piecesDelivered: string; wholesalePartners: string };
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveStatsAction, idle);
  const fields = [
    ["years", "Years of mastery"],
    ["craftsmen", "Skilled craftsmen"],
    ["piecesDelivered", "Pieces delivered"],
    ["wholesalePartners", "Wholesale partners"],
  ] as const;
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-4">
        {fields.map(([k, label]) => (
          <Field key={k} id={`stat-${k}`} label={label}>
            <Input id={`stat-${k}`} name={k} defaultValue={stats[k]} />
          </Field>
        ))}
      </div>
      <FormStatus state={state} />
      <SubmitButton size="sm" className="self-start" disabled={pending}>
        {pending ? "Saving…" : "Save stats"}
      </SubmitButton>
    </form>
  );
}

export function HomeRowsForm({
  rows,
  categorySlugs,
}: {
  rows: { title: string; href: string; categorySlugs: string[] }[];
  categorySlugs: string[];
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveHomeRowsAction, idle);
  return (
    <form action={action} className="flex flex-col gap-3">
      <Field
        id="home-rows"
        label="Product rows on the home page"
        hint={`One row per line: Title | /link | category slugs. Available slugs: ${categorySlugs.join(", ")}`}
      >
        <Textarea
          id="home-rows"
          name="rows"
          defaultValue={rows
            .map((r) => `${r.title} | ${r.href} | ${r.categorySlugs.join(", ")}`)
            .join("\n")}
          className="min-h-24 font-mono text-[13px]"
          aria-describedby="home-rows-hint"
        />
      </Field>
      <FormStatus state={state} />
      <SubmitButton size="sm" className="self-start" disabled={pending}>
        {pending ? "Saving…" : "Save rows"}
      </SubmitButton>
    </form>
  );
}

export function SiteImageSlot({
  slot,
  label,
  initial,
}: {
  slot: string;
  label: string;
  initial: { key: string; url: string } | null;
}) {
  const [image, setImage] = useState(initial);
  const [message, setMessage] = useState<FormState>(idle);
  const [saving, startSaving] = useTransition();
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-col gap-2 rounded-[10px] border border-line bg-white p-3">
      <span className="text-[13px] font-semibold">{label}</span>
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-linen">
        {image ? (
          <Image src={image.url} alt="" fill sizes="240px" className="object-cover" />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-xs text-muted">
            Not set
          </span>
        )}
        {(busy || saving) && (
          <span className="absolute inset-0 flex animate-pulse items-center justify-center bg-white/60 text-sm">
            Saving…
          </span>
        )}
      </div>
      <input
        id={`slot-${slot}`}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="sr-only"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setBusy(true);
          try {
            const uploaded = await uploadImage(file, "site");
            startSaving(async () => {
              const result = await saveSiteImageAction(slot, uploaded.key);
              setMessage(result);
              if (result.status === "success") setImage(uploaded);
            });
          } catch (err) {
            setMessage({
              status: "error",
              message: err instanceof Error ? err.message : "Upload failed",
              at: Date.now(),
            });
          } finally {
            setBusy(false);
          }
        }}
      />
      <label
        htmlFor={`slot-${slot}`}
        className={buttonClass({ variant: "line", size: "sm" }, "cursor-pointer")}
      >
        {image ? "Replace" : "Upload"}
      </label>
      <FormStatus state={message} />
    </div>
  );
}
