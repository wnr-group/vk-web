"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { mainNav, type NavLink } from "@/lib/site";

const linkClass =
  "nav-underline inline-flex items-center gap-1 py-1.5 text-sm text-muted no-underline transition-colors duration-300 hover:text-bark aria-[current=page]:text-bark";

export function DesktopNav() {
  return (
    <Suspense fallback={<Nav pathname="" />}>
      <NavWithPath />
    </Suspense>
  );
}

function NavWithPath() {
  return <Nav pathname={usePathname()} />;
}

function Nav({ pathname }: { pathname: string }) {
  const [menu, setMenu] = useState<{ index: number; path: string } | null>(null);
  const open = menu?.path === pathname ? menu.index : null;
  const setOpen = (next: number | null | ((cur: number | null) => number | null)) => {
    const value = typeof next === "function" ? next(open) : next;
    setMenu(value === null ? null : { index: value, path: pathname });
  };
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(null);
    const onClick = (e: MouseEvent) => !navRef.current?.contains(e.target as Node) && setMenu(null);
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, [open]);

  return (
    <nav
      ref={navRef}
      aria-label="Main"
      className="hidden min-w-0 flex-1 items-center justify-center gap-8 whitespace-nowrap nav:flex xl:gap-9"
    >
      {mainNav.map((item, i) =>
        "children" in item ? (
          <div
            key={item.label}
            className="relative"
            onMouseEnter={() => setOpen(i)}
            onMouseLeave={() => setOpen((cur) => (cur === i ? null : cur))}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null))
                setOpen((cur) => (cur === i ? null : cur));
            }}
          >
            <button
              type="button"
              aria-expanded={open === i}
              aria-controls={`menu-${i}`}
              onClick={() => setOpen((cur) => (cur === i ? null : i))}
              className={clsx(linkClass, "cursor-pointer border-0 bg-transparent font-sans")}
            >
              {item.label}
              <Icon
                name="chevronDown"
                size="s"
                className={clsx(
                  "size-3.5 transition-transform duration-200",
                  open === i && "rotate-180",
                )}
              />
            </button>
            {open === i && <Dropdown id={`menu-${i}`} links={item.children} />}
          </div>
        ) : (
          <Link
            key={item.label}
            href={item.href}
            aria-current={
              pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`))
                ? "page"
                : undefined
            }
            className={linkClass}
          >
            {item.label}
          </Link>
        ),
      )}
    </nav>
  );
}

function Dropdown({ id, links }: { id: string; links: NavLink[] }) {
  return (
    <div
      id={id}
      className="absolute top-full -left-3.5 z-40 block min-w-[230px] animate-drop rounded-xl border border-line-soft bg-white p-2 shadow-[0_18px_40px_rgba(43,24,16,.14)]"
    >
      <ul>
        {links.map((l) => (
          <li key={l.label}>
            <Link
              href={l.href}
              className="block rounded-lg px-3.5 py-[9px] text-sm text-bark no-underline transition-[background-color,padding] duration-200 hover:bg-sand hover:pl-5 hover:text-gold-text"
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
