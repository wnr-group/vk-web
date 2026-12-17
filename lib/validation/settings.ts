import { z } from "zod";

export const contactSchema = z.object({
  phoneDisplay: z.string(),
  phoneShort: z.string(),
  phoneHref: z.string(),
  whatsappHref: z.string(),
  addressShort: z.string(),
  addressFull: z.string(),
  hours: z.string(),
});

export const socialSchema = z.object({
  instagram: z.string().default(""),
  facebook: z.string().default(""),
});

export const statsSchema = z.object({
  years: z.string(),
  craftsmen: z.string(),
  piecesDelivered: z.string(),
  wholesalePartners: z.string(),
});

export const homeRowSchema = z.object({
  title: z.string(),
  href: z.string(),
  categorySlugs: z.array(z.string()).min(1),
});

export const SITE_IMAGE_SLOTS = {
  masteryBand: "Home · Years of Mastery band",
  customOrderCta: "Home · Have a design in mind",
  aboutHero: "About · Hero",
  aboutStep1: "About · Step 1 (Select the wood)",
  aboutStep2: "About · Step 2 (Draw & mark)",
  aboutStep3: "About · Step 3 (Carve by hand)",
  aboutStep4: "About · Step 4 (Finish & pack)",
  contactWorkshop: "Contact · Visit the workshop",
  customFurnished: "Custom-Made · Furnished card",
  customSemi: "Custom-Made · Semi-Furnished card",
  customFree: "Custom-Made · Free Order card",
  wholesaleLogin: "Wholesale login · Panel photo",
  newsletterPopup: "Home · Newsletter pop-up photo",
  headerLogo: "Header · Logo",
  footerLogo: "Footer · Logo",
  heroPillarLeft: "Home hero · Left pillar",
  heroPillarRight: "Home hero · Right pillar",
  heroBackdrop: "Home hero · Background",
  heroSlide1: "Home hero · Slide 1 photo (Radha Krishna)",
  heroSlide2: "Home hero · Slide 2 photo (Ganesha panel)",
  heroSlide3: "Home hero · Slide 3 photo (Horse bracket)",
  homeCraft: "Home · Craft photo",
  homeFaq: "Home · FAQ photo",
  homeInstagram1: "Home · Instagram tile 1",
  homeInstagram2: "Home · Instagram tile 2",
  homeInstagram3: "Home · Instagram tile 3",
  homeReel1: "Home · Reel video 1",
  homeReel2: "Home · Reel video 2",
} as const;

export const SITE_VIDEO_SLOTS: readonly string[] = ["homeReel1", "homeReel2"];

export type SiteImageSlot = keyof typeof SITE_IMAGE_SLOTS;

export const siteImagesSchema = z.record(z.string(), z.string().min(1));

export type Contact = z.infer<typeof contactSchema>;
export type Social = z.infer<typeof socialSchema>;
export type Stats = z.infer<typeof statsSchema>;
export type HomeRow = z.infer<typeof homeRowSchema>;
export type SiteImageKeys = Partial<Record<SiteImageSlot, string>>;

export type SiteSettings = {
  contact: Contact;
  social: Social;
  stats: Stats;
  homeRows: HomeRow[];
  imageKeys: SiteImageKeys;
};

export const SETTING_KEYS = {
  contact: "contact",
  social: "social",
  stats: "stats",
  homeRows: "home.rows",
  images: "site.images",
} as const;

export const defaultSettings: SiteSettings = {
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
  stats: { years: "45+", craftsmen: "60+", piecesDelivered: "3,500+", wholesalePartners: "40+" },
  homeRows: [],
  imageKeys: {},
};

export function parseSettings(values: Record<string, unknown>): SiteSettings {
  const contact = contactSchema.safeParse(values[SETTING_KEYS.contact]);
  const social = socialSchema.safeParse(values[SETTING_KEYS.social]);
  const stats = statsSchema.safeParse(values[SETTING_KEYS.stats]);
  const rows = z.array(homeRowSchema).safeParse(values[SETTING_KEYS.homeRows]);
  const images = siteImagesSchema.safeParse(values[SETTING_KEYS.images]);
  const imageKeys: SiteImageKeys = {};
  if (images.success) {
    for (const slot of Object.keys(SITE_IMAGE_SLOTS) as SiteImageSlot[]) {
      if (images.data[slot]) imageKeys[slot] = images.data[slot];
    }
  }
  return {
    contact: contact.success ? contact.data : defaultSettings.contact,
    social: social.success ? social.data : defaultSettings.social,
    stats: stats.success ? stats.data : defaultSettings.stats,
    homeRows: rows.success ? rows.data : defaultSettings.homeRows,
    imageKeys,
  };
}

const optionList = z.array(z.string().trim().min(1).max(60)).min(1).max(12);

export const freeOrderSettingsSchema = z.object({
  formMessage: z.string().default("No payment now — VK confirms the price with you first."),
  defaultAdvancePct: z.number().int().min(0).max(100).default(50),
  minOrderValue: z.number().int().min(0).nullable().default(null),
  replyTarget: z.string().default("1 working day"),
  kinds: optionList.default([
    "Door",
    "Wall panel",
    "Pooja mandir",
    "Furniture",
    "Name board",
    "Something else",
  ]),
  woods: optionList.default(["Not sure — suggest one", "Teak", "Rosewood", "Plywood + veneer"]),
  finishes: optionList.default(["Fully polished", "Unpolished (I will polish)", "Not sure"]),
  budgets: optionList.default([
    "Prefer not to say",
    "Under ₹25,000",
    "₹25,000 – ₹75,000",
    "₹75,000 – ₹2,00,000",
    "Above ₹2,00,000",
  ]),
});

export type FreeOrderSettings = z.infer<typeof freeOrderSettingsSchema>;

export function parseFreeOrderSettings(value: unknown): FreeOrderSettings {
  const base = freeOrderSettingsSchema.parse({});
  if (!value || typeof value !== "object") return base;
  const out = { ...base };
  for (const key of Object.keys(base) as (keyof FreeOrderSettings)[]) {
    const field = freeOrderSettingsSchema.shape[key].safeParse(
      (value as Record<string, unknown>)[key],
    );
    if (field.success) (out as Record<string, unknown>)[key] = field.data;
  }
  return out;
}
