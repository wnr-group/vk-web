import type { Metadata } from "next";
import Image from "next/image";
import { Kicker } from "@/components/ui/primitives";
import { getSiteSettings } from "@/lib/services/settings";
import { logos, site } from "@/lib/site";

export const metadata: Metadata = {
  title: { default: "Staff", template: `%s | ${site.brand} staff` },
  robots: { index: false, follow: false },
};

export default async function StaffLayout({ children }: LayoutProps<"/staff">) {
  const { images } = await getSiteSettings();
  const logo = images.staffLogin ?? images.footerLogo;
  return (
    <main className="flex flex-1 flex-col bg-espresso sm:items-center sm:justify-center sm:px-4 sm:py-12">
      <div className="flex w-full flex-1 flex-col gap-2.5 sm:max-w-[440px] sm:flex-none sm:items-center sm:gap-6">
        <div className="flex flex-col items-start gap-1.5 px-6 pt-14 sm:items-center sm:p-0">
          {logo && (
            <Image
              src={logo}
              alt={site.brand}
              width={logos.dark.width}
              height={logos.dark.height}
              preload
              className="block h-24 w-auto sm:h-32"
            />
          )}
          <Kicker onDark className="max-sm:hidden">
            Staff &amp; admin
          </Kicker>
        </div>
        {children}
      </div>
    </main>
  );
}
