import type { Metadata } from "next";
import Link from "next/link";
import {
  FreeOrderSettingsForm,
  FurnishedPricingForm,
  SemiPricingForm,
} from "@/components/admin/pricing-forms";
import { EmptyState, PageBody, PageHeader } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/staff";
import { formatDateTime } from "@/lib/dates";
import { paiseToRupeesInput } from "@/lib/format";
import { readSetting } from "@/lib/services/admin-content";
import { parseFreeOrderSettings } from "@/lib/validation/settings";
import {
  lastPricingChange,
  listFurnishedPricing,
  listSemiPricing,
} from "@/lib/services/admin-pricing";

export const instant = false;

export const metadata: Metadata = { title: "Custom-made pricing" };

const TABS = {
  furnished: "1 · Furnished",
  semi: "2 · Semi-Furnished",
  freeOrder: "3 · Free Order",
} as const;
type Tab = keyof typeof TABS;

export default async function PricingPage({ searchParams }: PageProps<"/admin/pricing">) {
  await requireAdminPage();
  const sp = await searchParams;
  const tab: Tab = sp.tab === "semi" || sp.tab === "freeOrder" ? sp.tab : "furnished";
  const last = await lastPricingChange(tab);

  return (
    <>
      <PageHeader
        title="Custom-made pricing"
        subtitle="Each category keeps its own prices — a change in one never affects another"
      >
        <nav aria-label="Pricing category" className="flex">
          {(Object.keys(TABS) as Tab[]).map((t) => (
            <Link
              key={t}
              href={t === "furnished" ? "/admin/pricing" : `/admin/pricing?tab=${t}`}
              aria-current={t === tab ? "page" : undefined}
              className={`mr-5 border-b-2 px-1 py-3 text-sm font-semibold no-underline ${t === tab ? "border-gold text-espresso" : "border-transparent text-muted hover:text-espresso"}`}
            >
              {TABS[t]}
            </Link>
          ))}
        </nav>
      </PageHeader>
      <PageBody>
        {tab === "furnished" && <Furnished />}
        {tab === "semi" && <Semi />}
        {tab === "freeOrder" && <FreeOrder />}
        <p className="text-xs text-muted">
          {last
            ? `Last changed by ${last.by} · ${formatDateTime(last.at)} · every change is logged.`
            : "Every change is logged."}
        </p>
      </PageBody>
    </>
  );
}

async function Furnished() {
  const rows = await listFurnishedPricing();
  if (rows.length === 0)
    return (
      <EmptyState title="No Furnished products">
        Turn on “Custom-made › Furnished” on a product to price it here.
      </EmptyState>
    );
  return (
    <>
      <p className="text-sm text-muted">
        Furnished items show either a fixed price (can be bought online) or Get Quote (goes to
        enquiry).
      </p>
      <FurnishedPricingForm
        rows={rows.map((r) => ({
          id: r.id,
          version: r.updatedAt.toISOString(),
          name: r.name,
          mode: r.furnishedPriceMode ?? "FIXED",
          price: paiseToRupeesInput(r.furnishedPrice),
          stock: r.stock == null ? "" : String(r.stock),
        }))}
      />
    </>
  );
}

async function Semi() {
  const rows = await listSemiPricing();
  if (rows.length === 0)
    return (
      <EmptyState title="No Semi-Furnished products">
        Turn on “Custom-made › Semi-Furnished” on a product to price it here.
      </EmptyState>
    );
  return (
    <>
      <p className="text-sm text-muted">
        Customers see the base price and choose Polish: Yes / No. Polishing is priced separately per
        product.
      </p>
      <SemiPricingForm
        rows={rows.map((r) => ({
          id: r.id,
          version: r.updatedAt.toISOString(),
          name: r.name,
          base: paiseToRupeesInput(r.semiBasePrice),
          polish: paiseToRupeesInput(r.semiPolishPrice),
          days: r.semiPolishExtraDays == null ? "" : String(r.semiPolishExtraDays),
          basePaise: r.semiBasePrice ?? 0,
          polishPaise: r.semiPolishPrice ?? 0,
        }))}
      />
    </>
  );
}

async function FreeOrder() {
  const s = parseFreeOrderSettings(await readSetting<unknown>("freeOrder"));
  return (
    <>
      <p className="text-sm text-muted">
        Free Orders have no list price — each is quoted after VK reviews the request. These settings
        control what customers see.
      </p>
      <FreeOrderSettingsForm
        values={{
          formMessage: s.formMessage,
          defaultAdvancePct: String(s.defaultAdvancePct),
          minOrderValue: paiseToRupeesInput(s.minOrderValue),
          replyTarget: s.replyTarget,
          kinds: s.kinds.join("\n"),
          woods: s.woods.join("\n"),
          finishes: s.finishes.join("\n"),
          budgets: s.budgets.join("\n"),
        }}
      />
    </>
  );
}
