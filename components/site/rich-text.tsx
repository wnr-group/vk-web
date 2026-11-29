import { parsePageBody } from "@/lib/shop";

export function RichText({ body, empty }: { body: string; empty?: string }) {
  const groups: { type: "h2" | "p" | "ul"; items: string[] }[] = [];
  for (const block of parsePageBody(body)) {
    const last = groups[groups.length - 1];
    if (block.type === "li" && last?.type === "ul") last.items.push(block.text);
    else groups.push({ type: block.type === "li" ? "ul" : block.type, items: [block.text] });
  }
  if (groups.length === 0) return empty ? <p className="text-muted">{empty}</p> : null;
  return (
    <div className="flex flex-col gap-4 leading-relaxed">
      {groups.map((g, i) =>
        g.type === "h2" ? (
          <h2 key={i} className="mt-3 text-[22px]">
            {g.items[0]}
          </h2>
        ) : g.type === "ul" ? (
          <ul key={i} className="m-0 flex list-disc flex-col gap-1.5 pl-5">
            {g.items.map((t, j) => (
              <li key={j}>{t}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{g.items[0]}</p>
        ),
      )}
    </div>
  );
}
