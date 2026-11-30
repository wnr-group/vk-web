export function FaqList({
  items,
  name = "faq",
}: {
  items: { id: string; question: string; answer: string }[];
  /** Shared `name` makes the list an exclusive accordion: opening one closes the others. */
  name?: string;
}) {
  return (
    <div className="relative mx-auto flex max-w-[800px] flex-col gap-3">
      {items.map((f, i) => (
        <details
          key={f.id}
          name={name}
          open={i === 0}
          className="group overflow-hidden rounded-lg bg-card [interpolate-size:allow-keywords] details-content:h-0 details-content:transition-[height,content-visibility] details-content:transition-discrete details-content:duration-[350ms] details-content:ease-[ease] open:details-content:h-auto"
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-[18px] py-4 font-serif text-[15px] font-semibold text-espresso [&::-webkit-details-marker]:hidden">
            {f.question}
            <svg
              viewBox="0 0 24 24"
              className="size-4 shrink-0 transition-transform duration-300 group-open:rotate-90"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              aria-hidden="true"
            >
              <path d="M9 6l6 6-6 6" />
            </svg>
          </summary>
          <p className="px-[18px] pb-4 text-sm leading-relaxed text-muted">{f.answer}</p>
        </details>
      ))}
    </div>
  );
}
