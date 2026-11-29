export type CopyField = { key: string; label: string; text: string; long?: boolean };
export type CopyGroup = { id: string; title: string; fields: CopyField[] };

const pairs = (prefix: string, label: string, items: [string, string][]) =>
  items.flatMap(([title, text], i) => [
    { key: `${prefix}.${i + 1}.title`, label: `${label} ${i + 1} — title`, text: title },
    { key: `${prefix}.${i + 1}.text`, label: `${label} ${i + 1} — text`, text, long: true },
  ]);

export const COPY_GROUPS: CopyGroup[] = [
  {
    id: "home",
    title: "Home page",
    fields: [
      {
        key: "home.mastery.text",
        label: "Years of Mastery — text",
        long: true,
        text: "Blending traditional chisel-work with careful finishing, we carve doors, mandirs and panels that honour heritage and live in homes for generations.",
      },
      {
        key: "home.why.1",
        label: "Why choose us 1 ({years} = years)",
        text: "Over {years}\nYears of Expertise",
      },
      {
        key: "home.why.2",
        label: "Why choose us 2 ({craftsmen} = team size)",
        text: "A Team of {craftsmen}\nMaster Carvers",
      },
      { key: "home.why.3", label: "Why choose us 3", text: "One-of-a-Kind\nCreations" },
      { key: "home.why.4", label: "Why choose us 4", text: "Authentic\nHand-Carved in India" },
      { key: "home.why.5", label: "Why choose us 5", text: "Premium Seasoned\nTeak & Plywood" },
      {
        key: "home.buyDirect.title",
        label: "Buy direct — title",
        text: "Buy direct from the workshop",
      },
      {
        key: "home.buyDirect.text",
        label: "Buy direct — text (wrap words in **stars** for bold)",
        long: true,
        text: "Every carving is **one of a kind** and made in our own Chennai workshop. Prices on this site are **workshop-direct**, every order gets a **private tracking link**, and we answer every message on **WhatsApp or email** within a working day.",
      },
      { key: "home.promise.1.title", label: "Our promise 1 — title", text: "Seasoned teak" },
      {
        key: "home.promise.1.text",
        label: "Our promise 1 — text",
        text: "Air-dried, termite-treated",
      },
      { key: "home.promise.2.title", label: "Our promise 2 — title", text: "Crated delivery" },
      { key: "home.promise.2.text", label: "Our promise 2 — text", text: "Pan-India in 5–8 days" },
      { key: "home.promise.3.title", label: "Our promise 3 — title", text: "Secure payment" },
      {
        key: "home.promise.3.text",
        label: "Our promise 3 — text",
        text: "UPI, cards, net banking",
      },
      { key: "home.promise.4.title", label: "Our promise 4 — title", text: "Live tracking" },
      {
        key: "home.promise.4.text",
        label: "Our promise 4 — text",
        text: "Private link for every order",
      },
      { key: "home.cta.kicker", label: "Custom order band — small label", text: "MADE TO ORDER" },
      { key: "home.cta.title", label: "Custom order band — title", text: "Have a design in mind?" },
      {
        key: "home.cta.text",
        label: "Custom order band — text",
        long: true,
        text: "Send us a sketch, a photo or just the size. We confirm the price, carve it in our workshop, and you follow every stage on a private tracking link.",
      },
    ],
  },
  {
    id: "about",
    title: "About page",
    fields: [
      ...pairs("about.craft", "Craft step", [
        [
          "Select the wood",
          "Boards and timber chosen for grain, strength and the finish you want.",
        ],
        ["Draw & mark", "Your idea or drawing is transferred to the wood at full size."],
        ["Carve by hand", "Our craftsmen carve every detail by hand."],
        ["Finish & pack", "Sanded, optionally polished, and packed safely for shipping."],
      ]),
      ...pairs("about.trust", "Why trust us", [
        [
          "Clear pricing by category",
          "Furnished, Semi-Furnished and Free Order are priced separately — no surprises.",
        ],
        [
          "Your design, built exactly",
          "Share a sketch, photo or size. We confirm before we start.",
        ],
        [
          "Live order status",
          "A private link shows work status and order status, updated by our team.",
        ],
        [
          "Direct line to the workshop",
          "WhatsApp us from any page and talk to the people making your piece.",
        ],
      ]),
    ],
  },
  {
    id: "customMade",
    title: "Custom-Made page",
    fields: [
      {
        key: "custom.hero.title",
        label: "Heading",
        text: "Choose how finished you want your piece",
      },
      {
        key: "custom.hero.text",
        label: "Intro",
        long: true,
        text: "Three separate categories, each with its own page, its own pricing and its own way to order — so you always know what you are choosing.",
      },
      ...[
        [
          "furnished",
          "Furnished",
          "Ready to ship",
          "Fully finished and ready — packed and shipping-ready.",
          "Fixed price, or Get Quote",
          "Ready-to-ship product with photos and a shipping note",
          "Add to cart and pay online",
          "Shop Furnished",
        ],
        [
          "semi",
          "Semi-Furnished",
          "Polish optional",
          "Made to the finishing stage — polishing is an option you can add.",
          "Base price + optional polishing",
          "Polish: Yes / No before sending the order",
          "Choose polish, add to cart, pay online",
          "Shop Semi-Furnished",
        ],
        [
          "free",
          "Free Order",
          "Your design",
          "Fully custom — you share an idea, drawing or size.",
          "Quoted after VK reviews",
          "Order form with file upload",
          "Send the form, get a private tracking link",
          "Start a Free Order",
        ],
      ].flatMap(([id, name, tag, means, price, choose, how, cta]) => [
        { key: `custom.${id}.name`, label: `${name} — name`, text: name },
        { key: `custom.${id}.tag`, label: `${name} — tag`, text: tag },
        { key: `custom.${id}.means`, label: `${name} — what it means`, text: means, long: true },
        { key: `custom.${id}.price`, label: `${name} — price`, text: price },
        { key: `custom.${id}.choose`, label: `${name} — what you choose`, text: choose },
        { key: `custom.${id}.how`, label: `${name} — how to order`, text: how },
        { key: `custom.${id}.cta`, label: `${name} — button`, text: cta },
      ]),
      ...pairs("custom.step", "How it works step", [
        ["You place the order", "Describe the piece, add sizes, upload a drawing."],
        ["VK confirms & quotes", "We review, confirm the price and timeline with you."],
        ["Craftsmen build it", "Work is allotted to our team, who update status as they go."],
        ["You track it live", "Your private link shows each stage and VK’s notes."],
        ["Ready & shipped", "Packed and delivered, with the status updated to Delivered."],
      ]),
    ],
  },
  {
    id: "collections",
    title: "Furnished & Semi-Furnished collections",
    fields: [
      {
        key: "collection.furnished.title",
        label: "Furnished — heading",
        text: "Furnished collection",
      },
      {
        key: "collection.furnished.text",
        label: "Furnished — intro",
        long: true,
        text: "Fully finished and polished. Packed and ready for shipping — buy online or ask for a quote.",
      },
      { key: "collection.furnished.tag", label: "Furnished — card tag", text: "Ready to ship" },
      {
        key: "collection.semi.title",
        label: "Semi-Furnished — heading",
        text: "Semi-Furnished collection",
      },
      {
        key: "collection.semi.text",
        label: "Semi-Furnished — intro",
        long: true,
        text: "Carved and finished to the polishing stage. You choose Polish: Yes or No before ordering — polishing is priced separately.",
      },
      { key: "collection.semi.tag", label: "Semi-Furnished — card tag", text: "Polish optional" },
    ],
  },
];

export const COPY_DEFAULTS: Record<string, string> = Object.fromEntries(
  COPY_GROUPS.flatMap((g) => g.fields.map((f) => [f.key, f.text])),
);

export type Copy = Record<string, string>;

export function mergeCopy(saved: unknown): Copy {
  const overrides = saved && typeof saved === "object" ? (saved as Record<string, unknown>) : {};
  const out: Copy = { ...COPY_DEFAULTS };
  for (const [k, v] of Object.entries(overrides))
    if (k in COPY_DEFAULTS && typeof v === "string" && v.trim()) out[k] = v;
  return out;
}
