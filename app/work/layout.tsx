import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { staffLogout } from "@/app/staff/actions";
import { Button } from "@/components/ui/button";
import { requireStaffPage } from "@/lib/auth/staff";
import { getSiteSettings } from "@/lib/services/settings";
import { logos, site } from "@/lib/site";
import { TEAM_LABELS } from "@/lib/validation/staff";
import { initials } from "@/lib/work";

export const metadata: Metadata = {
  title: { default: "My works", template: `%s | ${site.brand}` },
  robots: { index: false, follow: false },
  manifest: "/staff-app.webmanifest",
  appleWebApp: { capable: true, title: "VK Works", statusBarStyle: "black-translucent" },
};

export const instant = false;

export default async function WorkLayout({ children }: LayoutProps<"/work">) {
  const [staff, { images }] = await Promise.all([requireStaffPage(), getSiteSettings()]);
  return (
    <div className="flex min-h-dvh flex-col bg-cream lg:bg-admin-bg">
      <header className="hidden bg-espresso text-on-dark-strong lg:block">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-6 py-2.5">
          <div className="flex items-center gap-3.5">
            {images.footerLogo && (
              <Image
                src={images.footerLogo}
                alt={site.brand}
                width={logos.dark.width}
                height={logos.dark.height}
                className="block h-[52px] w-auto"
              />
            )}
            <div className="flex flex-col">
              <span className="text-base font-bold">Employee portal</span>
              <span className="text-xs text-on-dark-muted">Only the work allotted to you</span>
            </div>
          </div>
          <nav aria-label="Employee" className="flex gap-1.5">
            <Link
              href="/work"
              className="rounded-lg bg-gold px-3.5 py-2.5 text-sm font-semibold text-espresso no-underline"
            >
              My works
            </Link>
            <Link
              href="/staff/change-password"
              className="rounded-lg px-3.5 py-2.5 text-sm font-medium text-on-dark no-underline hover:bg-white/5"
            >
              Change password
            </Link>
            {staff.role === "ADMIN" && (
              <Link
                href="/admin"
                className="rounded-lg px-3.5 py-2.5 text-sm font-medium text-on-dark no-underline hover:bg-white/5"
              >
                Admin panel
              </Link>
            )}
          </nav>
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-gold text-[13px] font-bold text-espresso">
              {initials(staff.name)}
            </span>
            <span className="flex flex-col text-[13px]">
              <strong>{staff.name}</strong>
              <span className="text-on-dark-muted">
                {staff.team
                  ? TEAM_LABELS[staff.team]
                  : staff.role === "ADMIN"
                    ? "Admin"
                    : "VK team"}
              </span>
            </span>
            <form action={staffLogout}>
              <Button type="submit" variant="onDark" size="sm">
                Log out
              </Button>
            </form>
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}
