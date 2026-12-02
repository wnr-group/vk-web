import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { staffLogout } from "@/app/staff/actions";
import { requireAdminPage } from "@/lib/auth/staff";
import { countPendingBuyers } from "@/lib/services/buyers";
import { countNewEnquiries } from "@/lib/services/enquiries";
import { orderStatusCounts } from "@/lib/services/orders";
import { countNewQuotes } from "@/lib/services/quotes";
import { getSiteSettings } from "@/lib/services/settings";
import { ROLE_LABELS } from "@/lib/validation/staff";

export const instant = false;

export default async function PanelLayout({ children }: LayoutProps<"/admin">) {
  const staff = await requireAdminPage();
  const [settings, newEnquiries, newQuotes, pendingBuyers, orderCounts] = await Promise.all([
    getSiteSettings(),
    countNewEnquiries(),
    countNewQuotes(),
    countPendingBuyers(),
    orderStatusCounts(),
  ]);
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <AdminSidebar
        user={{ name: staff.name, roleLabel: ROLE_LABELS[staff.role] }}
        logoUrl={settings.images.footerLogo}
        badges={{
          "/admin/quotes": newEnquiries + newQuotes,
          "/admin/buyers": pendingBuyers,
          "/admin/orders": orderCounts.RECEIVED ?? 0,
        }}
        logoutAction={staffLogout}
      />
      <main className="flex min-w-0 flex-1 flex-col">{children}</main>
    </div>
  );
}
