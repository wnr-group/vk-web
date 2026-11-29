import type { Metadata } from "next";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  BUYER_STATUSES,
  buyerStatusTone,
  Chip,
  ENQUIRY_STATUSES,
  enquiryStatusTone,
  ORDER_STATUSES,
  orderStatusTone,
  PAYMENT_STATUSES,
  paymentStatusTone,
  QUOTE_STATUSES,
  quoteStatusTone,
  WORK_STATUSES,
  workStatusTone,
  type ChipTone,
} from "@/components/ui/chip";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/field";
import { Icon } from "@/components/ui/icons";
import { OptionCard } from "@/components/ui/option-card";
import { pillClass } from "@/components/ui/pill";
import { Container, Kicker, PhotoPlaceholder } from "@/components/ui/primitives";
import { Table, Td, Th } from "@/components/ui/table";
import { getSiteSettings } from "@/lib/services/settings";

export const metadata: Metadata = { title: "Style guide", robots: { index: false, follow: false } };

const colours: { group: string; items: { name: string; hex: string; use: string }[] }[] = [
  {
    group: "Browns",
    items: [
      { name: "Espresso", hex: "#2B1810", use: "Text, dark bands, sidebar" },
      { name: "Bark", hex: "#3B2418", use: "Header menu text" },
      { name: "Wood", hex: "#5A3420", use: "Secondary buttons, brand name" },
      { name: "Walnut", hex: "#7A4A2A", use: "Hero, accents" },
      { name: "Umber", hex: "#4A2A18", use: "Dark hero background" },
      { name: "Footer", hex: "#2E211A", use: "Footer background" },
    ],
  },
  {
    group: "Golds",
    items: [
      { name: "Gold", hex: "#C9973A", use: "Primary action" },
      { name: "Gold text", hex: "#8A6216", use: "Links & kickers on cream" },
      { name: "Gold bright", hex: "#D9AE5C", use: "Kickers on dark" },
      { name: "Gold light", hex: "#E9C77B", use: "Highlights on dark" },
      { name: "Brass", hex: "#A9802F", use: "Header tagline" },
    ],
  },
  {
    group: "Surfaces & lines",
    items: [
      { name: "Cream", hex: "#FAF4EA", use: "Page background" },
      { name: "Ivory", hex: "#FBF7F1", use: "Home background" },
      { name: "Header", hex: "#FBF5EC", use: "Sticky header" },
      { name: "Card", hex: "#FFFDF9", use: "Surfaces" },
      { name: "Sand", hex: "#F6EEE1", use: "Table head, hovers" },
      { name: "Admin", hex: "#F6F1E8", use: "Admin background" },
      { name: "Line", hex: "#E6D8C3", use: "Borders" },
      { name: "Muted", hex: "#6B5644", use: "Secondary text" },
    ],
  },
  {
    group: "Feedback",
    items: [
      { name: "WhatsApp", hex: "#1F7A4D", use: "Chat buttons" },
      { name: "Success", hex: "#245A33", use: "Done / paid" },
      { name: "Danger", hex: "#8A2B1E", use: "Errors, overdue" },
      { name: "Required", hex: "#9A3324", use: "Required * , badges" },
      { name: "Highlight", hex: "#FFF7E6", use: "Selected option" },
    ],
  },
];

const tracks: { name: string; values: readonly string[]; tones: Record<string, ChipTone> }[] = [
  {
    name: "Order status — set by admin, shown to customer",
    values: ORDER_STATUSES,
    tones: orderStatusTone,
  },
  { name: "Work status — set by employee", values: WORK_STATUSES, tones: workStatusTone },
  { name: "Wholesale quote", values: QUOTE_STATUSES, tones: quoteStatusTone },
  { name: "Wholesale buyer account", values: BUYER_STATUSES, tones: buyerStatusTone },
  { name: "Payment", values: PAYMENT_STATUSES, tones: paymentStatusTone },
  { name: "Enquiry", values: ENQUIRY_STATUSES, tones: enquiryStatusTone },
];

export default async function StyleGuidePage() {
  const { images } = await getSiteSettings();
  const photos = [
    { src: images.customFurnished, alt: "Carved pooja mandir" },
    { src: images.customSemi, alt: "Carved jali panel" },
    { src: images.masteryBand, alt: "Craftsman carving wood" },
    { src: images.wholesaleLogin, alt: "Stack of plywood boards" },
  ].filter((p): p is { src: string; alt: string } => Boolean(p.src));
  return (
    <div className="py-14 sm:py-16">
      <Container className="flex flex-col gap-10">
        <div className="flex flex-col gap-2">
          <Kicker>Design direction</Kicker>
          <h1 className="text-[40px] leading-tight">Warm wood-brown, gold &amp; cream</h1>
          <p className="max-w-[720px] text-muted">
            Premium, clean and easy to use on a phone. Serif display (Fraunces) for warmth and
            craft; Inter for everything you read or tap. “Crafted for a Better Tomorrow” appears in
            the header and footer of every page.
          </p>
        </div>

        <section className="flex flex-col gap-6" aria-labelledby="sg-colour">
          <h2 id="sg-colour" className="text-[22px]">
            Colour
          </h2>
          {colours.map((g) => (
            <div key={g.group} className="flex flex-col gap-3">
              <h3 className="font-sans text-sm font-semibold text-muted">{g.group}</h3>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
                {g.items.map((c) => (
                  <Card key={c.name} className="overflow-hidden">
                    <div className="h-[84px] border-b border-line" style={{ background: c.hex }} />
                    <div className="flex flex-col gap-0.5 px-3 py-2.5">
                      <span className="text-sm font-semibold">{c.name}</span>
                      <span className="text-[13px] text-muted">
                        {c.hex} · {c.use}
                      </span>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <Card className="flex flex-col gap-3.5 p-6">
            <h2 className="text-[22px]">Type</h2>
            <div className="font-serif text-5xl leading-none font-bold">Display 48</div>
            <div className="font-serif text-[32px] font-semibold">Heading 32</div>
            <div className="font-serif text-[22px] font-semibold">Heading 22</div>
            <div className="text-[17px]">Body large 17 — Inter regular</div>
            <div className="text-[15px]">Body 15 — forms, tables, admin</div>
            <div className="text-[13px] text-muted">Small 13 — hints and meta</div>
            <Kicker>Kicker 12 · tracked caps</Kicker>
          </Card>

          <Card className="flex flex-col gap-4 p-6">
            <h2 className="text-[22px]">Buttons</h2>
            <div className="flex flex-wrap gap-2.5">
              <Button variant="gold">Primary — Get a Quote</Button>
              <Button variant="dark">Secondary — Add to cart</Button>
              <Button variant="line">Outline</Button>
              <Button variant="whatsapp">
                <Icon name="whatsapp" size="s" />
                WhatsApp
              </Button>
              <Button variant="danger" size="sm">
                Destructive
              </Button>
              <Button variant="text">Text link</Button>
            </div>
            <div className="flex flex-wrap gap-2.5 rounded-[10px] bg-cocoa p-4">
              <Button variant="gold">On dark</Button>
              <Button variant="onDark">Outline on dark</Button>
            </div>
            <p className="text-[13px] text-muted">
              All tap targets are at least 44 px tall. Gold is the one primary action per screen.
            </p>
          </Card>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <Card className="flex flex-col gap-4 p-6">
            <h2 className="text-[22px]">Status chips</h2>
            {tracks.map((t) => (
              <div key={t.name} className="flex flex-col gap-2">
                <span className="text-sm font-semibold">{t.name}</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {t.values.map((v) => (
                    <Chip key={v} tone={t.tones[v]}>
                      {v}
                    </Chip>
                  ))}
                </div>
              </div>
            ))}
            <p className="text-[13px] text-muted">
              The same colour always means the same thing across admin, employee and customer views.
              Each chip carries a text label, so colour is never the only signal.
            </p>
          </Card>

          <Card className="flex flex-col gap-4 p-6">
            <h2 className="text-[22px]">Form fields</h2>
            <Field id="sg-name" label="Your name" required>
              <Input id="sg-name" placeholder="e.g. Ravi Kumar" />
            </Field>
            <Field id="sg-phone" label="Phone (WhatsApp)" error="Enter a 10-digit mobile number">
              <Input
                id="sg-phone"
                defaultValue="98400 1234"
                invalid
                aria-describedby="sg-phone-error"
              />
            </Field>
            <Field id="sg-wood" label="Wood preference" hint="Not sure? We will suggest one.">
              <Select id="sg-wood" defaultValue="" aria-describedby="sg-wood-hint">
                <option value="">Not sure — suggest one</option>
                <option>Teak</option>
                <option>Rosewood</option>
                <option>Plywood + veneer</option>
              </Select>
            </Field>
            <Field id="sg-msg" label="Message">
              <Textarea id="sg-msg" placeholder="Tell us what you need" />
            </Field>
            <Checkbox id="sg-wa" label="Send me updates on WhatsApp" defaultChecked />
          </Card>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <Card className="flex flex-col gap-3 p-6">
            <h2 className="text-[22px]">Option cards</h2>
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-1 text-sm font-semibold">
                Polishing <span className="text-required">*</span> — choose one
              </legend>
              <OptionCard
                name="sg-polish"
                value="no"
                title="No — ship unpolished"
                description="Sanded and ready for your own polish or paint. Ships sooner."
                aside="+ ₹0"
              />
              <OptionCard
                name="sg-polish"
                value="yes"
                title="Yes — VK polishes it"
                description="Melamine polish by our finishing team. Adds 3–4 working days."
                aside="+ ₹6,500"
                defaultChecked
              />
            </fieldset>
          </Card>

          <Card className="flex flex-col gap-4 p-6">
            <h2 className="text-[22px]">Pills, tabs &amp; tables</h2>
            <div className="flex flex-wrap gap-2">
              <span className={pillClass(true)}>All</span>
              <span className={pillClass()}>Plywood</span>
              <span className={pillClass()}>Carvings</span>
              <span className={pillClass()}>Doors</span>
            </div>
            <div className="flex border-b border-line">
              <span className="mr-5 border-b-2 border-gold px-1 py-3 text-sm font-semibold">
                Pending (4)
              </span>
              <span className="mr-5 border-b-2 border-transparent px-1 py-3 text-sm font-semibold text-muted">
                Completed
              </span>
            </div>
            <Table>
              <thead>
                <tr>
                  <Th>Order</Th>
                  <Th>Customer</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <Td className="font-semibold">VK-FO-0142</Td>
                  <Td>Lakshmi R</Td>
                  <Td>
                    <Chip tone="warn">In Production</Chip>
                  </Td>
                </tr>
                <tr>
                  <Td className="font-semibold">VK-OR-0201</Td>
                  <Td>Meena S</Td>
                  <Td>
                    <Chip tone="gold">Shipped</Chip>
                  </Td>
                </tr>
              </tbody>
            </Table>
          </Card>
        </section>

        <Card className="flex flex-col gap-3.5 p-6">
          <h2 className="text-[22px]">Imagery</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {photos.map((p) => (
              <Image
                key={p.src}
                src={p.src}
                alt={p.alt}
                width={400}
                height={300}
                className="h-[150px] w-full rounded-[10px] object-cover"
              />
            ))}
            <PhotoPlaceholder className="h-[150px]">Photo coming</PhotoPlaceholder>
          </div>
          <p className="text-[13px] text-muted">
            Photos come from the site photos set in admin (Home &amp; content). Use 4:3 for
            catalogue cards, 1:1 for detail thumbnails, wide 16:9 for banners.
          </p>
        </Card>
      </Container>
    </div>
  );
}
