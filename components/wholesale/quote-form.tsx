"use client";

import Image from "next/image";
import { useActionState, useState, useTransition } from "react";
import { removeFromQuoteListAction, submitQuoteAction } from "@/app/(wholesale)/wholesale/actions";
import { OrderFileUpload } from "@/components/site/order-file-upload";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Divider, PhotoPlaceholder } from "@/components/ui/primitives";
import { SubmitButton } from "@/components/ui/submit-button";
import { Table, Td, Th } from "@/components/ui/table";
import { idle, type FormState } from "@/lib/forms";
import { isBelowMoq, REPLY_CHANNEL_LABELS } from "@/lib/wholesale";

type Line = {
  productId: string | null;
  name: string;
  spec: string | null;
  moq: number | null;
  unit: string | null;
  moqText: string | null;
  quantity: number;
  imageUrl: string | null;
};

function RemoveButton({ productId, name }: { productId: string; name: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="text"
      size="sm"
      disabled={pending}
      aria-label={`Remove ${name}`}
      onClick={() => start(async () => void (await removeFromQuoteListAction(productId)))}
    >
      Remove
    </Button>
  );
}

export function QuoteForm({ lines, businessName }: { lines: Line[]; businessName: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitQuoteAction, idle);
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const values = state.status === "error" ? (state.values ?? {}) : {};
  const [quantities, setQuantities] = useState(() =>
    Object.fromEntries(lines.map((l) => [l.productId ?? "", String(l.quantity)])),
  );
  const [uploading, setUploading] = useState(false);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <form action={action} noValidate className="flex flex-wrap items-start gap-7">
      <div className="flex min-w-0 flex-[999_1_620px] flex-col gap-[18px]">
        {state.status === "error" && (
          <div
            role="alert"
            className="rounded-[10px] bg-chip-bad px-3.5 py-3 text-sm text-[#6E2216]"
          >
            {state.message}
          </div>
        )}
        <Card className="overflow-x-auto">
          <Table>
            <thead>
              <tr>
                <Th>Product</Th>
                <Th>MOQ</Th>
                <Th className="w-[150px]">Quantity</Th>
                <Th className="w-[90px]">
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l, i) => {
                const id = l.productId ?? "";
                const n = Number(quantities[id]);
                const below = Number.isInteger(n) && n > 0 && isBelowMoq(n, l.moq);
                const error = errors[`lines.${i}.quantity`];
                return (
                  <tr key={id || l.name}>
                    <Td>
                      <div className="flex items-center gap-3">
                        {l.imageUrl ? (
                          <Image
                            src={l.imageUrl}
                            alt={l.name}
                            width={52}
                            height={52}
                            className="size-[52px] flex-none rounded-lg object-cover"
                          />
                        ) : (
                          <PhotoPlaceholder className="size-[52px] flex-none rounded-lg">
                            {" "}
                          </PhotoPlaceholder>
                        )}
                        <div className="flex flex-col">
                          <span className="font-semibold">{l.name}</span>
                          {l.spec && <span className="text-xs text-muted">{l.spec}</span>}
                        </div>
                      </div>
                    </Td>
                    <Td className="text-muted">{l.moqText ?? "—"}</Td>
                    <Td>
                      <input type="hidden" name="productId" value={id} />
                      <label htmlFor={`wq-${i}`} className="sr-only">
                        Quantity for {l.name}
                      </label>
                      <Input
                        id={`wq-${i}`}
                        name="quantity"
                        inputMode="numeric"
                        value={quantities[id] ?? ""}
                        invalid={!!error}
                        onChange={(e) =>
                          setQuantities((q) => ({
                            ...q,
                            [id]: e.target.value.replace(/\D/g, "").slice(0, 7),
                          }))
                        }
                        className="min-h-10"
                      />
                      {l.unit && <span className="text-xs text-muted">{l.unit}</span>}
                      {(error || below) && (
                        <p className={`text-xs ${error ? "text-danger" : "text-[#8A6216]"}`}>
                          {error ?? `Below MOQ of ${l.moqText}`}
                        </p>
                      )}
                    </Td>
                    <Td>{id && <RemoveButton productId={id} name={l.name} />}</Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </Card>
        <ButtonLink href="/wholesale" variant="line" size="sm" className="self-start">
          + Add more products
        </ButtonLink>
        <Card className="flex flex-col gap-3.5 p-[22px]">
          <h2 className="text-xl">Request details</h2>
          <Field id="wq-note" label="Note for VK" error={errors.note}>
            <Textarea
              id="wq-note"
              name="note"
              rows={3}
              defaultValue={values.note}
              placeholder="Project name, finish, any brand or grade preference…"
            />
          </Field>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
            <Field id="wq-loc" label="Delivery location" error={errors.deliveryLocation}>
              <Input id="wq-loc" name="deliveryLocation" defaultValue={values.deliveryLocation} />
            </Field>
            <Field id="wq-by" label="Required by" error={errors.requiredBy}>
              <Input
                id="wq-by"
                name="requiredBy"
                type="date"
                min={today}
                defaultValue={values.requiredBy}
                invalid={!!errors.requiredBy}
              />
            </Field>
            <Field id="wq-c" label="Reply on">
              <Select
                id="wq-c"
                name="replyChannel"
                defaultValue={values.replyChannel || "EMAIL_WHATSAPP"}
              >
                {Object.entries(REPLY_CHANNEL_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <OrderFileUpload
            inputId="wq-file"
            maxFiles={3}
            label="Attach a BOQ or drawing (optional) —"
            hint="PDF, JPG or PNG · up to 10 MB each · max 3 files"
            onBusyChange={setUploading}
          />
          {errors.files && <p className="text-xs text-danger">{errors.files}</p>}
        </Card>
      </div>
      <aside className="flex flex-[1_1_320px] flex-col gap-3.5 rounded-xl border border-line bg-card p-[22px]">
        <h2 className="text-xl">Summary</h2>
        <div className="flex justify-between">
          <span className="text-muted">Products</span>
          <strong>{lines.length}</strong>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-muted">Buyer</span>
          <span className="text-right">{businessName}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted">Price</span>
          <Chip tone="gold">On quote</Chip>
        </div>
        <Divider />
        <SubmitButton block disabled={pending || uploading}>
          {pending ? "Sending…" : uploading ? "Uploading…" : "Send Get Quote request"}
        </SubmitButton>
        <p className="text-sm text-muted">
          Your request is saved and emailed to VK. You’ll get a confirmation email, and can follow
          it under “My quote requests”.
        </p>
      </aside>
    </form>
  );
}
