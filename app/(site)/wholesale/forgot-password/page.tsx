import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/staff/auth-forms";
import { Container } from "@/components/ui/primitives";
import { buyerForgotAction } from "../actions";

export const metadata: Metadata = { title: "Forgot wholesale password" };

export default function Page() {
  return (
    <Container className="flex max-w-[480px] pt-14 pb-24">
      <ForgotPasswordForm
        action={buyerForgotAction}
        description="Enter the email you log in with and we'll send a reset link."
        loginHref="/wholesale/login"
      />
    </Container>
  );
}
