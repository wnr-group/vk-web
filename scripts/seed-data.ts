import type { ChipTone, FurnishedPriceMode } from "@prisma/client";
import { defaultShopSettings, type LegalSlug, type ShopSettings } from "@/lib/shop";

export const IMAGE_DIR = "tests/seed-images";

export const categories = [
  {
    slug: "plywood",
    name: "Plywood",
    filterGroups: [
      { name: "Thickness", options: ["4–6 mm", "12 mm", "18–19 mm", "25 mm"] },
      { name: "Grade", options: ["MR (moisture resistant)", "BWR", "BWP / Marine"] },
    ],
  },
  {
    slug: "veneers",
    name: "Veneers & laminates",
    filterGroups: [{ name: "Thickness", options: ["0.6 mm", "1 mm"] }],
  },
  {
    slug: "doors",
    name: "Doors & door panels",
    filterGroups: [{ name: "Wood", options: ["Teak", "Rosewood", "Neem / Other"] }],
  },
  {
    slug: "wall-panels",
    name: "Wall panels",
    filterGroups: [{ name: "Wood", options: ["Teak", "Rosewood", "Neem / Other"] }],
  },
  {
    slug: "deity-carvings",
    name: "Deity carvings",
    filterGroups: [{ name: "Wood", options: ["Teak", "Rosewood", "Neem / Other"] }],
  },
  {
    slug: "pooja-mandirs",
    name: "Pooja mandirs",
    filterGroups: [{ name: "Wood", options: ["Teak", "Rosewood", "Neem / Other"] }],
  },
  {
    slug: "pillars-brackets",
    name: "Pillars & brackets",
    filterGroups: [{ name: "Wood", options: ["Teak", "Rosewood", "Neem / Other"] }],
  },
  {
    slug: "furniture",
    name: "Furniture & décor",
    filterGroups: [{ name: "Wood", options: ["Teak", "Rosewood", "Neem / Other"] }],
  },
];

export const tags: { slug: string; name: string; tone: ChipTone; showOnCard: boolean }[] = [
  { slug: "premium", name: "Premium", tone: "gold", showOnCard: true },
  { slug: "new", name: "New", tone: "bad", showOnCard: true },
  { slug: "bestseller", name: "Bestseller", tone: "bad", showOnCard: true },
  { slug: "ready-to-ship", name: "Ready to ship", tone: "bad", showOnCard: true },
];

type SeedProduct = {
  slug: string;
  name: string;
  category: string;
  images: string[];
  summary: string;
  description: string;
  specs: [string, string][];
  filterValues: string[];
  tags?: string[];
  featured?: boolean;
  catalog?: { from: number; unit?: string; isFrom?: boolean };
  wholesale?: { moq: number; unit: string };
  furnished?: {
    mode: FurnishedPriceMode;
    price?: number;
    stock?: number | null;
    shippingNote?: string;
    dispatchDays?: number;
  };
  semi?: { base: number; polish: number; extraDays: number };
};

const teak = (
  size: string,
  finish = "Melamine polish, natural tone",
  lead = "7–10 working days",
): [string, string][] => [
  ["Wood", "Seasoned teak"],
  ["Size", size],
  ["Finish", finish],
  ["Lead time", lead],
  ["Delivery", "Packed in a wooden crate · pan-India"],
];

const ply = (thickness: string, grade: string, standard: string): [string, string][] => [
  ["Size", "8 × 4 ft (2440 × 1220 mm)"],
  ["Thickness", thickness],
  ["Grade", grade],
  ["Standard", standard],
  ["Core", "Hardwood, calibrated"],
];

export const products: SeedProduct[] = [
  {
    slug: "bwp-marine-plywood-18mm",
    name: "BWP Marine Plywood – 18 mm, 8×4 ft",
    category: "plywood",
    images: ["ply1.jpg", "ply2.jpg"],
    summary: "8 × 4 ft · 18 mm · IS 710",
    description:
      "Boiling-water-proof marine plywood for kitchens, bathrooms and exteriors. Bonded with phenolic resin and pressed in 7 plies.",
    specs: ply("18 mm (also 6–25 mm)", "BWP / Marine", "IS 710"),
    filterValues: ["18–19 mm", "BWP / Marine"],
    catalog: { from: 340000, unit: "sheet" },
    wholesale: { moq: 50, unit: "sheets" },
  },
  {
    slug: "commercial-mr-plywood-6mm",
    name: "Commercial MR Plywood – 6 mm, 8×4 ft",
    category: "plywood",
    images: ["ply2.jpg", "ply1.jpg"],
    summary: "8 × 4 ft · 6 mm · interior grade",
    description:
      "Moisture-resistant commercial plywood for interior furniture, wardrobes and panelling.",
    specs: ply("6 mm (also 4–19 mm)", "MR (moisture resistant)", "IS 303"),
    filterValues: ["4–6 mm", "MR (moisture resistant)"],
    catalog: { from: 95000, unit: "sheet" },
    wholesale: { moq: 100, unit: "sheets" },
  },
  {
    slug: "bwr-calibrated-plywood-12mm",
    name: "BWR Calibrated Plywood – 12 mm, 8×4 ft",
    category: "plywood",
    images: ["ply3.jpg", "ply2.jpg"],
    summary: "8 × 4 ft · 12 mm · IS 303",
    description:
      "Boiling-water-resistant calibrated plywood with uniform thickness for modular kitchens and laminated furniture.",
    specs: ply("12 mm (also 12–19 mm)", "BWR", "IS 303"),
    filterValues: ["12 mm", "BWR"],
    catalog: { from: 210000, unit: "sheet" },
    wholesale: { moq: 50, unit: "sheets" },
  },
  {
    slug: "decorative-teak-veneer",
    name: "Decorative Teak Veneer – 0.6 mm",
    category: "veneers",
    images: ["veneer.jpg", "ply3.jpg"],
    summary: "8 × 4 ft · 0.6 mm · natural teak",
    description:
      "Natural teak veneer sheets with a straight grain, ready for pressing on plywood or MDF.",
    specs: [
      ["Size", "8 × 4 ft"],
      ["Thickness", "0.6 mm"],
      ["Species", "Burma teak"],
      ["Finish", "Unfinished, sanded"],
    ],
    filterValues: ["0.6 mm"],
    catalog: { from: 320000, unit: "sheet" },
    wholesale: { moq: 25, unit: "sheets" },
  },
  {
    slug: "carved-temple-door-pair",
    name: "Carved Temple Door Pair – Lotus & Peacock Panels",
    category: "doors",
    images: ["door.jpg", "maindoor.jpg"],
    summary: "Teak · 84 × 36 in per shutter · pair",
    description:
      "A matched pair of temple doors with lotus and peacock panels, hand-carved in seasoned teak by our master carvers.",
    specs: teak("84 × 36 in per shutter (pair)", "Sanded; polish optional", "21–28 working days"),
    filterValues: ["Teak"],
    tags: ["premium"],
    featured: true,
    catalog: { from: 8500000 },
    wholesale: { moq: 2, unit: "pairs" },
    semi: { base: 8500000, polish: 950000, extraDays: 5 },
  },
  {
    slug: "arched-door-frame-carved-pillars",
    name: "Arched Door Frame with Carved Pillars",
    category: "doors",
    images: ["maindoor.jpg", "door.jpg"],
    summary: "Teak · made to size · with frame",
    description:
      "A grand arched entrance frame with carved pillars and a frieze, made to the size of your opening.",
    specs: teak("Made to size (typical 7 × 3.5 ft)", "Melamine polish", "30–40 working days"),
    filterValues: ["Teak"],
    catalog: { from: 5800000, isFrom: true },
    wholesale: { moq: 2, unit: "pcs" },
    furnished: { mode: "QUOTE", price: 5800000, stock: null },
  },
  {
    slug: "floral-pooja-door-panel",
    name: "Floral Pooja Door Panel",
    category: "doors",
    images: ["door.jpg", "lotus.jpg"],
    summary: "Teak · 72 × 36 in · 1.5 in thick",
    description:
      "Hand-carved lotus and creeper motif for pooja room doors. Made in seasoned teak; can be supplied as a single panel or a matched pair.",
    specs: teak("72 × 36 in (made to size available)", "Unpolished / melamine polish"),
    filterValues: ["Teak"],
    catalog: { from: 4200000, isFrom: true },
    wholesale: { moq: 5, unit: "pcs" },
    semi: { base: 4200000, polish: 650000, extraDays: 4 },
  },
  {
    slug: "temple-scene-wall-mount",
    name: 'Temple Scene Wall Mount – Teak, 48"',
    category: "wall-panels",
    images: ["mandala.jpg", "lotus.jpg"],
    summary: "Teak · 48 × 24 in",
    description: "A temple procession scene carved in deep relief, framed and ready to hang.",
    specs: teak("48 × 24 in"),
    filterValues: ["Teak"],
    tags: ["premium"],
    featured: true,
    furnished: {
      mode: "FIXED",
      price: 3200000,
      stock: 2,
      shippingNote: "Crated with foam corners. Dispatched within 3 working days.",
      dispatchDays: 3,
    },
  },
  {
    slug: "floral-wall-panel-lotus-vine",
    name: "Floral Wall Panel – Lotus & Vine, Teak",
    category: "wall-panels",
    images: ["lotus.jpg", "mandala.jpg"],
    summary: "Teak · 24 × 24 in · polished",
    description:
      "Hand-carved lotus motif in seasoned teak. Ideal for pooja rooms and entrance walls.",
    specs: teak("24 × 24 in"),
    filterValues: ["Teak"],
    wholesale: { moq: 10, unit: "pcs" },
    furnished: {
      mode: "FIXED",
      price: 1550000,
      stock: 6,
      shippingNote: "Dispatched within 3 working days.",
      dispatchDays: 3,
    },
  },
  {
    slug: "scroll-wall-bracket-pair",
    name: "Scroll Wall Bracket Pair – Teak",
    category: "pillars-brackets",
    images: ["pillar.jpg", "jali.jpg"],
    summary: "Teak · 8 ft · pair",
    description: "A pair of carved scroll brackets to frame an arch or support a shelf.",
    specs: teak("8 ft (pair)", "Sanded; polish optional"),
    filterValues: ["Teak"],
    furnished: { mode: "FIXED", price: 980000, stock: 4, dispatchDays: 3 },
  },
  {
    slug: "carved-corner-bracket",
    name: 'Carved Corner Bracket – Teak, 24"',
    category: "pillars-brackets",
    images: ["jali.jpg", "pillar.jpg"],
    summary: "Teak · 24 × 24 in",
    description: "A jali-style corner bracket, hand-carved in teak.",
    specs: teak("24 × 24 in", "Sanded; polish optional"),
    filterValues: ["Teak"],
    semi: { base: 650000, polish: 150000, extraDays: 3 },
  },
  {
    slug: "carved-pooja-mandir-medium",
    name: "Carved Pooja Mandir — Medium",
    category: "pooja-mandirs",
    images: ["mandir2.jpg", "mandir.jpg"],
    summary: "Teak · 36 × 24 × 18 in · polished",
    description:
      "Fully finished teak mandir with hand-carved lotus arch, bell hooks and drawer. Polished and packed — ready to ship.",
    specs: [
      ["Wood", "Seasoned teak"],
      ["Size (H × W × D)", "36 × 24 × 18 in"],
      ["Finish", "Melamine polish, natural tone"],
      ["Weight (packed)", "46 kg"],
      ["Care", "Wipe dry; avoid direct water"],
    ],
    filterValues: ["Teak"],
    tags: ["ready-to-ship"],
    furnished: {
      mode: "FIXED",
      price: 3850000,
      stock: 3,
      shippingNote:
        "Packed in a wooden crate with foam corners. Dispatched within 3 working days. Delivery across India in 5–8 days.",
      dispatchDays: 3,
    },
  },
  {
    slug: "heirloom-pooja-mandir-dome",
    name: "Heirloom Pooja Mandir with Dome – Teak",
    category: "pooja-mandirs",
    images: ["mandir.jpg", "ganesh.jpg"],
    summary: "Teak · 60 × 36 × 24 in",
    description:
      "A domed heirloom mandir with carved pillars, a lotus base and space for a family of deities.",
    specs: teak("60 × 36 × 24 in", "Melamine polish", "21 working days"),
    filterValues: ["Teak"],
    tags: ["premium"],
    featured: true,
    furnished: { mode: "FIXED", price: 7200000, stock: 1, dispatchDays: 5 },
  },
  {
    slug: "carved-swing-oonjal-set",
    name: "Carved Swing (Oonjal) Set",
    category: "furniture",
    images: ["swing.jpg", "table.jpg"],
    summary: "Teak · with brass chains",
    description: "A traditional carved oonjal with brass chains, made to the width of your space.",
    specs: teak("Made to size (typical 5 ft seat)", "Melamine polish", "30 working days"),
    filterValues: ["Teak"],
    catalog: { from: 6800000, isFrom: true },
    furnished: { mode: "QUOTE", price: 6800000, stock: null },
  },
  {
    slug: "carved-side-table",
    name: "Carved Side Table",
    category: "furniture",
    images: ["table.jpg", "swing.jpg"],
    summary: "Teak · 18 in round",
    description: "A round side table with a carved apron and turned legs.",
    specs: teak("18 in round × 24 in high"),
    filterValues: ["Teak"],
    furnished: { mode: "FIXED", price: 1450000, stock: 5, dispatchDays: 3 },
  },
  {
    slug: "peacock-mirror-frame",
    name: "Peacock Mirror Frame",
    category: "furniture",
    images: ["mirror.jpg", "nameboard.jpg"],
    summary: "Teak · 30 × 20 in",
    description: "A carved peacock frame around a bevelled mirror.",
    specs: teak("30 × 20 in"),
    filterValues: ["Teak"],
    furnished: { mode: "FIXED", price: 980000, stock: 4, dispatchDays: 3 },
  },
  {
    slug: "carved-name-board",
    name: "Name Board — Carved",
    category: "furniture",
    images: ["nameboard.jpg", "mirror.jpg"],
    summary: "Teak · 24 × 8 in",
    description: "Your family name carved in Tamil and English with a floral border.",
    specs: teak("24 × 8 in", "Melamine polish", "5–7 working days"),
    filterValues: ["Teak"],
    furnished: { mode: "FIXED", price: 420000, stock: null, dispatchDays: 7 },
  },
  {
    slug: "celestial-apsara-dancing",
    name: 'Celestial Apsara – Dancing Pose, Teak, 30"',
    category: "deity-carvings",
    images: ["elephant.jpg", "apsara.jpg"],
    summary: "Teak · 30 × 12 in",
    description: "A dancing apsara carved in the round, finished in a warm natural polish.",
    specs: teak("30 × 12 in"),
    filterValues: ["Teak"],
    tags: ["premium"],
    featured: true,
    furnished: { mode: "FIXED", price: 2600000, stock: 2, dispatchDays: 3 },
  },
  {
    slug: "apsara-with-lotus",
    name: 'Apsara with Lotus – Hand-carved Teak, 30"',
    category: "deity-carvings",
    images: ["apsara.jpg", "elephant.jpg"],
    summary: "Teak · 30 in",
    description: "An apsara holding a lotus, hand-carved in seasoned teak.",
    specs: teak("30 × 10 in"),
    filterValues: ["Teak"],
    furnished: { mode: "FIXED", price: 2350000, stock: 2, dispatchDays: 3 },
  },
  {
    slug: "radha-krishna-pair-statue",
    name: 'Radha Krishna – Pair Statue, Teak, 27"',
    category: "deity-carvings",
    images: ["radha.jpg", "krishna.jpg"],
    summary: "Teak · 27 in · pair",
    description: "Radha and Krishna carved as a pair on a single lotus base.",
    specs: teak("27 × 14 in"),
    filterValues: ["Teak"],
    tags: ["bestseller"],
    furnished: { mode: "FIXED", price: 2750000, stock: 2, dispatchDays: 3 },
  },
  {
    slug: "saraswati-with-veena",
    name: 'Goddess Saraswati with Veena – Teak, 21"',
    category: "deity-carvings",
    images: ["saraswati.jpg", "lakshmi.jpg"],
    summary: "Teak · 21 in",
    description: "Goddess Saraswati seated with her veena, carved in fine detail.",
    specs: teak("21 × 12 in"),
    filterValues: ["Teak"],
    furnished: { mode: "FIXED", price: 2250000, stock: 3, dispatchDays: 3 },
  },
  {
    slug: "lord-hanuman-standing",
    name: 'Lord Hanuman, Standing – Teak, 24"',
    category: "deity-carvings",
    images: ["hanuman.jpg", "krishna.jpg"],
    summary: "Teak · 24 in",
    description: "Lord Hanuman standing in blessing pose, hand-carved in teak.",
    specs: teak("24 × 10 in"),
    filterValues: ["Teak"],
    furnished: { mode: "FIXED", price: 1900000, stock: 3, dispatchDays: 3 },
  },
  {
    slug: "meditating-buddha-lotus",
    name: 'Meditating Buddha on Lotus – Teak, 18"',
    category: "deity-carvings",
    images: ["buddha.jpg", "ganesh.jpg"],
    summary: "Teak · 18 in",
    description: "A serene meditating Buddha on a lotus pedestal.",
    specs: teak("18 × 12 in"),
    filterValues: ["Teak"],
    tags: ["ready-to-ship"],
    furnished: { mode: "FIXED", price: 1600000, stock: 4, dispatchDays: 2 },
  },
  {
    slug: "krishna-with-flute",
    name: 'Krishna with Flute – Teak, 24"',
    category: "deity-carvings",
    images: ["krishna.jpg", "radha.jpg"],
    summary: "Teak · 24 in",
    description: "Krishna playing the flute, carved in deep relief.",
    specs: teak("24 × 12 in"),
    filterValues: ["Teak"],
    furnished: { mode: "FIXED", price: 2150000, stock: 3, dispatchDays: 3 },
  },
  {
    slug: "lakshmi-on-lotus",
    name: 'Goddess Lakshmi on Lotus – Teak, 21"',
    category: "deity-carvings",
    images: ["lakshmi.jpg", "saraswati.jpg"],
    summary: "Teak · 21 in",
    description: "Goddess Lakshmi seated on a lotus, hand-carved and polished.",
    specs: teak("21 × 12 in"),
    filterValues: ["Teak"],
    furnished: { mode: "FIXED", price: 2400000, stock: 3, dispatchDays: 3 },
  },
  {
    slug: "lord-ganesha-18in",
    name: 'Lord Ganesha – Hand-carved Teak, 18"',
    category: "deity-carvings",
    images: ["ganesh.jpg", "ganesha2.jpg"],
    summary: "Teak · 18 in",
    description: "Lord Ganesha seated on a carved base, finished in natural polish.",
    specs: teak("18 × 12 in"),
    filterValues: ["Teak"],
    tags: ["new"],
    furnished: { mode: "FIXED", price: 1850000, stock: 4, dispatchDays: 3 },
  },
];

export const heroSlides = [
  {
    image: "pillar.jpg",
    title: "Laxmi Wood Carving",
    subtitle: "Hand-carved doors, mandirs and panels from our Chennai workshop",
    ctaLabel: "Explore the collection",
    ctaHref: "/products",
  },
  {
    image: "door.jpg",
    title: "Pooja Doors, Carved to Size",
    subtitle: "Send your measurements — we carve, polish and deliver",
    ctaLabel: "Start a custom order",
    ctaHref: "/custom-made/free-order",
  },
  {
    image: "ply1.jpg",
    title: "Plywood & Veneers",
    subtitle: "IS-certified MR, BWR and marine grades — wholesale prices on request",
    ctaLabel: "Shop plywood",
    ctaHref: "/products?category=plywood",
  },
];

export const homeTiles = [
  { image: "ganesh.jpg", title: "Ganesha", href: "/products?q=ganesha" },
  { image: "lakshmi.jpg", title: "Lakshmi", href: "/products?q=lakshmi" },
  { image: "hanuman.jpg", title: "Hanuman", href: "/products?q=hanuman" },
  { image: "saraswati.jpg", title: "Saraswati", href: "/products?q=saraswati" },
  { image: "buddha.jpg", title: "Buddha", href: "/products?q=buddha" },
  { image: "krishna.jpg", title: "Krishna", href: "/products?q=krishna" },
  { image: "mandir.jpg", title: "Pooja Mandirs", href: "/products?category=pooja-mandirs" },
  { image: "door.jpg", title: "Temple Doors", href: "/products?category=doors" },
  { image: "lotus.jpg", title: "Wall Panels", href: "/products?category=wall-panels" },
];

export const tickerLines = [
  {
    title: "Festive Sale —",
    highlight: "10% off",
    subtitle: "pooja mandirs & carved doors · code FESTIVE10",
    href: "/custom-made/furnished",
  },
  {
    title: "",
    highlight: "Free shipping",
    subtitle: "across India on orders above ₹25,000",
    href: "/custom-made/furnished",
  },
  {
    title: "",
    highlight: "Custom carvings",
    subtitle: "made to your size",
    href: "/custom-made/free-order",
  },
  {
    title: "Showroom open",
    highlight: "Mon–Sat, 9 am – 7 pm",
    subtitle: "· Ambattur, Chennai",
    href: "/contact",
  },
];

export const faqs = {
  HOME: [
    [
      "Is every piece handcrafted?",
      "Yes. Every carving is cut by hand with traditional chisels by one of our 18 craftsmen — no CNC machines.",
    ],
    [
      "How long will a carved piece last?",
      "Seasoned teak lasts for generations. Keep it away from direct water and wipe it dry; we add a protective polish on finished pieces.",
    ],
    [
      "Are the carvings treated against pests?",
      "Yes — all timber is seasoned and anti-termite treated before carving.",
    ],
    [
      "Can I order a design to my own size?",
      "Yes — use the custom order form or WhatsApp us a photo. We confirm the price before we start.",
    ],
  ],
  CUSTOM_MADE: [
    [
      "Can I see the price before I order?",
      "Furnished pieces show a fixed price (or Get Quote). Semi-Furnished pieces show a base price and a separate polishing price. Free Orders are quoted after VK reviews your requirement.",
    ],
    [
      "What is the difference between Furnished and Semi-Furnished?",
      "Furnished is fully finished, polished and packed. Semi-Furnished is carved and finished to the polishing stage — you decide whether VK should polish it.",
    ],
    [
      "How do I follow my order?",
      "Every order gets a private link, sent on WhatsApp and email. It shows work status and order status with the last-updated date. No login needed.",
    ],
    [
      "What files can I upload for a Free Order?",
      "Photos, sketches or drawings as JPG, PNG or PDF, up to 10 MB each. Files are stored privately.",
    ],
  ],
} as const;

export const siteImages: Record<string, string> = {
  logo: "logo.jpg",
  masteryBand: "carver.jpg",
  customOrderCta: "door.jpg",
  aboutHero: "carver.jpg",
  aboutStep1: "ply3.jpg",
  aboutStep2: "jali.jpg",
  aboutStep3: "carver.jpg",
  aboutStep4: "mandir2.jpg",
  contactWorkshop: "carver.jpg",
  customFurnished: "mandir.jpg",
  customSemi: "jali.jpg",
  customFree: "nameboard.jpg",
  staffLogin: "logo.jpg",
  wholesaleLogin: "ply3.jpg",
  newsletterPopup: "carver.jpg",
};

export const settings = {
  contact: {
    phoneDisplay: "+91 78068 20032",
    phoneShort: "78068 20032",
    phoneHref: "tel:+917806820032",
    whatsappHref: "https://wa.me/917806820032",
    addressShort: "Ambattur Industrial Estate, Chennai",
    addressFull: "No. 24, Woodcraft Street, Ambattur Industrial Estate, Chennai – 600058",
    hours: "Mon–Sat · 9:00 am – 7:00 pm",
  },
  social: { instagram: "", facebook: "" },
  stats: { years: "25+", craftsmen: "18", piecesDelivered: "3,500+", wholesalePartners: "40+" },
  freeOrder: {
    formMessage: "No payment now — VK confirms the price with you first.",
    defaultAdvancePct: 50,
    minOrderValue: null,
    replyTarget: "1 working day",
    kinds: ["Door", "Wall panel", "Pooja mandir", "Furniture", "Name board", "Something else"],
    woods: ["Not sure — suggest one", "Teak", "Rosewood", "Plywood + veneer"],
    finishes: ["Fully polished", "Unpolished (I will polish)", "Not sure"],
    budgets: [
      "Prefer not to say",
      "Under ₹25,000",
      "₹25,000 – ₹75,000",
      "₹75,000 – ₹2,00,000",
      "Above ₹2,00,000",
    ],
  },
  "home.rows": [
    {
      title: "Doors & Wall Panels",
      href: "/products?category=doors",
      categorySlugs: ["doors", "wall-panels", "pillars-brackets"],
    },
    {
      title: "Plywood & Veneers",
      href: "/products?category=plywood",
      categorySlugs: ["plywood", "veneers"],
    },
  ],
};

export const legalPages: Record<LegalSlug, { title: string; body: string }> = {
  privacy: {
    title: "Privacy policy",
    body: `Laxmi Wood Carving ("VK", "we") respects your privacy. This page explains what we collect when you use this website and how we use it.

## What we collect
- Your name, mobile number, email and address when you send an enquiry, a Free Order or buy online.
- Drawings and photos you upload for a custom order.
- Basic technical information such as your browser and pages visited, to keep the site secure.

## How we use it
- To reply to you, prepare quotes, make and deliver your order, and send order updates by email or WhatsApp.
- To issue tax invoices and keep the records the law requires.
- We never sell your details. We share them only with couriers and payment partners when needed to complete your order.

## Payments
Online payments are handled by Razorpay. We never see or store your card or UPI details.

## Your choices
You can ask us to correct or delete your details at any time by calling or WhatsApping 78068 20032. Newsletter emails have an unsubscribe link.`,
  },
  terms: {
    title: "Terms & conditions",
    body: `These terms apply when you browse this website or order from Laxmi Wood Carving.

## Prices
- Prices shown for Furnished and Semi-Furnished pieces include GST.
- Polishing for Semi-Furnished pieces is priced separately and shown before you pay.
- Free Orders and wholesale requests are quoted individually; the quote is valid for the period stated on it.

## Handmade work
Every piece is hand-carved from natural wood. Small differences in grain, colour and carving from the photos are part of the craft and are not defects.

## Orders and payment
An online order is confirmed once payment is received. If we cannot fulfil an order, we refund the full amount.

## Custom orders
For Free Orders we start work after you approve the drawing and pay the agreed advance. Design changes after work starts may change the price and delivery date.

## Contact
Laxmi Wood Carving, Ambattur Industrial Estate, Chennai · 78068 20032.`,
  },
  "shipping-policy": {
    title: "Shipping policy",
    body: `We pack every piece in a wooden crate with foam corners.

## Dispatch
- Furnished pieces are dispatched within the working days shown on the product page.
- Semi-Furnished pieces with polishing take a few extra days, shown before you pay.
- Free Orders follow the promised date on your private tracking link.

## Delivery
- We deliver across India through trusted transport partners, usually in 5–8 days after dispatch.
- The shipping fee is shown at checkout. Orders above the free-shipping amount ship free.
- You can also pick up from our Ambattur workshop for free; we WhatsApp you when it is ready.

## Tracking
Your private tracking link shows packing, dispatch, courier and tracking number.`,
  },
  "return-policy": {
    title: "Return & refund policy",
    body: `We want you to be happy with your piece.

## Damage in transit
If a piece arrives damaged, please share photos on WhatsApp within 48 hours of delivery. We will repair or replace it at no cost.

## Returns
- Furnished pieces can be returned within 7 days of delivery if unused and in the original crate. Return transport is paid by the customer.
- Semi-Furnished pieces that were polished to your choice, and all Free Orders made to your design, cannot be returned.

## Refunds
Approved refunds are paid to the original payment method within 7 working days.`,
  },
};

export const shopSettings: ShopSettings = { ...defaultShopSettings };

export const demoBuyers = [
  {
    businessName: "Sri Ganesh Interiors",
    businessType: "INTERIOR_FIRM" as const,
    gstin: "33ABCDE1234F1Z5",
    cityState: "Coimbatore, Tamil Nadu",
    address: "14, Race Course Road, Coimbatore 641018",
    interests: ["plywood", "doors"],
    contactName: "Ganesh M",
    mobile: "+919443011872",
    email: "buyer@laxmiwoodcurving.local",
    password: "buyer-local-2026",
    note: "Supplies 6–8 apartment interiors a month.",
    status: "APPROVED" as const,
  },
  {
    businessName: "Kaveri Builders",
    businessType: "CONTRACTOR_BUILDER" as const,
    gstin: null,
    cityState: "Madurai, Tamil Nadu",
    address: null,
    interests: ["plywood"],
    contactName: "S. Prabhu",
    mobile: "+919842155410",
    email: "applicant@laxmiwoodcurving.local",
    password: "applicant-local-2026",
    note: null,
    status: "PENDING" as const,
  },
];

export const demoOrder = {
  name: "Example customer",
  phone: "+919000000001",
  title: "Carved name board — teak, 36 × 12 in",
  price: 1_850_000,
  note: "Lettering is carved and the border is being finished. Polishing starts on Monday.",
  item: {
    itemType: "Name board",
    description: "Family name board for the main door with a lotus border.",
    width: 36,
    height: 12,
    sizeUnit: "inches",
    wood: "Teak",
    finish: "Melamine polish",
  },
};

export const stories = [
  {
    slug: "from-chisel-to-heirloom",
    title: "From chisel to heirloom: how a teak door is carved",
    category: "Craft",
    readMinutes: 6,
    cover: "carver.jpg",
    excerpt:
      "Twelve days, forty chisels and one block of seasoned teak — a door's journey through our workshop.",
    body: `Every carved door starts weeks before the first cut, in the timber yard.

## Choosing the wood
- We pick seasoned teak with straight grain and no hidden cracks.
- Each plank rests in the workshop for a week so it settles to Chennai's humidity.

## Drawing and marking
The design is drawn full-size on paper, then traced onto the wood. Deep areas are marked first so the carver knows where to remove the most material.

## Carving by hand
Our carvers rough out the shape with wide gouges, then switch to fine chisels for petals, borders and lettering. A pair of pooja doors takes about twelve working days.

## Finishing
The carving is sanded by hand, sealed and polished in our finishing room. Only then is it packed in a wooden crate for its new home.`,
  },
  {
    slug: "choosing-a-pooja-room-door",
    title: "Choosing a pooja room door: size, wood and motifs",
    category: "Guide",
    readMinutes: 4,
    cover: "door.jpg",
    excerpt:
      "Measure the opening, choose the wood, then the carving — a simple order that avoids costly changes.",
    body: `A pooja door is used every day, so it should be strong as well as beautiful.

## Measure first
Measure the opening at three heights and three widths. We work from the smallest figure.

## Pick the wood
- Teak lasts the longest and polishes beautifully.
- Padauk and rosewood give a deeper red tone.

## Choose the motif
Lotus, peacock and bell motifs are the most popular. Tell us the deity in your pooja room and we will suggest a matching design.`,
  },
  {
    slug: "mr-bwr-or-marine-plywood",
    title: "MR, BWR or marine? Picking the right plywood",
    category: "Buying guide",
    readMinutes: 5,
    cover: "ply1.jpg",
    excerpt: "The grade printed on the sheet tells you where it can go. Here is how to read it.",
    body: `Plywood grades describe how well the glue resists water.

## MR — moisture resistant
For wardrobes, bedroom furniture and dry indoor areas.

## BWR — boiling water resistant
For kitchens and bathroom vanities, where splashes are common.

## BWP / marine
For outdoor work, wet areas and boats. The strongest — and the right choice when in doubt.

Ask us for the grade that fits your project; we stock all three.`,
  },
];
