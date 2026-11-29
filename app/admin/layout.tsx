import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | VK admin" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return <div className="flex min-h-dvh flex-col bg-admin-bg">{children}</div>;
}
