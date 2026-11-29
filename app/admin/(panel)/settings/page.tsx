import type { Metadata } from "next";
import {
  ContactForm,
  CreateAdminForm,
  NotificationsForm,
  RoleButton,
  ShopSettingsForm,
  SocialForm,
} from "@/components/admin/settings-forms";
import { PageBody, PageHeader } from "@/components/admin/ui";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Table, Td, Th } from "@/components/ui/table";
import { generateTempPassword } from "@/lib/auth/password";
import { requireAdminPage } from "@/lib/auth/staff";
import { normalizeIndianMobile } from "@/lib/phone";
import { readSetting } from "@/lib/services/admin-content";
import { adminNotifyEmails } from "@/lib/services/mailer";
import { getShopSettings } from "@/lib/services/shop";
import { listStaff } from "@/lib/services/staff";
import { defaultSettings, parseSettings } from "@/lib/validation/settings";
import { ROLE_LABELS } from "@/lib/validation/staff";

export const instant = false;

export const metadata: Metadata = { title: "Settings" };

function localNumber(href: string) {
  const digits = href.replace(/\D/g, "");
  const e164 = normalizeIndianMobile(digits);
  return e164 ? e164.replace(/^\+91/, "") : digits;
}

export default async function SettingsPage() {
  const me = await requireAdminPage();
  const [contact, social, emails, staff, shop] = await Promise.all([
    readSetting<unknown>("contact"),
    readSetting<unknown>("social"),
    adminNotifyEmails(),
    listStaff(),
    getShopSettings(),
  ]);
  const parsed = parseSettings({ contact, social });
  const c = contact ? parsed.contact : defaultSettings.contact;

  return (
    <>
      <PageHeader
        title="Settings"
        subtitle="Contact details, online shop, social links, notification inboxes and who can use the admin panel"
      />
      <PageBody>
        <Card className="flex flex-col gap-3 p-5">
          <h2 className="text-lg">Contact details</h2>
          <ContactForm
            values={{
              phone: localNumber(c.phoneHref),
              whatsapp: localNumber(c.whatsappHref),
              addressShort: c.addressShort,
              addressFull: c.addressFull,
              hours: c.hours,
            }}
          />
        </Card>
        <Card id="shop" className="flex flex-col gap-3 p-5">
          <div>
            <h2 className="text-lg">Online shop</h2>
            <p className="text-sm text-muted">
              Shipping and pick-up shown at checkout, and the business details printed on tax
              invoices.
            </p>
          </div>
          <ShopSettingsForm values={shop} />
        </Card>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="flex flex-col gap-3 p-5">
            <h2 className="text-lg">Social links</h2>
            <SocialForm values={parsed.social} />
          </Card>
          <Card className="flex flex-col gap-3 p-5">
            <h2 className="text-lg">Notifications</h2>
            <NotificationsForm emails={emails} />
          </Card>
        </div>
        <Card className="flex flex-col gap-4 p-5">
          <div>
            <h2 className="text-lg">Team &amp; roles</h2>
            <p className="text-sm text-muted">
              Admins can use the whole admin panel. Employees only see their own jobs. There must
              always be at least one active admin.
            </p>
          </div>
          <Table>
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>Role</Th>
                <Th>Status</Th>
                <Th>
                  <span className="sr-only">Change role</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {staff.map((s) => (
                <tr key={s.id}>
                  <Td className="font-semibold">
                    {s.name}{" "}
                    {s.id === me.id && (
                      <span className="text-xs font-normal text-muted">(you)</span>
                    )}
                  </Td>
                  <Td>
                    <Chip tone={s.role === "ADMIN" ? "gold" : "mute"}>{ROLE_LABELS[s.role]}</Chip>
                  </Td>
                  <Td>
                    <Chip tone={s.status === "ACTIVE" ? "ok" : "bad"}>
                      {s.status === "ACTIVE" ? "Active" : "Deactivated"}
                    </Chip>
                  </Td>
                  <Td className="text-right">
                    {s.role === "ADMIN" ? (
                      <RoleButton id={s.id} role="EMPLOYEE" label="Make employee" />
                    ) : (
                      <RoleButton id={s.id} role="ADMIN" label="Make admin" />
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
          <details className="rounded-[10px] border border-line p-4">
            <summary className="cursor-pointer text-sm font-semibold text-gold-text">
              Create a new admin login
            </summary>
            <div className="pt-3">
              <CreateAdminForm initialPassword={generateTempPassword()} />
            </div>
          </details>
        </Card>
      </PageBody>
    </>
  );
}
