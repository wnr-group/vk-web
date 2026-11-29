import type { IconName } from "@/components/ui/icons";

export type AdminNavItem = {
  href: string;
  label: string;
  icon: IconName;
  exact?: boolean;
};

export const adminNav: { title: string; items: AdminNavItem[] }[] = [
  {
    title: "Overview",
    items: [{ href: "/admin", label: "Dashboard", icon: "dashboard", exact: true }],
  },
  {
    title: "Custom orders",
    items: [
      { href: "/admin/orders", label: "Orders", icon: "orders" },
      { href: "/admin/works", label: "Works & allocation", icon: "works" },
      { href: "/admin/employees", label: "Employees", icon: "employees" },
    ],
  },
  {
    title: "Wholesale",
    items: [
      { href: "/admin/quotes", label: "Quotes & enquiries", icon: "quotes" },
      { href: "/admin/buyers", label: "Wholesale buyers", icon: "buyers" },
    ],
  },
  {
    title: "Catalogue",
    items: [
      { href: "/admin/products", label: "Products & categories", icon: "products" },
      { href: "/admin/pricing", label: "Custom-made pricing", icon: "pricing" },
    ],
  },
  {
    title: "Site",
    items: [
      { href: "/admin/content", label: "Home & content", icon: "dashboard" },
      { href: "/admin/text", label: "Page text", icon: "layers" },
      { href: "/admin/stories", label: "Stories", icon: "chisel" },
      { href: "/admin/pages", label: "Legal pages", icon: "layers" },
      { href: "/admin/newsletter", label: "Newsletter", icon: "mail" },
      { href: "/admin/notifications", label: "Email log", icon: "bell" },
      { href: "/admin/settings", label: "Settings", icon: "settings" },
    ],
  },
];
