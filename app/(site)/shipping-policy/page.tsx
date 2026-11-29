import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";
import { getLegalPage } from "@/lib/services/pages";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getLegalPage("shipping-policy");
  return { title: page.title };
}

export default async function Page() {
  const page = await getLegalPage("shipping-policy");
  return <LegalPage title={page.title} body={page.body} updatedAt={page.updatedAt} />;
}
