import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getBuyerById, touchBuyer } from "@/lib/services/buyers";
import { readSession } from "./session";

export type CurrentBuyer = NonNullable<Awaited<ReturnType<typeof getBuyerById>>>;

const sessionBuyer = cache(async () => {
  const session = await readSession("buyer");
  if (!session) return null;
  const buyer = await getBuyerById(session.sub);
  if (!buyer || buyer.sessionVersion !== session.v) return null;
  return buyer;
});

export async function getCurrentBuyer(): Promise<CurrentBuyer | null> {
  const buyer = await sessionBuyer();
  return buyer?.status === "APPROVED" ? buyer : null;
}

export async function getSignedInApplicant() {
  return sessionBuyer();
}

export async function requireBuyerPage() {
  const session = await readSession("buyer");
  if (!session) redirect("/wholesale/login");
  const buyer = await sessionBuyer();
  if (!buyer) {
    const current = await getBuyerById(session.sub);
    redirect(
      current && current.status !== "APPROVED" && current.status !== "PENDING"
        ? "/wholesale/login?blocked=hold"
        : "/wholesale/login?blocked=expired",
    );
  }
  if (buyer.status === "PENDING") redirect("/wholesale/pending");
  if (buyer.status !== "APPROVED") redirect("/wholesale/login?blocked=hold");
  await touchBuyer(buyer.id, buyer.lastActiveAt);
  return buyer;
}

export class BuyerNotAuthorisedError extends Error {
  constructor() {
    super("Your session has ended. Please log in again.");
  }
}

export async function requireBuyer() {
  const buyer = await getCurrentBuyer();
  if (!buyer) throw new BuyerNotAuthorisedError();
  return buyer;
}
