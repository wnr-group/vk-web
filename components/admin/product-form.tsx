"use client";

import { SubmitButton } from "@/components/ui/submit-button";
import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { useActionState, useRef, useState, type ReactNode } from "react";
import { saveProductAction } from "@/app/admin/(panel)/products/actions";
import { Button, buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/field";
import { Icon } from "@/components/ui/icons";
import { idle, type FormState } from "@/lib/forms";
import { slugify } from "@/lib/slug";
import { uploadImage } from "./upload-image";
import { keepValuesOnSubmit } from "@/lib/keep-values";
import { VideoPicker } from "./video-picker";

export type ProductFormValues = {
  id: string | null;
  name: string;
  slug: string;
  categoryId: string;
  sku: string;
  summary: string;
  description: string;
  specs: { k: string; v: string }[];
  images: { key: string; alt: string; url: string }[];
  video: { key: string; url: string } | null;
  tagIds: string[];
  filterValues: string[];
  status: "PUBLISHED" | "HIDDEN";
  isFeatured: boolean;
  inCatalogue: boolean;
  inWholesale: boolean;
  inFurnished: boolean;
  inSemiFurnished: boolean;
  catalogPriceFrom: string;
  catalogPriceUnit: string;
  catalogPriceIsFrom: boolean;
  moq: string;
  moqUnit: string;
  furnishedPriceMode: "FIXED" | "QUOTE" | "";
  furnishedPrice: string;
  stock: string;
  shippingNote: string;
  dispatchDays: string;
  semiBasePrice: string;
  semiPolishPrice: string;
  semiPolishExtraDays: string;
  hsnCode: string;
  gstRatePct: string;
  weightKg: string;
};

type Option = { id: string; name: string };
type CategoryOption = Option & { filterGroups: { name: string; options: string[] }[] };

function Section({
  title,
  children,
  aside,
}: {
  title: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg">{title}</h2>
        {aside}
      </div>
      {children}
    </Card>
  );
}

function ChannelCard({
  name,
  title,
  description,
  checked,
  onChange,
  children,
}: {
  name: string;
  title: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  children?: ReactNode;
}) {
  return (
    <div
      className={clsx(
        "rounded-[10px] border-[1.5px] p-4 transition-colors",
        checked ? "border-gold bg-[#FFF9EE]" : "border-line bg-white",
      )}
    >
      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          name={name}
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-0.5 size-5 accent-gold-text"
        />
        <span className="flex flex-col gap-0.5">
          <span className="font-semibold">{title}</span>
          <span className="text-[13px] text-muted">{description}</span>
        </span>
      </label>
      {checked && children && <div className="mt-4 grid gap-3.5 sm:grid-cols-2">{children}</div>}
    </div>
  );
}

export function ProductForm({
  values,
  categories,
  tags,
  publicUrl,
}: {
  values: ProductFormValues;
  categories: CategoryOption[];
  tags: (Option & { tone: string })[];
  publicUrl: string | null;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveProductAction.bind(null, values.id),
    idle,
  );
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const [name, setName] = useState(values.name);
  const [slug, setSlug] = useState(values.slug);
  const [slugTouched, setSlugTouched] = useState(!!values.id);
  const [images, setImages] = useState(values.images);
  const [specs, setSpecs] = useState(values.specs.length ? values.specs : [{ k: "", v: "" }]);
  const [channels, setChannels] = useState({
    inCatalogue: values.inCatalogue,
    inWholesale: values.inWholesale,
    inFurnished: values.inFurnished,
    inSemiFurnished: values.inSemiFurnished,
  });
  const [mode, setMode] = useState(values.furnishedPriceMode);
  const [categoryId, setCategoryId] = useState(values.categoryId);
  const filterGroups = categories.find((c) => c.id === categoryId)?.filterGroups ?? [];
  const [uploading, setUploading] = useState(0);
  const [videoBusy, setVideoBusy] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  const err = (key: string) => errors[key];

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    setUploadError("");
    setUploading((n) => n + files.length);
    for (const file of Array.from(files)) {
      try {
        const uploaded = await uploadImage(file, "products");
        setImages((list) => [...list, { ...uploaded, alt: "" }]);
      } catch (e) {
        setUploadError(e instanceof Error ? e.message : "Upload failed");
      } finally {
        setUploading((n) => n - 1);
      }
    }
    if (fileInput.current) fileInput.current.value = "";
  }

  function move<T>(list: T[], index: number, dir: -1 | 1) {
    const next = [...list];
    const target = index + dir;
    if (target < 0 || target >= next.length) return list;
    [next[index], next[target]] = [next[target], next[index]];
    return next;
  }

  const cleanSpecs = specs.filter((s) => s.k.trim() && s.v.trim());

  return (
    <form
      action={action}
      onSubmit={keepValuesOnSubmit(action)}
      noValidate
      className="flex flex-col gap-6 lg:flex-row lg:items-start"
    >
      <input
        type="hidden"
        name="images"
        value={JSON.stringify(images.map(({ key, alt }) => ({ key, alt })))}
      />
      <input type="hidden" name="specs" value={JSON.stringify(cleanSpecs)} />

      <div className="flex min-w-0 flex-[2_1_0] flex-col gap-6">
        <Section title="Basics">
          <Field id="p-name" label="Product name" required error={err("name")}>
            <Input
              id="p-name"
              name="name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!slugTouched) setSlug(slugify(e.target.value));
              }}
              invalid={!!err("name")}
              required
            />
          </Field>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <Field id="p-cat" label="Category" required error={err("categoryId")}>
              <Select
                id="p-cat"
                name="categoryId"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                invalid={!!err("categoryId")}
                required
              >
                <option value="">Choose…</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="p-sku" label="SKU / code" error={err("sku")}>
              <Input id="p-sku" name="sku" defaultValue={values.sku} />
            </Field>
          </div>
          <Field
            id="p-slug"
            label="Web address"
            hint={`/products/${slug || "…"}`}
            error={err("slug")}
          >
            <Input
              id="p-slug"
              name="slug"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(slugify(e.target.value));
              }}
              invalid={!!err("slug")}
              aria-describedby="p-slug-hint"
            />
          </Field>
          <Field
            id="p-summary"
            label="Short spec line"
            hint="Shown under the name on cards, e.g. Teak · 24 × 24 in · polished"
            error={err("summary")}
          >
            <Input
              id="p-summary"
              name="summary"
              defaultValue={values.summary}
              aria-describedby="p-summary-hint"
            />
          </Field>
          <Field id="p-desc" label="Description" error={err("description")}>
            <Textarea
              id="p-desc"
              name="description"
              defaultValue={values.description}
              className="min-h-[120px]"
            />
          </Field>
        </Section>

        <Section
          title="Photos"
          aside={
            <>
              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                multiple
                className="sr-only"
                id="p-photos"
                onChange={(e) => addFiles(e.target.files)}
              />
              <label
                htmlFor="p-photos"
                className={buttonClass({ variant: "line", size: "sm" }, "cursor-pointer")}
              >
                <Icon name="plus" size="s" /> Add photos
              </label>
            </>
          }
        >
          {images.length === 0 && uploading === 0 ? (
            <p className="text-sm text-muted">
              No photos yet. The first photo is the main one; the second shows when a customer
              hovers the card.
            </p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {images.map((img, i) => (
                <li
                  key={img.key}
                  className="flex gap-3 rounded-[10px] border border-line bg-white p-2.5"
                >
                  <span className="relative block size-20 shrink-0 overflow-hidden rounded-lg bg-linen">
                    <Image src={img.url} alt="" fill sizes="80px" className="object-cover" />
                    {i === 0 && (
                      <span className="absolute top-1 left-1 rounded bg-espresso/80 px-1.5 text-[10px] font-semibold text-cream">
                        Main
                      </span>
                    )}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <label className="sr-only" htmlFor={`alt-${i}`}>
                      Photo {i + 1} description
                    </label>
                    <input
                      id={`alt-${i}`}
                      value={img.alt}
                      placeholder="Describe the photo (for accessibility)"
                      onChange={(e) =>
                        setImages((list) =>
                          list.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)),
                        )
                      }
                      className="min-h-9 rounded-md border border-input-line px-2 text-[13px]"
                    />
                    <span className="flex gap-1">
                      <button
                        type="button"
                        aria-label="Move earlier"
                        disabled={i === 0}
                        onClick={() => setImages((l) => move(l, i, -1))}
                        className="min-h-8 cursor-pointer rounded border border-line px-2 text-sm disabled:opacity-40"
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        aria-label="Move later"
                        disabled={i === images.length - 1}
                        onClick={() => setImages((l) => move(l, i, 1))}
                        className="min-h-8 cursor-pointer rounded border border-line px-2 text-sm disabled:opacity-40"
                      >
                        →
                      </button>
                      <button
                        type="button"
                        onClick={() => setImages((l) => l.filter((_, j) => j !== i))}
                        className="ml-auto min-h-8 cursor-pointer rounded px-2 text-[13px] font-semibold text-danger"
                      >
                        Remove
                      </button>
                    </span>
                  </span>
                </li>
              ))}
              {uploading > 0 && (
                <li className="flex min-h-[100px] animate-pulse items-center justify-center rounded-[10px] bg-line text-sm text-muted">
                  Uploading {uploading}…
                </li>
              )}
            </ul>
          )}
          {uploadError && (
            <p role="alert" className="text-sm text-danger">
              {uploadError}
            </p>
          )}
          <p className="text-xs text-muted">
            Photos are resized in your browser before upload. JPG, PNG, WebP or AVIF.
          </p>
        </Section>

        <Section title="Video">
          <VideoPicker
            id="p-video"
            initial={values.video}
            error={err("videoKey")}
            onBusy={setVideoBusy}
            hint="Optional. Shows with the photos on the product page. MP4, up to 30 MB; short clips load faster and use less storage. Save the product to publish it."
          />
        </Section>

        <Section
          title="Specification"
          aside={
            <Button
              variant="text"
              size="sm"
              onClick={() => setSpecs((s) => [...s, { k: "", v: "" }])}
            >
              + Add row
            </Button>
          }
        >
          <div className="flex flex-col gap-2">
            {specs.map((row, i) => (
              <div key={i} className="flex gap-2">
                <input
                  aria-label={`Spec ${i + 1} name`}
                  value={row.k}
                  placeholder="e.g. Wood"
                  onChange={(e) =>
                    setSpecs((s) => s.map((x, j) => (j === i ? { ...x, k: e.target.value } : x)))
                  }
                  className="min-h-10 w-2/5 rounded-lg border border-input-line px-3 text-sm"
                />
                <input
                  aria-label={`Spec ${i + 1} value`}
                  value={row.v}
                  placeholder="e.g. Seasoned teak"
                  onChange={(e) =>
                    setSpecs((s) => s.map((x, j) => (j === i ? { ...x, v: e.target.value } : x)))
                  }
                  className="min-h-10 flex-1 rounded-lg border border-input-line px-3 text-sm"
                />
                <button
                  type="button"
                  aria-label={`Remove spec ${i + 1}`}
                  onClick={() => setSpecs((s) => s.filter((_, j) => j !== i))}
                  className="min-h-10 cursor-pointer rounded-lg px-2 text-danger"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </Section>

        {filterGroups.length > 0 && (
          <Section title="Catalogue filters">
            {filterGroups.map((g) => (
              <fieldset key={g.name} className="flex flex-col gap-2">
                <legend className="mb-1 text-[13px] font-semibold">{g.name}</legend>
                <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                  {g.options.map((o) => (
                    <label key={o} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        name="filterValues"
                        value={o}
                        defaultChecked={values.filterValues.includes(o)}
                        className="size-4 accent-gold-text"
                      />
                      {o}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
            <p className="text-xs text-muted">
              Customers filtering the catalogue by these values will find this product.
            </p>
          </Section>
        )}

        <Section title="Where it shows">
          {err("inCatalogue") && <p className="text-sm text-danger">{err("inCatalogue")}</p>}
          <ChannelCard
            name="inCatalogue"
            title="Public catalogue (Products & Carvings)"
            description="Shown on /products with an enquiry form"
            checked={channels.inCatalogue}
            onChange={(v) => setChannels((c) => ({ ...c, inCatalogue: v }))}
          >
            <Field
              id="p-cpf"
              label="Catalogue price (₹)"
              hint="Leave empty to show Furnished/Semi price or “Price on request”"
              error={err("catalogPriceFrom")}
            >
              <Input
                id="p-cpf"
                name="catalogPriceFrom"
                inputMode="decimal"
                defaultValue={values.catalogPriceFrom}
                invalid={!!err("catalogPriceFrom")}
              />
            </Field>
            <Field id="p-cpu" label="Per (unit)" hint="e.g. sheet — shows “₹3,400 / sheet”">
              <Input id="p-cpu" name="catalogPriceUnit" defaultValue={values.catalogPriceUnit} />
            </Field>
            <Checkbox
              id="p-cpi"
              name="catalogPriceIsFrom"
              label="Show as “From ₹…” (made to size)"
              defaultChecked={values.catalogPriceIsFrom}
            />
          </ChannelCard>
          <ChannelCard
            name="inWholesale"
            title="Wholesale catalogue"
            description="Buyers see it without prices and can request a quote"
            checked={channels.inWholesale}
            onChange={(v) => setChannels((c) => ({ ...c, inWholesale: v }))}
          >
            <Field id="p-moq" label="Minimum order qty" error={err("moq")}>
              <Input
                id="p-moq"
                name="moq"
                inputMode="numeric"
                defaultValue={values.moq}
                invalid={!!err("moq")}
              />
            </Field>
            <Field id="p-moqu" label="Unit" hint="e.g. sheets, pcs">
              <Input id="p-moqu" name="moqUnit" defaultValue={values.moqUnit} />
            </Field>
          </ChannelCard>
          <ChannelCard
            name="inFurnished"
            title="Custom-made › Furnished"
            description="Fully finished, ready to ship — fixed price (buy online) or Get Quote"
            checked={channels.inFurnished}
            onChange={(v) => setChannels((c) => ({ ...c, inFurnished: v }))}
          >
            <fieldset className="flex flex-col gap-2 sm:col-span-2">
              <legend className="mb-1 text-[13px] font-semibold">Price type</legend>
              <div className="flex flex-wrap gap-4 text-sm">
                {(["FIXED", "QUOTE"] as const).map((m) => (
                  <label key={m} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="furnishedPriceMode"
                      value={m}
                      checked={mode === m}
                      onChange={() => setMode(m)}
                      className="size-4 accent-gold-text"
                    />
                    {m === "FIXED" ? "Fixed price" : "Get Quote"}
                  </label>
                ))}
              </div>
              {err("furnishedPriceMode") && (
                <p className="text-xs text-danger">{err("furnishedPriceMode")}</p>
              )}
            </fieldset>
            <Field
              id="p-fp"
              label={mode === "QUOTE" ? "Guide price (₹, optional)" : "Price (₹, incl. GST)"}
              error={err("furnishedPrice")}
            >
              <Input
                id="p-fp"
                name="furnishedPrice"
                inputMode="decimal"
                defaultValue={values.furnishedPrice}
                invalid={!!err("furnishedPrice")}
              />
            </Field>
            <Field id="p-stock" label="In stock" hint="Empty = made to order" error={err("stock")}>
              <input type="hidden" name="stockWas" value={values.stock} />
              <Input
                id="p-stock"
                name="stock"
                inputMode="numeric"
                defaultValue={values.stock}
                invalid={!!err("stock")}
              />
            </Field>
            <Field id="p-ship" label="Shipping note">
              <Input id="p-ship" name="shippingNote" defaultValue={values.shippingNote} />
            </Field>
            <Field id="p-dd" label="Dispatch in (working days)" error={err("dispatchDays")}>
              <Input
                id="p-dd"
                name="dispatchDays"
                inputMode="numeric"
                defaultValue={values.dispatchDays}
                invalid={!!err("dispatchDays")}
              />
            </Field>
          </ChannelCard>
          <ChannelCard
            name="inSemiFurnished"
            title="Custom-made › Semi-Furnished"
            description="Carved to the polishing stage — customer chooses Polish Yes / No"
            checked={channels.inSemiFurnished}
            onChange={(v) => setChannels((c) => ({ ...c, inSemiFurnished: v }))}
          >
            <p className="col-span-full text-xs text-muted">
              Uses Semi-Furnished pricing. You can also change every piece at once on{" "}
              <Link href="/admin/pricing?tab=semi">Custom-made pricing — set prices →</Link>
            </p>
            <Field id="p-sb" label="Base price (₹)" error={err("semiBasePrice")}>
              <Input
                id="p-sb"
                name="semiBasePrice"
                inputMode="decimal"
                defaultValue={values.semiBasePrice}
                invalid={!!err("semiBasePrice")}
              />
            </Field>
            <Field id="p-sp" label="Polishing (₹)" error={err("semiPolishPrice")}>
              <Input
                id="p-sp"
                name="semiPolishPrice"
                inputMode="decimal"
                defaultValue={values.semiPolishPrice}
                invalid={!!err("semiPolishPrice")}
              />
            </Field>
            <Field id="p-se" label="Extra days if polished" error={err("semiPolishExtraDays")}>
              <Input
                id="p-se"
                name="semiPolishExtraDays"
                inputMode="numeric"
                defaultValue={values.semiPolishExtraDays}
                invalid={!!err("semiPolishExtraDays")}
              />
            </Field>
          </ChannelCard>
        </Section>
      </div>

      <aside className="flex min-w-0 flex-[1_1_0] flex-col gap-6 lg:sticky lg:top-6 lg:max-w-[360px]">
        <Section title="Visibility">
          <div className="flex flex-col gap-2 text-sm">
            {(["PUBLISHED", "HIDDEN"] as const).map((s) => (
              <label key={s} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="status"
                  value={s}
                  defaultChecked={values.status === s}
                  className="size-4 accent-gold-text"
                />
                {s === "PUBLISHED" ? "Published" : "Hidden (draft)"}
              </label>
            ))}
          </div>
          <Checkbox
            id="p-feat"
            name="isFeatured"
            label="Feature first in lists"
            defaultChecked={values.isFeatured}
          />
          {state.status === "error" && (
            <p
              role="alert"
              className="rounded-lg border border-danger-line bg-chip-bad px-3 py-2 text-sm text-danger"
            >
              {state.message}
            </p>
          )}
          {state.status === "success" && (
            <p
              role="status"
              className="rounded-lg border border-[#B9D3B3] bg-[#EEF5EC] px-3 py-2 text-sm text-success"
            >
              ✓ {state.message}
            </p>
          )}
          <SubmitButton block disabled={pending || uploading > 0 || videoBusy}>
            {pending
              ? "Saving…"
              : uploading > 0
                ? "Waiting for photos…"
                : videoBusy
                  ? "Waiting for video…"
                  : "Save product"}
          </SubmitButton>
          {publicUrl && (
            <Link
              href={publicUrl}
              target="_blank"
              className={buttonClass({ variant: "line", size: "sm", block: true })}
            >
              Preview on website ↗
            </Link>
          )}
        </Section>

        <Section title="Tags">
          {tags.length === 0 ? (
            <p className="text-sm text-muted">
              No tags yet —{" "}
              <Link href="/admin/tags" className="text-gold-text">
                create one
              </Link>
              .
            </p>
          ) : (
            <div className="flex flex-col gap-2 text-sm">
              {tags.map((t) => (
                <label key={t.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    name="tagIds"
                    value={t.id}
                    defaultChecked={values.tagIds.includes(t.id)}
                    className="size-4 accent-gold-text"
                  />
                  {t.name}
                </label>
              ))}
            </div>
          )}
          <p className="text-xs text-muted">
            “Premium” products fill the home page Premium Collection and the Masterpieces page.
          </p>
        </Section>

        <Section title="Tax & shipping">
          <div className="grid grid-cols-2 gap-3">
            <Field id="p-hsn" label="HSN code" error={err("hsnCode")}>
              <Input
                id="p-hsn"
                name="hsnCode"
                inputMode="numeric"
                defaultValue={values.hsnCode}
                invalid={!!err("hsnCode")}
              />
            </Field>
            <Field id="p-gst" label="GST %" error={err("gstRatePct")}>
              <Input
                id="p-gst"
                name="gstRatePct"
                inputMode="decimal"
                defaultValue={values.gstRatePct}
                invalid={!!err("gstRatePct")}
              />
            </Field>
          </div>
          <Field id="p-wt" label="Packed weight (kg)" error={err("weightKg")}>
            <Input
              id="p-wt"
              name="weightKg"
              inputMode="decimal"
              defaultValue={values.weightKg}
              invalid={!!err("weightKg")}
            />
          </Field>
        </Section>
      </aside>
    </form>
  );
}
