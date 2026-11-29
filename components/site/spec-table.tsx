import { Card } from "@/components/ui/card";
import type { SpecRow } from "@/lib/catalog";

export function SpecTable({ specs }: { specs: SpecRow[] }) {
  if (specs.length === 0) return null;
  return (
    <Card className="overflow-hidden">
      <table className="w-full border-collapse text-sm">
        <caption className="border-b border-line px-4 py-3.5 text-left font-bold">
          Specification
        </caption>
        <tbody>
          {specs.map((s) => (
            <tr key={s.k} className="border-b border-line-soft last:border-b-0">
              <th scope="row" className="w-2/5 px-4 py-3 text-left font-normal text-muted">
                {s.k}
              </th>
              <td className="px-4 py-3 font-medium">{s.v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
