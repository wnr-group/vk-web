import { Container } from "@/components/ui/primitives";
import { formatDate } from "@/lib/dates";
import { RichText } from "./rich-text";

export function LegalPage({
  title,
  body,
  updatedAt,
}: {
  title: string;
  body: string;
  updatedAt: Date | null;
}) {
  return (
    <Container className="flex max-w-[820px] flex-col gap-5 pt-12 pb-[88px]">
      <h1 className="text-[34px] sm:text-[40px]">{title}</h1>
      {updatedAt && <p className="text-sm text-muted">Last updated {formatDate(updatedAt)}</p>}
      <RichText
        body={body}
        empty="This page is being written. Please contact us with any questions."
      />
    </Container>
  );
}
