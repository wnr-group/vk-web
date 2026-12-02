"use client";

import clsx from "clsx";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui/icons";
import { logos } from "@/lib/site";
import { site } from "@/lib/site";
import { adminNav } from "./admin-nav";

const sideLink =
  "flex min-h-11 w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm no-underline transition-colors";

export type SidebarUser = { name: string; roleLabel: string };

export function AdminSidebar({
  user,
  logoUrl,
  badges = {},
  logoutAction,
}: {
  user: SidebarUser;
  logoUrl: string | null;
  badges?: Record<string, number>;
  logoutAction: () => Promise<void>;
}) {
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const initials = user.name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <aside className="bg-espresso text-on-dark lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-[248px] lg:shrink-0 lg:flex-col lg:overflow-y-auto print:hidden">
      <div className="flex items-center justify-between gap-3 px-3.5 py-3 lg:pt-5 lg:pb-0">
        <Link href="/admin" className="flex items-center gap-2.5 px-2 py-1 no-underline">
          {logoUrl && (
            <Image
              src={logoUrl}
              alt=""
              width={logos.dark.width}
              height={logos.dark.height}
              className="block h-11 w-auto shrink-0 lg:h-14"
            />
          )}
          <span className="flex flex-col leading-tight">
            <span className="text-[13px] font-bold text-on-dark-strong">Admin panel</span>
            <span className="text-[11px] text-on-dark-subtle">{site.brand}</span>
          </span>
        </Link>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="admin-nav"
          aria-label={open ? "Close admin menu" : "Open admin menu"}
          onClick={() => setOpenOn(open ? null : pathname)}
          className="inline-flex size-11 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-on-dark hover:bg-white/5 lg:hidden"
        >
          <Icon name={open ? "close" : "menu"} />
        </button>
      </div>

      <div
        id="admin-nav"
        className={clsx(
          "flex-1 flex-col gap-6 px-3.5 pb-5 lg:flex lg:pt-6",
          open ? "flex" : "hidden",
        )}
      >
        <nav aria-label="Admin" className="flex flex-col gap-0.5">
          {adminNav.map((group) => (
            <div key={group.title} className="flex flex-col gap-0.5">
              <span className="px-3.5 pt-3.5 pb-1.5 text-[11px] font-bold tracking-[0.14em] text-on-dark-faint uppercase">
                {group.title}
              </span>
              {group.items.map((item) => {
                const active = isActive(item.href, item.exact);
                const badge = badges[item.href];
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={clsx(
                      sideLink,
                      active
                        ? "bg-gold font-semibold text-espresso"
                        : "font-medium text-on-dark hover:bg-white/[.07] hover:text-white",
                    )}
                  >
                    <Icon name={item.icon} />
                    <span className="flex-1">{item.label}</span>
                    {badge ? (
                      <span
                        className="rounded-full bg-required px-2 py-0.5 text-[11px] font-bold text-white"
                        aria-label={`${badge} new`}
                      >
                        {badge}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="mt-auto flex flex-col gap-2 border-t border-sidebar-line pt-4">
          <div className="flex items-center gap-2.5 px-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gold text-sm font-bold text-espresso">
              {initials}
            </span>
            <span className="flex min-w-0 flex-col text-[13px]">
              <span className="truncate font-semibold text-on-dark-strong">{user.name}</span>
              <span className="text-on-dark-subtle">{user.roleLabel}</span>
            </span>
          </div>
          <Link
            href="/"
            className={clsx(
              sideLink,
              "font-medium text-on-dark hover:bg-white/[.07] hover:text-white",
            )}
          >
            <Icon name="arrowRight" className="rotate-180" />
            View website
          </Link>
          <Link
            href="/staff/change-password"
            className={clsx(
              sideLink,
              "font-medium text-on-dark hover:bg-white/[.07] hover:text-white",
            )}
          >
            <Icon name="settings" />
            Change password
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              className={clsx(
                sideLink,
                "cursor-pointer border-0 bg-transparent text-left font-medium text-on-dark hover:bg-white/[.07] hover:text-white",
              )}
            >
              <Icon name="logout" />
              Log out
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
